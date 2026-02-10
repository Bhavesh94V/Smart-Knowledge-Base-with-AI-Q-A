# 📡 API Reference

Complete documentation of all backend API endpoints with examples.

---

## Base URL

```
http://localhost:5000
```

## Authentication

Currently no authentication required (scope: interview project).

For production: Add JWT tokens or API keys.

---

## Health Check

### GET /health

Check if backend is running and database is connected.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-02-10T12:00:00.000Z",
  "mongodb": "connected"
}
```

**Status codes:** 200

---

## Document Endpoints

### POST /documents

Create a new document with automatic chunking.

**Request body:**
```json
{
  "title": "Refund Policy",
  "content": "Our refund policy states that all refunds must be requested within 30 days of purchase. Refunds are processed within 5 business days after approval."
}
```

**Response:** 201
```json
{
  "success": true,
  "document": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Refund Policy",
    "content": "Our refund policy states that all refunds...",
    "createdAt": "2024-02-10T12:00:00.000Z",
    "chunkCount": 1
  }
}
```

**Error responses:**

400 - Missing fields
```json
{
  "error": "Title and content are required"
}
```

500 - Server error
```json
{
  "error": "Failed to create document"
}
```

**What happens:**
1. Document validated and saved to MongoDB
2. Text split into 400-800 character chunks
3. Chunks saved with reference to document
4. Response includes chunk count (useful for UI)

**Console output:**
```
[DocumentController] Creating document: "Refund Policy"
[Chunking] Split 250 characters into 1 chunks
[DocumentController] Document saved with ID: 507f1f77bcf86cd799439011
[DocumentController] Saved 1 chunks to database
```

---

### GET /documents

List all documents with optional search.

**Query parameters:**
- `search` (optional) - Search by title or content

**Examples:**

Get all documents:
```
GET /documents
```

Search for documents:
```
GET /documents?search=refund
```

**Response:** 200
```json
{
  "success": true,
  "documents": [
    {
      "id": "507f1f77bcf86cd799439011",
      "title": "Refund Policy",
      "createdAt": "2024-02-10T12:00:00.000Z",
      "chunkCount": 1
    },
    {
      "id": "507f1f77bcf86cd799439012",
      "title": "Terms of Service",
      "createdAt": "2024-02-10T11:00:00.000Z",
      "chunkCount": 3
    }
  ]
}
```

**What happens:**
1. Build MongoDB query (with or without search)
2. Find all matching documents
3. Count chunks for each document
4. Return sorted by creation date (newest first)

---

### GET /documents/:id

Get a single document with full content.

**Parameters:**
- `id` - Document MongoDB ObjectId

**Example:**
```
GET /documents/507f1f77bcf86cd799439011
```

**Response:** 200
```json
{
  "success": true,
  "document": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Refund Policy",
    "content": "Our refund policy states that all refunds...",
    "createdAt": "2024-02-10T12:00:00.000Z",
    "chunkCount": 1
  }
}
```

**Error responses:**

404 - Document not found
```json
{
  "error": "Document not found"
}
```

---

### DELETE /documents/:id

Delete a document and all its chunks.

**Parameters:**
- `id` - Document MongoDB ObjectId

**Example:**
```
DELETE /documents/507f1f77bcf86cd799439011
```

**Response:** 200
```json
{
  "success": true,
  "message": "Document deleted successfully",
  "chunksDeleted": 5
}
```

**Error responses:**

404 - Document not found
```json
{
  "error": "Document not found"
}
```

**What happens:**
1. Find document by ID
2. Delete document from database
3. Delete all chunks associated with document
4. Return deletion confirmation + chunk count

**Console output:**
```
[DocumentController] Deleting document: 507f1f77bcf86cd799439011
[DocumentController] Document deleted
[DocumentController] Deleted 5 chunks
```

---

## Q&A Endpoint

### POST /qa

Ask a question and get an AI-generated answer grounded in documents.

**Request body:**
```json
{
  "question": "What is your refund policy?",
  "mode": "all",
  "documentId": null
}
```

**Parameters:**
- `question` (required) - The question to ask
- `mode` (required) - "all" (search all documents) or "single" (search specific document)
- `documentId` (required if mode="single") - Document ID to search in

**Response:** 200
```json
{
  "success": true,
  "answer": "Refunds are processed within 5 business days after approval. You must request a refund within 30 days of purchase.",
  "citations": [
    {
      "documentTitle": "Refund Policy",
      "chunkIndex": 0,
      "snippet": "Our refund policy states that all refunds must be requested within 30 days of purchase. Refunds are processed within 5 business days after approval."
    }
  ],
  "relevantChunksCount": 1
}
```

**Error responses:**

400 - Invalid request
```json
{
  "error": "Question is required"
}
```

400 - Missing documentId in single mode
```json
{
  "error": "documentId is required when mode is \"single\""
}
```

500 - Gemini API error
```json
{
  "error": "Failed to generate answer",
  "details": "GEMINI_API_KEY not configured"
}
```

**What happens:**

1. **Validation**
   - Check question is not empty
   - Check mode is valid ("all" or "single")
   - Check documentId provided if single mode

2. **Retrieval**
   - Extract keywords from question
   - Query MongoDB for chunks
   - Score by keyword overlap
   - Return top 3-5 most relevant chunks

3. **AI Generation**
   - Format chunks into context string
   - Send to Gemini with grounding prompt
   - Get AI-generated answer

4. **Citation Extraction**
   - Pull document titles from used chunks
   - Extract first 150 characters of each chunk as snippet
   - Format for display

5. **Response**
   - Return answer + citations + metadata

**Console output:**
```
[QAController] Processing question...
[QAController] Question: "What is your refund policy?"
[QAController] Mode: all
[QAController] Step 1: Retrieving relevant chunks...
[Retrieval] Keywords extracted: refund, policy
[Retrieval] Found 10 total chunks in database
[Retrieval] Returning 1 most relevant chunks
[QAController] Found 1 relevant chunks
[QAController] Step 2: Formatting context...
[QAController] Step 3: Generating answer with Gemini...
[Gemini] Sending request to Gemini API...
[Gemini] Response received successfully
[QAController] Step 4: Extracting citations...
[QAController] ✓ Question answered successfully
```

---

## Example Workflows

### Workflow 1: Upload Document & Ask Question

**Step 1: Create document**
```bash
curl -X POST http://localhost:5000/documents \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Refund Policy",
    "content": "Refunds are processed within 5 business days after approval."
  }'
```

Response:
```json
{
  "success": true,
  "document": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Refund Policy",
    "createdAt": "2024-02-10T12:00:00.000Z",
    "chunkCount": 1
  }
}
```

**Step 2: Ask question**
```bash
curl -X POST http://localhost:5000/qa \
  -H "Content-Type: application/json" \
  -d '{
    "question": "How long do refunds take?",
    "mode": "all"
  }'
```

Response:
```json
{
  "success": true,
  "answer": "Refunds are processed within 5 business days after approval.",
  "citations": [
    {
      "documentTitle": "Refund Policy",
      "chunkIndex": 0,
      "snippet": "Refunds are processed within 5 business days after approval."
    }
  ],
  "relevantChunksCount": 1
}
```

---

### Workflow 2: Search Documents

**Get all documents matching "refund"**
```bash
curl http://localhost:5000/documents?search=refund
```

Response:
```json
{
  "success": true,
  "documents": [
    {
      "id": "507f1f77bcf86cd799439011",
      "title": "Refund Policy",
      "createdAt": "2024-02-10T12:00:00.000Z",
      "chunkCount": 1
    }
  ]
}
```

---

### Workflow 3: Query Single Document

**Ask question about specific document**
```bash
curl -X POST http://localhost:5000/qa \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the return process?",
    "mode": "single",
    "documentId": "507f1f77bcf86cd799439011"
  }'
```

---

## Retrieval Algorithm Details

### How Chunks Are Retrieved

When you ask a question, the backend:

1. **Keyword Extraction**
   ```
   Question: "How long do refunds take?"
   Keywords: ["refund", "take", "long", "time"]
   (Stop words removed: "how", "do")
   ```

2. **Chunk Scoring**
   ```
   For each chunk in database:
     - Count matches: "refunds take" = 2 matches
     - Count coverage: both keywords present = 2/4 coverage
     - Score = 2 + (2 * 2) = 6
   ```

3. **Selection**
   ```
   Sort by score descending
   Return top 3-5 chunks
   Send to Gemini with context
   ```

### Example Scoring

Document: "Refunds are processed within 5 business days after approval."

Question: "How long do refunds take?"

- Keyword matches: "refunds" (1) + "take" (0, not in chunk) = 1
- Keyword coverage: "refund" present = 1 keyword matched
- Score: 1 + (1 * 2) = 3 ✓ Selected

---

## Rate Limits

**Current:** None (development mode)

**Recommended for production:**
- 100 requests per minute per IP
- 10 requests per second for AI generation
- 1000 requests per day per API key

---

## Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (invalid input) |
| 404 | Not Found |
| 500 | Internal Server Error |

---

## Testing with Postman/cURL

### Health Check
```bash
curl http://localhost:5000/health
```

### Create Document
```bash
curl -X POST http://localhost:5000/documents \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Doc",
    "content": "This is test content for the knowledge base system."
  }'
```

### List Documents
```bash
curl http://localhost:5000/documents
```

### Ask Question
```bash
curl -X POST http://localhost:5000/qa \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is this document about?",
    "mode": "all"
  }'
```

### Delete Document
```bash
curl -X DELETE http://localhost:5000/documents/{DOCUMENT_ID}
```

---

**All endpoints return JSON responses for easy integration.**
