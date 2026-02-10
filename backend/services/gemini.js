// import { GoogleGenerativeAI } from '@google/generative-ai';

// /**
//  * Gemini AI Service
//  *
//  * PURPOSE:
//  * Handles all communication with Google Gemini API
//  * Enforces grounding rules to prevent hallucinations
//  *
//  * KEY PRINCIPLE:
//  * The system prompt and user prompt are designed to force the AI to:
//  * - ONLY use provided context
//  * - Refuse to answer if information is not in the context
//  * - Provide clear citations
//  *
//  * This prevents AI hallucinations (making up information)
//  */

// // Initialize Gemini API client with API key from environment
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// /**
//  * SYSTEM PROMPT
//  * This instruction set is sent to Gemini for EVERY request
//  * It trains the model to be grounded and not hallucinate
//  */
// const SYSTEM_PROMPT = `You are a helpful assistant for a Knowledge Base system.

// CRITICAL RULES:
// 1. You MUST answer ONLY based on the provided context
// 2. You MUST NOT use external knowledge or make assumptions
// 3. If the answer is NOT in the provided context, respond with exactly: "I don't know based on the provided documents."
// 4. Do NOT attempt to answer if you don't have sufficient context
// 5. Be concise and direct in your answers

// Your goal is to be accurate and trustworthy, not to appear knowledgeable.`;

// /**
//  * Generates an AI response to a question based on provided context
//  * @param {string} question - User's question
//  * @param {string} contextChunks - Formatted context from relevant chunks
//  * @returns {Promise<string>} AI-generated answer grounded in context
//  *
//  * FLOW:
//  * 1. Build user prompt with context + question
//  * 2. Send to Gemini with system instructions
//  * 3. Get response and validate it's grounded
//  * 4. Return answer (or "I don't know..." if not in context)
//  */
// export async function generateAnswer(question, contextChunks) {
//   try {
//     // Initialize the model (gemini-pro is the text generation model)
//     const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

//     // Build the user prompt with context
//     // This ensures the AI sees the context chunks before the question
//     const userPrompt = `Context from knowledge base:
// ---
// ${contextChunks}
// ---

// User Question: ${question}

// Remember: Only answer based on the above context. If the answer is not in the context, say "I don't know based on the provided documents."`;

//     console.log('[Gemini] Sending request to Gemini API...');
//     console.log(`[Gemini] Question: ${question}`);
//     console.log(
//       `[Gemini] Context chunks length: ${contextChunks.length} characters`
//     );

//     // Send request to Gemini with system prompt
//     // NOTE: Gemini doesn't have a separate "system prompt" parameter in this SDK version,
//     // so we include grounding rules in the user message
//     const response = await model.generateContent({
//       contents: [
//         {
//           role: 'user',
//           parts: [
//             {
//               text: `${SYSTEM_PROMPT}\n\n${userPrompt}`,
//             },
//           ],
//         },
//       ],
//       generationConfig: {
//         temperature: 0.3, // Lower temperature = more deterministic, less creative (better for grounded answers)
//         topK: 40,
//         topP: 0.95,
//         maxOutputTokens: 1024,
//       },
//     });

//     // Extract the text response
//     const answer = response.response.text();

//     console.log('[Gemini] Response received successfully');
//     console.log(`[Gemini] Answer length: ${answer.length} characters`);

//     return answer;
//   } catch (error) {
//     // Check if it's an API key error
//     const errorMessage = error.message || '';
//     const isApiKeyError = errorMessage.includes('API key') || errorMessage.includes('UNAUTHENTICATED');

//     console.error('[Gemini] Error calling Gemini API:', {
//       errorType: isApiKeyError ? 'INVALID_API_KEY' : 'API_ERROR',
//       message: error.message,
//       status: error.status,
//       fullError: error,
//     });

//     if (isApiKeyError) {
//       throw new Error(
//         'Gemini API Key Error: The API key in backend/.env is invalid or expired. ' +
//         'Please check your GEMINI_API_KEY environment variable.'
//       );
//     }

//     throw new Error(`Failed to generate answer: ${error.message}`);
//   }
// }

// /**
//  * Validates if Gemini API key is configured
//  * @returns {boolean} True if API key is set
//  */
// export function isGeminiConfigured() {
//   return !!process.env.GEMINI_API_KEY;
// }

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'

const SYSTEM_PROMPT = `You are a helpful assistant for a Knowledge Base system.

CRITICAL RULES:
1. You MUST answer ONLY based on the provided context
2. You MUST NOT use external knowledge
3. If the answer is NOT in context, respond exactly: "I don't know based on the provided documents."
4. Be concise and direct.`

export async function generateAnswer(question, contextChunks) {
  try {
    console.log('[Gemini] Sending request via REST...')

    const body = {
      contents: [
        {
          parts: [
            {
              text: `${SYSTEM_PROMPT}

Context:
${contextChunks}

Question: ${question}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024
      }
    }

    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify(body)
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('[Gemini API Error]', data)
      throw new Error(data.error?.message || 'Gemini request failed')
    }

    const answer =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "I don't know based on the provided documents."

    console.log('[Gemini] Response received successfully')
    return answer
  } catch (error) {
    console.error('[Gemini Fetch Error]', error.message)
    throw new Error('Gemini API Error: ' + error.message)
  }
}

export function isGeminiConfigured() {
  return !!process.env.GEMINI_API_KEY
}
