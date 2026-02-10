# Error Handling & Troubleshooting Guide

## Overview

This document explains all error handling mechanisms in the project and how to fix common issues.

---

## Common Issues & Fixes

### 1. **Network Error: Cannot Connect to Backend**

**Error Message:**
```
Cannot connect to backend server
Make sure backend is running: npm run dev (from backend folder)
```

**Cause:**
- Backend server is not running
- Backend port (5000) is in use by another process
- Frontend/Backend URL mismatch
- Network connectivity issue

**Fix:**
```bash
# Terminal 1: Start Backend
cd backend
pnpm install    # If not already installed
pnpm dev        # Start server

# You should see:
# ✓ Server running on http://localhost:5000
# ✓ MongoDB connected successfully
```

**Verify Connection:**
- Backend should print: `✓ Server running on http://localhost:5000`
- Frontend will auto-connect and show documents
- If still failing, check `/health` endpoint in browser: http://localhost:5000/health

---

### 2. **MongoDB Connection Error**

**Error Message:**
```
✗ MongoDB connection failed: getaddrinfo ENOTFOUND cluster0.y2orx.mongodb.net
```

**Cause:**
- Invalid MongoDB connection string in `.env`
- Network blocked (firewall, VPN)
- MongoDB Atlas credentials incorrect
- Database user doesn't have access

**Fix:**
```bash
# 1. Check .env file in backend folder
cat backend/.env

# Should contain:
MONGO_URI=mongodb+srv://prajapatiharsh08:harsh875@cluster0.y2orx.mongodb.net/?appName=Cluster0

# 2. If missing, add it manually:
echo 'MONGO_URI=mongodb+srv://prajapatiharsh08:harsh875@cluster0.y2orx.mongodb.net/?appName=Cluster0' >> backend/.env

# 3. Restart backend:
cd backend
pnpm dev
```

**Verify Connection:**
- In backend logs, you should see: `✓ MongoDB connected successfully`
- Health check should show: `"mongodb": "connected"`

---

### 3. **Timeout Error: Backend is Slow to Respond**

**Error Message:**
```
Backend server is slow to respond
The server might be overloaded. Please try again.
```

**Cause:**
- Backend is processing a large document
- Network latency
- MongoDB query taking too long
- Server is overloaded

**Fix:**
- System automatically retries up to 3 times
- If still failing, restart backend:
  ```bash
  # Kill any existing backend process
  # Ctrl+C in terminal running backend
  
  # Restart:
  cd backend
  pnpm dev
  ```

---

### 4. **API Endpoint Not Found**

**Error Message:**
```
Backend endpoint not found
API URL might be incorrect
```

**Cause:**
- Wrong API URL in frontend `.env.local`
- Backend routes not properly mounted
- Route name typo

**Fix:**
```bash
# Check frontend .env.local
cat .env.local

# Should contain:
NEXT_PUBLIC_API_URL=http://localhost:5000

# If wrong, update it:
echo 'NEXT_PUBLIC_API_URL=http://localhost:5000' > .env.local

# Restart frontend:
pnpm dev
```

---

### 5. **CORS Error: Access-Control-Allow-Origin**

**Error Message:**
```
Access to XMLHttpRequest blocked by CORS policy
```

**Cause:**
- Frontend URL not whitelisted in backend CORS
- Backend CORS not properly configured
- Frontend and backend ports mismatch

**Fix (should be automatic):**
- Backend CORS is configured to allow: `http://localhost:3000`
- If frontend runs on different port, update backend `app.js`:
  ```javascript
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
  // Update to match your frontend port
  ```

---

### 6. **Validation Error: Document Content Too Short**

**Error Message:**
```
Document content must be at least 50 characters
```

**Cause:**
- Pasted document is too short for meaningful Q&A

**Fix:**
- Add more content to your document (minimum 50 characters)
- Try with longer, more detailed documents for better results

---

### 7. **Gemini API Error**

**Error Message:**
```
Gemini API call failed
```

**Cause:**
- Invalid API key in `.env`
- API quota exceeded
- Gemini API is temporarily down
- Network blocked

**Fix:**
```bash
# 1. Check API key in backend/.env
cat backend/.env | grep GEMINI_API_KEY

# 2. Verify it's the correct key (from Google AI Studio)
# Go to: https://aistudio.google.com/apikey

# 3. If wrong, update:
echo 'GEMINI_API_KEY=AIzaSyBcefFO0QYFdLI-hBJ3qC2By9zmk_G4BwA' >> backend/.env

# 4. Restart backend:
cd backend
pnpm dev
```

---

## Error Handling Architecture

### Frontend Error Handling Flow

```
User Action (Upload/Ask)
    ↓
API Call with Retry Logic (up to 3 attempts)
    ↓
Success? → Display Result
    ↓
Network Error? → Show "Backend Connection Failed" with setup instructions
    ↓
Server Error (5xx)? → Retry automatically
    ↓
Timeout? → Retry automatically
    ↓
Client Error (4xx)? → Show user-friendly message
    ↓
All Retries Failed? → Show helpful error with suggestions
```

### Error Information Captured

Each error includes:
- **Status Code** - HTTP status (e.g., 500, 404)
- **Message** - Human-readable error description
- **Suggestion** - How to fix it
- **Original Error** - Full error object for debugging
- **Timestamp** - When error occurred
- **URL & Method** - Which API endpoint failed

### Retry Logic

```javascript
// Automatic retries for:
- Network errors (ECONNREFUSED, etc.)
- Server errors (5xx status codes)
- Timeout errors

// Retry configuration:
- Max retries: 3 attempts
- Delay between retries: 1 second
- Total timeout: 10 seconds per request
```

---

## Debugging Tips

### 1. **Check Backend Logs**

```bash
# Backend logs show:
# - Incoming requests
# - Database connections
# - API calls to Gemini
# - Error stack traces

# Example log:
[2025-02-10T10:30:45.123Z] POST /documents
✓ Document created: "My Document"
Created 5 chunks
```

### 2. **Check Browser Console**

```javascript
// Open DevTools (F12) → Console tab

// You'll see detailed logs:
[API Retry] Attempt 1/3 after 1000ms...
[DocumentLibrary] Creating document: "My Doc"
[API Error] {
  status: 500,
  message: "Internal server error",
  suggestion: "Check backend logs for details"
}
```

### 3. **Health Check Endpoint**

```bash
# Check if backend is running:
curl http://localhost:5000/health

# Response should be:
{
  "status": "ok",
  "timestamp": "2025-02-10T10:30:45.123Z",
  "mongodb": "connected"
}
```

### 4. **Test Document Upload**

```bash
# Create test document via API:
curl -X POST http://localhost:5000/documents \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Doc",
    "content": "This is a test document with enough content to test the system properly."
  }'

# Response should include:
{
  "_id": "...",
  "title": "Test Doc",
  "chunkCount": 1,
  "createdAt": "..."
}
```

### 5. **Test Q&A**

```bash
# Ask a question:
curl -X POST http://localhost:5000/qa \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is in the document?",
    "mode": "all"
  }'

# Response should include:
{
  "answer": "The document is a test document...",
  "citations": [
    {
      "documentTitle": "Test Doc",
      "chunkIndex": 0,
      "snippet": "..."
    }
  ]
}
```

---

## Error Categories

### Network Errors
- Cannot reach backend server
- Timeout connecting
- Network unreachable
- Connection refused

**Solution:** Start backend server, check firewall

### Database Errors
- MongoDB connection failed
- Document not found
- Database locked
- Query timeout

**Solution:** Check MongoDB URI, restart MongoDB connection

### API Errors
- Invalid request format
- Missing required fields
- Document content too short
- Question too short

**Solution:** Validate input before sending

### Server Errors
- Internal server error (500)
- Service unavailable (503)
- Gateway timeout (504)

**Solution:** Check backend logs, restart server

### Validation Errors
- Title/content empty
- Question empty
- Invalid document ID
- Invalid parameters

**Solution:** Enter valid data, check error message

---

## Performance Considerations

### Chunking
- Documents are automatically split into 400-800 character chunks
- Larger documents take longer to process
- Each chunk is indexed for fast retrieval

### Retrieval
- Keyword-based scoring (fast)
- Up to 5 most relevant chunks retrieved
- Scoring considers title match weight 2x

### AI Generation
- Gemini processes retrieved chunks
- Includes grounding prompt to prevent hallucinations
- Generation time: 2-10 seconds depending on complexity

---

## Prevention Best Practices

1. **Always Start Backend First**
   ```bash
   cd backend && pnpm dev
   ```

2. **Check Environment Variables**
   ```bash
   cat backend/.env
   cat .env.local
   ```

3. **Monitor Console Logs**
   - Browser console: Shows client-side errors
   - Backend terminal: Shows server-side errors

4. **Use Health Check**
   - Before testing, verify: http://localhost:5000/health

5. **Test with Valid Input**
   - Document: At least 50 characters
   - Question: At least 5 characters
   - Both required

---

## Support

If issues persist:

1. **Check this guide** - Most common issues covered above
2. **Review backend logs** - Error details in server output
3. **Check browser console** - Client-side error details
4. **Verify environment variables** - Ensure all required vars set
5. **Restart everything** - Kill and restart backend + frontend

---

## Quick Reference

| Issue | Command |
|-------|---------|
| Backend not running | `cd backend && pnpm dev` |
| Wrong MongoDB URI | Update `backend/.env` |
| Wrong API URL | Update `.env.local` |
| CORS error | Check FRONTEND_URL in backend/.env |
| Gemini API error | Check GEMINI_API_KEY in backend/.env |
| Port already in use | `lsof -i :5000` then kill process |
| Cache issues | Clear browser cache, restart servers |

---

Generated: 2025-02-10
Last Updated: Error handling improvements v2
