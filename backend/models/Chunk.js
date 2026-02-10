import mongoose from 'mongoose';

/**
 * Chunk Schema
 * Stores text chunks of documents for efficient retrieval
 * When a document is saved, it's split into 400-800 character chunks
 * 
 * Fields:
 * - documentId: Reference to parent Document
 * - chunkIndex: Position of chunk within the document (0, 1, 2, ...)
 * - text: The actual text content of the chunk
 * - createdAt: Timestamp when chunk was created
 */
const chunkSchema = new mongoose.Schema(
  {
    // Reference to the Document this chunk belongs to
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
    },
    // Position of this chunk in the document (e.g., chunk 0, chunk 1, etc.)
    chunkIndex: {
      type: Number,
      required: true,
    },
    // The actual text content (400-800 characters)
    text: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Composite index: find all chunks of a document efficiently
chunkSchema.index({ documentId: 1, chunkIndex: 1 });

export const Chunk = mongoose.model('Chunk', chunkSchema);
