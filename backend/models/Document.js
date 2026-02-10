import mongoose from 'mongoose';

/**
 * Document Schema
 * Stores user-uploaded documents with metadata
 * 
 * Fields:
 * - title: Document name
 * - content: Full text content of the document
 * - createdAt: Timestamp when document was created
 * - updatedAt: Timestamp of last modification
 */
const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  }
);

// Add index on title for faster search queries
documentSchema.index({ title: 'text', content: 'text' });

export const Document = mongoose.model('Document', documentSchema);
