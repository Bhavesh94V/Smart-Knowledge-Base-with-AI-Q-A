import { retrieveRelevantChunks, formatChunksForContext, extractCitations } from '../services/retrieval.js';
import { generateAnswer } from '../services/gemini.js';

/**
 * Q&A Controller
 * 
 * PURPOSE:
 * Handles the complete Q&A pipeline:
 * 1. Receive user question
 * 2. Retrieve relevant chunks
 * 3. Generate grounded answer using Gemini
 * 4. Extract and format citations
 * 5. Return answer with citations
 */

/**
 * POST /qa
 * Answer a question based on knowledge base
 * 
 * REQUEST BODY:
 * {
 *   "question": "What is your refund policy?",
 *   "mode": "all" or "single",
 *   "documentId": "optional-doc-id-if-mode-is-single"
 * }
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "answer": "Refunds are processed within 5 business days...",
 *   "citations": [
 *     {
 *       "documentTitle": "Refund Policy",
 *       "chunkIndex": 0,
 *       "snippet": "Refunds are processed..."
 *     }
 *   ]
 * }
 * 
 * PIPELINE:
 * 1. Validate request
 * 2. Retrieve relevant chunks using keyword-based retrieval
 * 3. Format chunks into context
 * 4. Send to Gemini API with grounding prompt
 * 5. Extract citations from used chunks
 * 6. Return answer + citations
 */
export async function answerQuestion(req, res) {
  try {
    const { question, mode = 'all', documentId } = req.body;

    // Validate input
    if (!question || question.trim().length === 0) {
      return res
        .status(400)
        .json({ error: 'Question is required' });
    }

    if (mode !== 'all' && mode !== 'single') {
      return res
        .status(400)
        .json({ error: 'Mode must be "all" or "single"' });
    }

    if (mode === 'single' && !documentId) {
      return res
        .status(400)
        .json({ error: 'documentId is required when mode is "single"' });
    }

    console.log('[QAController] Processing question...');
    console.log(`[QAController] Question: "${question}"`);
    console.log(`[QAController] Mode: ${mode}`);

    // STEP 1: Retrieve relevant chunks
    console.log('[QAController] Step 1: Retrieving relevant chunks...');
    const relevantChunks = await retrieveRelevantChunks(
      question,
      mode === 'single' ? documentId : null
    );

    if (relevantChunks.length === 0) {
      console.log('[QAController] No relevant chunks found');
      return res.status(200).json({
        success: true,
        answer:
          "I don't know based on the provided documents. The knowledge base doesn't contain information relevant to your question.",
        citations: [],
        relevantChunksCount: 0,
      });
    }

    console.log(
      `[QAController] Found ${relevantChunks.length} relevant chunks`
    );

    // STEP 2: Format chunks into context string for Gemini
    console.log('[QAController] Step 2: Formatting context...');
    const contextChunks = formatChunksForContext(relevantChunks);

    // STEP 3: Generate answer using Gemini
    console.log('[QAController] Step 3: Generating answer with Gemini...');
    const answer = await generateAnswer(question, contextChunks);

    // STEP 4: Extract citations
    console.log('[QAController] Step 4: Extracting citations...');
    const citations = extractCitations(relevantChunks);

    console.log('[QAController] ✓ Question answered successfully');
    console.log(`[QAController] Generated answer (${answer.length} chars)`);
    console.log(`[QAController] Created ${citations.length} citations`);

    // Return successful response
    res.status(200).json({
      success: true,
      answer,
      citations,
      relevantChunksCount: relevantChunks.length,
    });
  } catch (error) {
    const errorMessage = error.message || 'Unknown error';
    console.error(`[QAController] Error answering question: ${errorMessage}`);

    res.status(500).json({
      success: false,
      error: errorMessage,
      message: errorMessage,
    });
  }
}
