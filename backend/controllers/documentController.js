import { Document } from '../models/Document.js';
import { Chunk } from '../models/Chunk.js';
import { createChunks } from '../services/chunking.js';

/**
 * Document Controller
 * 
 * PURPOSE:
 * Handles all document-related HTTP requests
 * Manages CRUD operations for documents
 * Coordinates document creation, chunking, and deletion
 */

/**
 * POST /documents
 * Create a new document
 * 
 * REQUEST BODY:
 * {
 *   "title": "Document Title",
 *   "content": "Full text content here..."
 * }
 * 
 * PROCESS:
 * 1. Validate input
 * 2. Save document to MongoDB
 * 3. Generate chunks from content (400-800 chars each)
 * 4. Save all chunks to MongoDB
 * 5. Return created document
 */
export async function createDocument(req, res) {
  try {
    const { title, content } = req.body;

    // Validate input
    if (!title || !content) {
      return res
        .status(400)
        .json({ error: 'Title and content are required' });
    }

    if (content.trim().length === 0) {
      return res
        .status(400)
        .json({ error: 'Content cannot be empty' });
    }

    console.log(`[DocumentController] Creating document: "${title}"`);

    // Create and save the document
    const document = new Document({
      title: title.trim(),
      content: content.trim(),
    });

    const savedDocument = await document.save();
    console.log(`[DocumentController] Document saved with ID: ${savedDocument._id}`);

    // Generate chunks from content
    const chunks = createChunks(content);
    console.log(`[DocumentController] Generated ${chunks.length} chunks`);

    // Save all chunks to database
    const chunkDocs = chunks.map((chunk) => ({
      documentId: savedDocument._id,
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
    }));

    const savedChunks = await Chunk.insertMany(chunkDocs);
    console.log(
      `[DocumentController] Saved ${savedChunks.length} chunks to database`
    );

    // Return success response with created document
    res.status(201).json({
      success: true,
      document: {
        id: savedDocument._id,
        title: savedDocument.title,
        content: savedDocument.content,
        createdAt: savedDocument.createdAt,
        chunkCount: chunks.length,
      },
    });
  } catch (error) {
    const errorMessage = error.message || 'Unknown error';
    console.error(`[DocumentController] Error creating document: ${errorMessage}`);
    res.status(500).json({ success: false, error: errorMessage, message: errorMessage });
  }
}

/**
 * GET /documents
 * List all documents with search capability
 * 
 * QUERY PARAMETERS:
 * - search: (optional) search term to filter documents by title or content
 * 
 * PROCESS:
 * 1. Build search query if search term provided
 * 2. Fetch documents from database
 * 3. Return list with metadata (don't include full content)
 */
export async function listDocuments(req, res) {
  try {
    const { search } = req.query;

    let query = {};

    // If search term provided, filter by title or content
    if (search) {
      query = {
        $or: [
          { title: { $regex: search, $options: 'i' } }, // Case-insensitive title search
          { content: { $regex: search, $options: 'i' } }, // Case-insensitive content search
        ],
      };
      console.log(
        `[DocumentController] Searching documents with term: "${search}"`
      );
    } else {
      console.log('[DocumentController] Listing all documents');
    }

    // Fetch documents, sorted by creation date (newest first)
    const documents = await Document.find(query)
      .select('_id title createdAt')
      .sort({ createdAt: -1 })
      .lean();

    console.log(`[DocumentController] Found ${documents.length} documents`);

    // For each document, count its chunks
    const docsWithChunkCounts = await Promise.all(
      documents.map(async (doc) => {
        const chunkCount = await Chunk.countDocuments({ documentId: doc._id });
        return {
          ...doc,
          id: doc._id,
          chunkCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      documents: docsWithChunkCounts,
    });
  } catch (error) {
    const errorMessage = error.message || 'Unknown error';
    console.error(`[DocumentController] Error listing documents: ${errorMessage}`);
    res.status(500).json({ success: false, error: errorMessage, message: errorMessage });
  }
}

/**
 * GET /documents/:id
 * Get a single document by ID
 * 
 * PROCESS:
 * 1. Find document by ID
 * 2. Return full document content + chunk info
 */
export async function getDocument(req, res) {
  try {
    const { id } = req.params;

    console.log(`[DocumentController] Fetching document: ${id}`);

    // Find document
    const document = await Document.findById(id).lean();

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Count chunks for this document
    const chunkCount = await Chunk.countDocuments({ documentId: id });

    res.status(200).json({
      success: true,
      document: {
        id: document._id,
        title: document.title,
        content: document.content,
        createdAt: document.createdAt,
        chunkCount,
      },
    });
  } catch (error) {
    const errorMessage = error.message || 'Unknown error';
    console.error(`[DocumentController] Error fetching document: ${errorMessage}`);
    res.status(500).json({ success: false, error: errorMessage, message: errorMessage });
  }
}

/**
 * DELETE /documents/:id
 * Delete a document and all its chunks
 * 
 * PROCESS:
 * 1. Delete document from database
 * 2. Delete all chunks associated with this document
 * 3. Return success response
 */
export async function deleteDocument(req, res) {
  try {
    const { id } = req.params;

    console.log(`[DocumentController] Deleting document: ${id}`);

    // Check if document exists
    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete the document
    await Document.findByIdAndDelete(id);
    console.log(`[DocumentController] Document deleted`);

    // Delete all chunks associated with this document
    const deleteResult = await Chunk.deleteMany({ documentId: id });
    console.log(
      `[DocumentController] Deleted ${deleteResult.deletedCount} chunks`
    );

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully',
      chunksDeleted: deleteResult.deletedCount,
    });
  } catch (error) {
    const errorMessage = error.message || 'Unknown error';
    console.error(`[DocumentController] Error deleting document: ${errorMessage}`);
    res.status(500).json({ success: false, error: errorMessage, message: errorMessage });
  }
}
