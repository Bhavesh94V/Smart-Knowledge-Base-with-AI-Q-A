# ⚡ Quick Start Guide

Get the Knowledge Base AI application running in 5 minutes.

---

## Prerequisites

- Node.js 18+ (check with `node --version`)
- pnpm or npm
- MongoDB (local or Atlas cloud)
- Google Gemini API key

---

## Step 1: Get Required Credentials

### MongoDB Connection String

**Option A: Local MongoDB**
```
mongodb://localhost:27017/knowledge-base
```

**Option B: MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create a cluster
4. Get connection string from "Connect" button
5. Should look like: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/`

### Google Gemini API Key

1. Go to https://ai.google.dev
2. Click "Get API Key" → "Create new project"
3. Copy your API key
4. Keep it safe (don't share!)

---

## Step 2: Setup Backend

```bash
# Navigate to backend
cd backend

# Install dependencies
pnpm install

# Create .env file
cat > .env << EOF
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
GEMINI_API_KEY=your_gemini_api_key_here
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
EOF

# Start backend server
pnpm dev
```

✅ Backend running at: `http://localhost:5000`

**Verify:** Open http://localhost:5000/health in browser. Should show:
```json
{
  "status": "ok",
  "mongodb": "connected"
}
```

---

## Step 3: Setup Frontend

```bash
# Go back to root
cd ..

# Install dependencies (if not done yet)
pnpm install

# Create .env.local file
cat > .env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:5000
EOF

# Start frontend server
pnpm dev
```

✅ Frontend running at: `http://localhost:3000`

---

## Step 4: Try It Out!

### 1. Add a Document

1. Open http://localhost:3000
2. Click **"Documents"** tab
3. Click **"Add Document"** button
4. Paste this content:

```
Our refund policy:
- Refunds must be requested within 30 days of purchase
- All refunds are processed within 5 business days
- To request a refund, email support@example.com with your order number
- We offer 100% money-back guarantee if you're not satisfied
```

5. Title: "Refund Policy"
6. Click **"Create Document"**

✅ Document added!

### 2. Ask a Question

1. Click **"Ask AI"** tab
2. Type: "How long do refunds take?"
3. Make sure **"All Documents"** is selected
4. Click **"Ask Question"**

✅ You should get an AI answer like:
```
"Refunds are processed within 5 business days."
```

With a citation showing which document it came from!

---

## Troubleshooting

### "Failed to load documents"
- Backend not running? Check `http://localhost:5000/health`
- CORS error? Make sure FRONTEND_URL in backend .env is `http://localhost:3000`

### "GEMINI_API_KEY not set"
- Check `.env` file in backend folder
- Verify API key is copied correctly
- Restart backend after updating .env

### "MongoDB connection failed"
- Check MONGO_URI is correct
- If using Atlas, ensure your IP is whitelisted
- Verify connection string has username:password

### "No answer generated"
- Ensure document has been uploaded first
- Check Gemini API quota (free tier: 60 req/min)
- Try simpler questions first

---

## Project Structure (Quick Reference)

```
/backend
  app.js                 ← Start here: Main server
  models/                ← Database schemas
  controllers/           ← Request handlers
  services/              ← Business logic
  
/app
  page.tsx              ← Main frontend page
  
/components
  DocumentLibrary.tsx   ← Upload/manage documents
  QAInterface.tsx       ← Ask questions
  
/lib
  api.ts                ← API client
```

---

## What Each Component Does

### DocumentLibrary Component
- Displays all uploaded documents
- Upload new documents
- Delete documents
- Shows how many chunks each document has

### QAInterface Component
- Text input for questions
- Switch between "All Documents" or "Specific Document"
- Display AI answer
- Show citations (sources)

### Retrieval Service (Backend)
- Takes your question
- Extracts keywords
- Finds relevant document chunks
- Scores by relevance
- Returns top 3-5 chunks

### Gemini Service (Backend)
- Takes question + relevant chunks
- Sends to Google Gemini API
- Gets AI-generated answer
- Returns answer grounded in documents

---

## Example Questions to Try

After uploading the refund policy document, try these questions:

1. "How long do refunds take?"
2. "What's your return policy?"
3. "How do I get a refund?"
4. "Is there a money-back guarantee?"
5. "How many days to request a refund?"

---

## Next Steps

- ✅ Try with multiple documents
- ✅ Upload your own documentation
- ✅ Read the full README.md for architecture details
- ✅ Check ARCHITECTURE.md for system design
- ✅ Review API.md for endpoint reference

---

## Production Deployment

### Frontend
```bash
# Build
pnpm build

# Deploy to Vercel/Netlify
# (just connect GitHub repo)
```

### Backend
```bash
# Build
pnpm build

# Deploy to Render/Railway/Heroku
# (set environment variables in dashboard)
```

---

## Performance Tips

- **Faster retrieval:** Add more keywords to questions
- **Better answers:** Use longer, more detailed documents
- **Scale up:** Consider vector embeddings for 10,000+ documents
- **Cost reduction:** Implement response caching

---

## Need Help?

- Check backend console for logs (prefixed with [Module])
- Visit https://ai.google.dev for Gemini docs
- Check API.md for endpoint examples

---

**You're all set! Happy knowledge base building! 🚀**
