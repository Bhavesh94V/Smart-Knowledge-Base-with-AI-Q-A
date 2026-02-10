import express from 'express';
import { answerQuestion } from '../controllers/qaController.js';

/**
 * Q&A Routes
 * 
 * Defines the AI question-answering endpoint
 * 
 * ENDPOINTS:
 * POST   /qa   - Answer a question based on knowledge base
 */

const router = express.Router();

// POST /qa - Answer a question
router.post('/', answerQuestion);

export default router;
