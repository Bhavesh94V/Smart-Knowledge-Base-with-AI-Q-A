/**
 * Text Chunking Service
 * 
 * PURPOSE:
 * Splits large documents into smaller 400-800 character chunks
 * This allows efficient storage and retrieval without processing entire documents
 * 
 * ALGORITHM:
 * 1. Split by sentences/paragraphs to maintain context
 * 2. Group sentences into chunks of 400-800 characters
 * 3. Respect natural boundaries (periods, newlines) when possible
 * 4. Each chunk stores: text, documentId, and chunkIndex
 */

/**
 * Creates chunks from document text
 * @param {string} text - The full document text to chunk
 * @returns {Array} Array of chunk objects with chunk indices and text
 * 
 * EXAMPLE:
 * Input: "This is sentence one. This is sentence two. This is sentence three."
 * Output: [
 *   { chunkIndex: 0, text: "This is sentence one. This is sentence two..." },
 *   { chunkIndex: 1, text: "This is sentence three..." }
 * ]
 */
export function createChunks(text) {
  const MIN_CHUNK_SIZE = 50;   // Reduced from 400 to capture short documents
  const MAX_CHUNK_SIZE = 1000;

  // Split text into sentences/paragraphs while preserving structure
  const paragraphs = text.split(/\n+/).filter((p) => p.trim().length > 0);

  const chunks = [];
  let currentChunk = '';
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    // If adding this paragraph would exceed max size and we have content
    if (
      currentChunk.length + paragraph.length > MAX_CHUNK_SIZE &&
      currentChunk.length > 0
    ) {
      // Save current chunk if it has content
      if (currentChunk.length > 0) {
        chunks.push({
          chunkIndex: chunkIndex++,
          text: currentChunk.trim(),
        });
        currentChunk = '';
      }
    }

    // Add paragraph to current chunk
    currentChunk += (currentChunk.length > 0 ? '\n' : '') + paragraph;
  }

  // Don't forget the last chunk - save it if it has any content
  if (currentChunk.length > 0) {
    chunks.push({
      chunkIndex: chunkIndex,
      text: currentChunk.trim(),
    });
  }

  console.log(
    `[Chunking] Split ${text.length} characters into ${chunks.length} chunks`
  );
  return chunks;
}

/**
 * Extracts keywords from text for relevance scoring
 * @param {string} text - Text to extract keywords from
 * @returns {Array} Array of keywords (lowercased, deduplicated)
 * 
 * LOGIC:
 * - Convert to lowercase for case-insensitive matching
 * - Remove common stop words (the, a, is, etc.)
 * - Split into words and filter
 */
export function extractKeywords(text) {
  // Common words to ignore (stop words)
  const stopWords = new Set([
    'the',
    'a',
    'an',
    'and',
    'or',
    'but',
    'in',
    'on',
    'at',
    'to',
    'for',
    'is',
    'are',
    'was',
    'were',
    'be',
    'been',
    'being',
    'have',
    'has',
    'had',
    'do',
    'does',
    'did',
    'will',
    'would',
    'should',
    'could',
    'may',
    'might',
    'must',
    'can',
    'of',
    'from',
    'by',
    'with',
    'as',
    'if',
    'this',
    'that',
    'these',
    'those',
    'what',
    'which',
    'who',
    'whom',
    'i',
    'you',
    'he',
    'she',
    'it',
    'we',
    'they',
    'them',
  ]);

  // Extract words, convert to lowercase, remove stop words
  const keywords = text
    .toLowerCase()
    .split(/\W+/)
    .filter(
      (word) =>
        word.length > 2 && // Ignore very short words
        !stopWords.has(word) // Ignore stop words
    );

  // Return unique keywords
  return [...new Set(keywords)];
}
