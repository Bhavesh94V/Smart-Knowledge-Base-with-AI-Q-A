import express from 'express';
import {
  createDocument,
  listDocuments,
  getDocument,
  deleteDocument,
} from '../controllers/documentController.js';

/**
 * Document Routes
 * 
 * Defines all HTTP endpoints for document management
 * 
 * ENDPOINTS:
 * POST   /documents           - Create new document (with text or file upload)
 * GET    /documents           - List all documents (with optional search)
 * GET    /documents/:id       - Get specific document
 * DELETE /documents/:id       - Delete document and its chunks
 */

const router = express.Router();

// POST /documents - Create a new document
router.post('/', createDocument);

// GET /documents - List all documents (supports search query param)
router.get('/', listDocuments);

// GET /documents/:id - Get a specific document by ID
router.get('/:id', getDocument);

// DELETE /documents/:id - Delete a document and all its chunks
router.delete('/:id', deleteDocument);

export default router;
