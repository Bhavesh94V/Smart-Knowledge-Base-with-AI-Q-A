import { Chunk } from '../models/Chunk.js';
import { Document } from '../models/Document.js';
import { extractKeywords } from './chunking.js';

/**
 * Retrieval Service
 * 
 * PURPOSE:
 * Implements keyword-based retrieval to find the most relevant chunks
 * for a given user question. This is intentionally simple and explainable.
 * 
 * ALGORITHM:
 * 1. Extract keywords from the user's question
 * 2. Fetch relevant chunks based on keyword overlap
 * 3. Score chunks by keyword frequency match
 * 4. Return top N (usually 3-5) most relevant chunks with their sources
 */

/**
 * Retrieves most relevant chunks for a question
 * @param {string} question - User's question
 * @param {string|null} documentId - Optional: specific document to search in
 * @returns {Promise<Array>} Array of most relevant chunks with metadata
 * 
 * FLOW:
 * 1. Extract keywords from question (e.g., "refund policy" -> ["refund", "policy"])
 * 2. Build MongoDB query to find chunks containing these keywords
 * 3. Score each chunk based on keyword matches
 * 4. Sort by relevance score and return top 3-5
 */
export async function retrieveRelevantChunks(question, documentId = null) {
  try {
    // Extract keywords from question
    const questionKeywords = extractKeywords(question);
    console.log(`[Retrieval] Keywords extracted: ${questionKeywords.join(', ')}`);

    if (questionKeywords.length === 0) {
      console.warn('[Retrieval] No keywords found in question');
      return [];
    }

    // Build MongoDB query
    let query = {};
    if (documentId) {
      // If specific document requested, filter to that document
      query.documentId = documentId;
    }

    // Fetch candidate chunks that contain at least one keyword
    // Using regex match for case-insensitive keyword search
    const keywordRegex = new RegExp(
      questionKeywords.join('|'),
      'gi'
    );
    const chunks = await Chunk.find(query)
      .lean() // Use lean() for better performance - we don't need full Mongoose documents
      .populate('documentId', 'title'); // Get document title for citations

    console.log(
      `[Retrieval] Found ${chunks.length} total chunks in database`
    );

    // Score and filter chunks
    const scoredChunks = chunks
      .map((chunk) => {
        // Count keyword matches in chunk text
        const matches = (chunk.text.match(keywordRegex) || []).length;
        const keywordCoverage = questionKeywords.filter((kw) =>
          chunk.text.toLowerCase().includes(kw)
        ).length;

        // Combined relevance score
        const relevanceScore = matches + keywordCoverage * 2; // Weight keyword coverage higher

        return {
          ...chunk,
          relevanceScore,
        };
      })
      .filter((chunk) => chunk.relevanceScore > 0) // Only keep chunks with at least 1 match
      .sort((a, b) => b.relevanceScore - a.relevanceScore) // Sort by score descending
      .slice(0, 5); // Return top 5 chunks

    console.log(
      `[Retrieval] Returning ${scoredChunks.length} most relevant chunks`
    );
    return scoredChunks;
  } catch (error) {
    console.error('[Retrieval] Error retrieving chunks:', error);
    throw error;
  }
}

/**
 * Formats chunks into a context string for the AI model
 * @param {Array} chunks - Array of chunk objects
 * @returns {string} Formatted context string
 * 
 * EXAMPLE OUTPUT:
 * "Document: Refund Policy
 * [Chunk 0]
 * Refunds are processed within 5 business days...
 * 
 * [Chunk 1]
 * To request a refund..."
 */
export function formatChunksForContext(chunks) {
  if (!chunks || chunks.length === 0) {
    return '';
  }

  // Group chunks by document for better formatting
  const groupedByDoc = {};
  chunks.forEach((chunk) => {
    const docTitle = chunk.documentId?.title || 'Unknown Document';
    if (!groupedByDoc[docTitle]) {
      groupedByDoc[docTitle] = [];
    }
    groupedByDoc[docTitle].push(chunk);
  });

  // Format each document's chunks
  let context = '';
  Object.entries(groupedByDoc).forEach(([docTitle, docChunks]) => {
    context += `Document: ${docTitle}\n`;
    context += '---\n';
    docChunks.forEach((chunk, idx) => {
      context += `[Chunk ${chunk.chunkIndex}]\n${chunk.text}\n\n`;
    });
    context += '\n';
  });

  return context;
}

/**
 * Extracts citations from chunks used in response
 * @param {Array} chunks - Array of chunk objects used for answer
 * @returns {Array} Array of citation objects
 * 
 * CITATION FORMAT:
 * {
 *   documentTitle: "Refund Policy",
 *   chunkIndex: 0,
 *   snippet: "First 100 characters of chunk text..."
 * }
 */
export function extractCitations(chunks) {
  return chunks.map((chunk) => ({
    documentTitle: chunk.documentId?.title || 'Unknown Document',
    chunkIndex: chunk.chunkIndex,
    snippet: chunk.text.substring(0, 150) + (chunk.text.length > 150 ? '...' : ''),
  }));
}
