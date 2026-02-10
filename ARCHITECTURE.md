# 🏗️ Architecture Documentation

Complete technical breakdown of the Knowledge Base AI system.

---

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND (Next.js)                     │
│  ┌──────────────────┐    ┌──────────────────┐              │
│  │ Document Library │    │  Q&A Interface   │              │
│  └────────┬─────────┘    └────────┬─────────┘              │
└───────────┼─────────────────────────┼──────────────────────┘
            │                         │
            │    Axios HTTP Calls     │
            │ (JSON requests/response)│
            └────────────┬────────────┘
                         │
        ┌────────────────▼────────────────┐
        │     API Gateway (CORS)          │
        │     http://localhost:5000       │
        └────────────────┬────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│                   BACKEND (Express)                         │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Route Handlers                         │   │
│  │  POST /documents    GET /documents    DELETE /...   │   │
│  │  POST /qa           GET /health                     │   │
│  └──────┬──────────────────────┬─────────────────┬─────┘   │
│         │                      │                 │         │
│  ┌──────▼──────┐  ┌───────────▼────────┐  ┌────▼───────┐ │
│  │ Document    │  │ Q&A                │  │ Utilities  │ │
│  │ Controller  │  │ Controller         │  │            │ │
│  └──────┬──────┘  └───────────┬────────┘  └────────────┘ │
│         │                     │                          │
│  ┌──────▼─────────────────────▼──────────────────────┐   │
│  │              Service Layer                        │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌─────────┐ │   │
│  │  │ Chunking     │  │ Retrieval    │  │ Gemini  │ │   │
│  │  │ - Split text │  │ - Keyword    │  │ - AI    │ │   │
│  │  │ - 400-800ch  │  │ - Top-K      │  │ - Prompt│ │   │
│  │  └──────────────┘  └──────────────┘  └─────────┘ │   │
│  └────────────────┬──────────────────┬────────────────┘   │
└───────────────────┼──────────────────┼──────────────────────┘
                    │                  │
        ┌───────────▼──┐    ┌──────────▼─────────┐
        │   MongoDB    │    │ Google Gemini API  │
        │ (Documents & │    │  (AI Generation)   │
        │   Chunks)    │    │                    │
        └──────────────┘    └────────────────────┘
```

---

## Component Architecture

### Frontend Layer

#### Pages
- **`app/page.tsx`** - Main app page with tabbed interface
  - Renders DocumentLibrary and QAInterface components
  - Manages active tab state
  - Provides header and footer

#### Components
- **`DocumentLibrary.tsx`** - Document management UI
  - Fetch and display all documents
  - Add new documents (textarea input)
  - Delete documents with confirmation
  - Search documents (built into API)
  - Loading states and error handling

- **`QAInterface.tsx`** - Question answering UI
  - Question input textarea
  - Mode selection (all documents vs specific)
  - Display AI answer in card
  - Show citations with document snippets
  - Error handling and validation

- **`ui/*`** - shadcn/ui components (buttons, cards, tabs, etc.)

#### Services
- **`lib/api.ts`** - Centralized API client
  - Axios instance with base URL
  - Response error interceptor
  - Typed functions for all endpoints
  - Clean error messages

### Backend Layer

#### Request Flow (Express Middleware Chain)
```
Request comes in
    ↓
CORS middleware (validate origin)
    ↓
JSON parser (parse body)
    ↓
Request logger (log endpoint)
    ↓
Route matcher (find handler)
    ↓
Controller (handle HTTP logic)
    ↓
Service (handle business logic)
    ↓
Model (interact with MongoDB)
    ↓
Response returned
```

#### Controllers

**`controllers/documentController.js`**
- **`createDocument(req, res)`**
  - Validate input (title & content)
  - Save document to MongoDB
  - Generate chunks from content
  - Save chunks to database
  - Return created document + chunk count

- **`listDocuments(req, res)`**
  - Build search query if needed
  - Fetch documents from MongoDB
  - Count chunks for each document
  - Return document list

- **`getDocument(req, res)`**
  - Find document by ID
  - Return full document + metadata
  - Return 404 if not found

- **`deleteDocument(req, res)`**
  - Verify document exists
  - Delete document
  - Delete all related chunks
  - Return deletion count

**`controllers/qaController.js`**
- **`answerQuestion(req, res)`**
  - Validate question input
  - Call retrieval service (get chunks)
  - Call Gemini service (generate answer)
  - Extract citations
  - Return answer + citations + metadata

#### Services

**`services/chunking.js`** - Text Processing
```
createChunks(text) → Array of chunks
├─ Split text into paragraphs
├─ Group into 400-800 char chunks
├─ Number each chunk (0, 1, 2...)
└─ Return with metadata

extractKeywords(text) → Array of keywords
├─ Convert to lowercase
├─ Remove stop words
├─ Filter by length
└─ Return unique keywords
```

**`services/retrieval.js`** - Chunk Selection
```
retrieveRelevantChunks(question, documentId?) → Array of chunks
├─ Extract keywords from question
├─ Query MongoDB for chunks
├─ Score chunks by keyword overlap
├─ Sort by relevance
└─ Return top 3-5 chunks

formatChunksForContext(chunks) → String
├─ Group chunks by document
├─ Format with headers and indices
└─ Return formatted context

extractCitations(chunks) → Array of citations
├─ Get document title, chunk index, snippet
└─ Return citation objects
```

**`services/gemini.js`** - AI Integration
```
generateAnswer(question, contextChunks) → String
├─ Initialize Gemini client
├─ Build user prompt with context
├─ Set low temperature (0.3) for determinism
├─ Call Gemini API
├─ Return generated answer

isGeminiConfigured() → Boolean
└─ Check if API key is set
```

#### Models (MongoDB Schemas)

**`models/Document.js`**
```javascript
{
  _id: ObjectId,
  title: String,        // Document name
  content: String,      // Full text
  createdAt: Date,      // Auto
  updatedAt: Date       // Auto
}
```

**`models/Chunk.js`**
```javascript
{
  _id: ObjectId,
  documentId: ObjectId,  // Reference to Document
  chunkIndex: Number,    // 0, 1, 2...
  text: String,          // 400-800 chars
  createdAt: Date,       // Auto
  updatedAt: Date        // Auto
}
```

#### Routes

**`routes/documents.js`**
```
POST   /documents       → createDocument
GET    /documents       → listDocuments (search?)
GET    /documents/:id   → getDocument
DELETE /documents/:id   → deleteDocument
```

**`routes/qa.js`**
```
POST   /qa              → answerQuestion
```

---

## Data Flow Diagrams

### Document Creation Flow

```
User: Pastes document content
  ↓
Frontend: Form validation
  ↓
Frontend: POST /documents {title, content}
  ↓
Backend: documentController.createDocument()
  ├─ Validate input
  ├─ Save to Database: Document
  │  └─ Gets assigned _id
  ├─ Call chunking.createChunks()
  │  └─ Returns: [{chunkIndex: 0, text: "..."}, ...]
  ├─ Save to Database: Chunk[] (with documentId)
  └─ Return: {success: true, document: {...}}
  ↓
Frontend: Update document list
  ↓
User: Sees new document
```

### Question Answering Flow

```
User: Types question + selects mode
  ↓
Frontend: Validation
  ↓
Frontend: POST /qa {question, mode, documentId?}
  ↓
Backend: qaController.answerQuestion()
  ├─ Validate input
  ├─ Call retrieval.retrieveRelevantChunks()
  │  ├─ Extract keywords: chunking.extractKeywords()
  │  ├─ Query MongoDB: Chunk.find()
  │  ├─ Score by keyword overlap
  │  ├─ Sort & return top 3-5
  │  └─ Return: [{_id, documentId, text, chunkIndex, score}, ...]
  ├─ Call retrieval.formatChunksForContext()
  │  └─ Return: String formatted context
  ├─ Call gemini.generateAnswer(question, context)
  │  ├─ Build system prompt (grounding rules)
  │  ├─ Build user prompt (context + question)
  │  ├─ Call Gemini API
  │  └─ Return: answer string
  ├─ Call retrieval.extractCitations()
  │  └─ Return: [{documentTitle, chunkIndex, snippet}, ...]
  └─ Return: {answer, citations, metadata}
  ↓
Frontend: Display answer + citations
  ↓
User: Reads answer with sources
```

---

## Database Schema

### Document Collection
```
db.documents {
  _id: ObjectId("507f1f77bcf86cd799439011"),
  title: "Refund Policy",
  content: "Full document text here...",
  createdAt: ISODate("2024-02-10T12:00:00.000Z"),
  updatedAt: ISODate("2024-02-10T12:00:00.000Z")
}

Index: text index on title + content for search
```

### Chunk Collection
```
db.chunks {
  _id: ObjectId("507f1f77bcf86cd799439012"),
  documentId: ObjectId("507f1f77bcf86cd799439011"),
  chunkIndex: 0,
  text: "Refunds are processed within 5 business days...",
  createdAt: ISODate("2024-02-10T12:00:00.000Z"),
  updatedAt: ISODate("2024-02-10T12:00:00.000Z")
}

Index: composite on (documentId, chunkIndex)
```

---

## Error Handling Strategy

### Frontend
- API call errors caught with try/catch
- User-friendly error messages displayed
- Network errors handled gracefully
- Loading states prevent duplicate submissions
- Form validation before API calls

### Backend
- Input validation in controllers
- MongoDB errors caught and logged
- Gemini API errors caught and re-thrown
- Global error handler catches uncaught errors
- All errors return JSON response

### Common Error Responses
```json
{
  "error": "Document not found",
  "details": "Optional error details"
}
```

---

## Performance Considerations

### Frontend
- Components are properly memoized (no unnecessary re-renders)
- API calls cached with axios (GET requests only)
- Async/await for clean async code
- Conditional rendering avoids unnecessary DOM updates

### Backend
- MongoDB indices on frequently queried fields
- Lean queries for read-only operations
- Connection pooling (maxPoolSize: 10)
- Efficient pagination (not implemented yet, but ready)

### AI Integration
- Gemini API caching handled by Google
- Temperature set to 0.3 (deterministic, faster)
- Output tokens limited to 1024 (prevents huge responses)

---

## Security Architecture

### Authentication & Authorization
- ✗ Not implemented (scope: interview project)
- Would add: JWT tokens, user IDs, RLS policies

### Input Validation
- All user input validated in controllers
- Document title and content required
- Question required before API call
- Select dropdown prevents invalid documentId

### Database Security
- MongoDB connection authenticated
- Mongoose prevents SQL injection
- Environment variables for secrets

### API Security
- CORS restricted to frontend origin
- Rate limiting not implemented (would add in production)
- Request size limits could be added

---

## Deployment Considerations

### Frontend Deployment
- Next.js build output ready for Vercel/Netlify
- Environment variable: `NEXT_PUBLIC_API_URL`
- Static optimization for images

### Backend Deployment
- Express ready for Node.js hosts (Render, Railway, Heroku)
- Graceful shutdown implemented
- Environment variables for secrets
- Health check endpoint for monitoring

### Database Deployment
- MongoDB Atlas (cloud) recommended
- Connection string in environment variable
- Automatic backups enabled

---

## Monitoring & Logging

### Console Logs
- Prefixed with `[Module]` for easy filtering
- Levels: log, warn, error
- Request logging in middleware
- Performance metrics could be added

### Future Enhancements
- Structured logging (Winston, Pino)
- Error tracking (Sentry)
- Performance monitoring (New Relic)
- Database monitoring

---

## Testing Strategy (Not Implemented)

### Unit Tests
- Controller logic (mocking services)
- Service logic (chunking, retrieval)
- Utility functions

### Integration Tests
- API endpoints (with MongoDB)
- Database queries
- Gemini API integration (mocked)

### E2E Tests
- Document creation flow
- Q&A flow with assertions
- Error scenarios

---

## Future Architecture Improvements

### Short-term
1. Add vector embeddings (Pinecone/Weaviate)
2. Implement caching (Redis)
3. Add user authentication (Auth.js)
4. Pagination for document list

### Medium-term
1. Document versioning
2. Chat history per session
3. Multi-language support
4. Advanced search filters

### Long-term
1. Real-time collaboration
2. Document OCR from PDFs
3. Custom fine-tuned models
4. Advanced analytics dashboard

---

**This architecture is designed for clarity, scalability, and production-readiness.**
