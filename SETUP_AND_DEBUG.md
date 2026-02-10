# Complete Setup & Debugging Guide

## 🚀 Quick Start (5 Minutes)

### Terminal 1: Start Backend
```bash
cd backend
pnpm install
pnpm dev
```

**Expected output:**
```
✓ MongoDB connected successfully
✓ Server running on http://localhost:5000
✓ CORS enabled for: http://localhost:3000

AVAILABLE ENDPOINTS:
  GET  /health
  POST   /documents
  GET    /documents
  etc...
```

### Terminal 2: Start Frontend
```bash
cd ..
pnpm dev
```

**Expected output:**
```
 ▲ Next.js 16.1.6
 - Local: http://localhost:3000
 ✓ Ready
```

### Browser
Open: http://localhost:3000

**Expected behavior:**
- Page loads with "Smart Knowledge Base with AI Q&A" header
- Two tabs: "📚 Documents" and "🤖 Ask AI"
- Documents tab shows "No documents yet"

---

## ✅ Verification Steps

### Step 1: Check Backend Health
```bash
# In browser or terminal:
curl http://localhost:5000/health
```

**Correct response:**
```json
{
  "status": "ok",
  "timestamp": "2025-02-10T10:30:45.123Z",
  "mongodb": "connected"
}
```

### Step 2: Check Frontend Connection
1. Open browser DevTools (F12)
2. Go to Console tab
3. You should see: `[QAInterface] Loaded documents: []`
4. No red errors

### Step 3: Test Document Upload
1. Go to "📚 Documents" tab
2. Click "Add Document" button
3. Enter:
   - Title: "Test Document"
   - Content: "This is a test document with enough content to verify the system works properly."
4. Click "Create Document"

**Correct response:**
- Document appears in list
- Shows chunk count
- Success message in console

### Step 4: Test Q&A
1. Go to "🤖 Ask AI" tab
2. You should see "Test Document" in dropdown
3. Ask: "What is the document about?"
4. Click "Send"

**Correct response:**
- "Generating answer..." then answer appears
- Shows document as citation
- Green success box

---

## 🔴 Troubleshooting

### Issue 1: "Cannot connect to backend server"

**Symptoms:**
- Red error banner on page
- "Cannot connect to backend server"

**Diagnosis:**
1. Check backend terminal - should see "Server running..."
2. Test health endpoint: `curl http://localhost:5000/health`

**Fixes (in order):**
```bash
# 1. Verify backend is running
ps aux | grep node

# 2. If not running, start it:
cd backend
pnpm dev

# 3. If port 5000 already in use:
lsof -i :5000  # Find process using port
kill -9 <PID>  # Kill the process

# 4. If still failing, check if port is available:
netstat -tlnp | grep 5000
```

---

### Issue 2: "Backend running but MongoDB not connected"

**Symptoms:**
- Backend starts but shows MongoDB error
- Health endpoint shows `"mongodb": "disconnected"`

**Diagnosis:**
1. Check MONGO_URI in `backend/.env`:
   ```bash
   cat backend/.env | grep MONGO_URI
   ```

2. Verify connection string is correct:
   ```
   MONGO_URI=mongodb+srv://prajapatiharsh08:harsh875@cluster0.y2orx.mongodb.net/?appName=Cluster0
   ```

**Fixes:**
```bash
# 1. Add/update MONGO_URI in backend/.env
echo 'MONGO_URI=mongodb+srv://prajapatiharsh08:harsh875@cluster0.y2orx.mongodb.net/?appName=Cluster0' > backend/.env

# 2. Add other required vars
echo 'PORT=5000' >> backend/.env
echo 'GEMINI_API_KEY=AIzaSyBcefFO0QYFdLI-hBJ3qC2By9zmk_G4BwA' >> backend/.env
echo 'FRONTEND_URL=http://localhost:3000' >> backend/.env

# 3. Restart backend:
cd backend
pnpm dev
```

**Verify:**
- Backend logs should show: `✓ MongoDB connected successfully`
- Health check should show: `"mongodb": "connected"`

---

### Issue 3: "Error: getaddrinfo ENOTFOUND cluster0.y2orx.mongodb.net"

**Symptoms:**
- Backend cannot find MongoDB server
- Error in backend logs

**Causes:**
- Network blocked (firewall, VPN)
- Wrong MongoDB URI
- MongoDB credentials invalid
- MongoDB Atlas network not whitelist

**Fixes:**
1. **Check network connectivity:**
   ```bash
   # Can you reach MongoDB?
   ping cluster0.y2orx.mongodb.net
   
   # Can you curl it?
   curl https://cluster0.y2orx.mongodb.net
   ```

2. **Check firewall:**
   ```bash
   # On macOS:
   sudo lsof -i :27017
   
   # Check if MongoDB port is open
   ```

3. **Verify credentials:**
   - Go to MongoDB Atlas
   - Check username: `prajapatiharsh08`
   - Check password: `harsh875`
   - Verify in connection string

4. **Whitelist IP (if using Atlas):**
   - Go to MongoDB Atlas → Network Access
   - Add your IP or `0.0.0.0/0` (allow all)

---

### Issue 4: "Timeout error: Backend server is slow to respond"

**Symptoms:**
- After 3 retries, timeout error
- "Backend server is slow to respond"

**Causes:**
- Large document being processed
- MongoDB query taking too long
- Gemini API slow
- Network latency

**Fixes:**
1. **Check backend logs for slow queries:**
   ```
   Check backend terminal for processing time
   ```

2. **Try with smaller document:**
   - Small test: 100 characters
   - Medium: 1,000 characters
   - Large: 10,000+ characters

3. **Restart services:**
   ```bash
   # Kill and restart backend
   Ctrl+C  # In backend terminal
   pnpm dev
   ```

4. **Check network:**
   ```bash
   # Test latency to MongoDB
   ping cluster0.y2orx.mongodb.net
   ```

---

### Issue 5: "CORS error: Access to XMLHttpRequest blocked"

**Symptoms:**
- Browser console shows CORS error
- Cannot make API calls from frontend

**Causes:**
- Frontend URL not in CORS whitelist
- CORS not enabled in backend
- Wrong protocol or port

**Fixes:**
1. **Check backend CORS config:**
   ```bash
   cat backend/app.js | grep -A 5 "cors("
   ```

2. **Update if needed:**
   - Frontend runs on different port?
   - Update backend FRONTEND_URL:
     ```javascript
     const FRONTEND_URL = 'http://localhost:3000';
     ```

3. **Restart backend:**
   ```bash
   cd backend
   pnpm dev
   ```

---

### Issue 6: "Document content must be at least 50 characters"

**Symptoms:**
- Error when creating document
- Message shows content too short

**Fix:**
- Enter document with at least 50 characters of content
- Example: "The quick brown fox jumps over the lazy dog. This is more content."

---

### Issue 7: "Gemini API Error"

**Symptoms:**
- Error when asking question
- "Gemini API call failed"

**Causes:**
- Invalid API key
- API quota exceeded
- Network blocked

**Fixes:**
```bash
# 1. Check API key in backend/.env
cat backend/.env | grep GEMINI_API_KEY

# 2. Get new key from Google AI Studio:
# https://aistudio.google.com/apikey

# 3. Update .env:
echo 'GEMINI_API_KEY=your-new-key-here' > backend/.env

# 4. Restart backend:
cd backend
pnpm dev
```

---

## 🔧 Advanced Debugging

### Enable Debug Logging

#### Backend
```javascript
// In backend/app.js, add:
app.use((req, res, next) => {
  console.log(`[DEBUG] ${req.method} ${req.path}`, req.body);
  next();
});
```

#### Frontend
```typescript
// In components/DocumentLibrary.tsx, add:
console.log('[DEBUG] Documents loaded:', documents);
console.log('[DEBUG] API URL:', API_URL);
```

### Check All Logs

```bash
# Backend logs (in backend terminal)
# Look for:
# - Incoming requests
# - MongoDB operations
# - Gemini API calls
# - Errors

# Frontend logs (in browser DevTools)
# Press F12, go to Console tab
# Look for:
# - [API Error]
# - [DocumentLibrary]
# - [QAInterface]
# - Network errors
```

### Test API Endpoints Directly

```bash
# Test health
curl http://localhost:5000/health

# Create document
curl -X POST http://localhost:5000/documents \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test",
    "content": "This is a test document with enough content."
  }'

# List documents
curl http://localhost:5000/documents

# Ask question
curl -X POST http://localhost:5000/qa \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is in the documents?",
    "mode": "all"
  }'
```

### Check Network Requests (Browser)

1. Open DevTools (F12)
2. Go to Network tab
3. Make a request (upload document or ask question)
4. Click on the request
5. View:
   - Request headers
   - Request body
   - Response headers
   - Response body
   - Timing

### Profile Performance

```javascript
// In browser console:
console.time('API call');
// ... make API call ...
console.timeEnd('API call');

// Output: API call: 1234ms
```

---

## 📋 Environment Variables Checklist

### Backend (`backend/.env`)
- [ ] `PORT=5000`
- [ ] `MONGO_URI=mongodb+srv://...`
- [ ] `GEMINI_API_KEY=AIzaSy...`
- [ ] `FRONTEND_URL=http://localhost:3000`

### Frontend (`.env.local`)
- [ ] `NEXT_PUBLIC_API_URL=http://localhost:5000`

### Verify
```bash
# Backend
cat backend/.env

# Frontend
cat .env.local
```

---

## 🧹 Clean Up & Reset

### Clear Browser Cache
```
DevTools → Application → Clear Storage → Clear All
```

### Clear Backend Cache
```bash
cd backend
rm -rf node_modules
pnpm install
```

### Clear Frontend Cache
```bash
cd ..
rm -rf node_modules .next
pnpm install
```

### Reset Everything
```bash
# Kill all node processes
killall node

# Clear everything
cd backend && rm -rf node_modules && pnpm install
cd .. && rm -rf node_modules .next && pnpm install

# Start fresh
cd backend && pnpm dev
# In new terminal:
pnpm dev
```

---

## 🔐 Security Checklist

- [ ] API keys not hardcoded in frontend code
- [ ] MONGO_URI not exposed in client-side code
- [ ] CORS only allows localhost (not in production)
- [ ] No credentials logged to console
- [ ] Environment variables use `.env` (not committed)

---

## 📊 Performance Monitoring

### Backend Performance
```javascript
// Time API responses
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${duration}ms`);
  });
  next();
});
```

### Frontend Performance
```typescript
// Time component render
useEffect(() => {
  console.time('DocumentLibrary render');
  return () => console.timeEnd('DocumentLibrary render');
}, []);
```

---

## 🎯 Common Fixes Quick Reference

| Problem | Command |
|---------|---------|
| Backend not starting | `cd backend && pnpm dev` |
| Port 5000 in use | `lsof -i :5000 && kill -9 <PID>` |
| MongoDB not connected | Check `backend/.env` |
| Frontend not connecting | Check `.env.local` |
| Slow response | Restart backend and frontend |
| Cache issues | `rm -rf node_modules && pnpm install` |
| Network timeout | Increase timeout in `lib/api.ts` |
| CORS error | Check `FRONTEND_URL` in backend |

---

## 📞 Support Resources

1. **Check ERROR_HANDLING.md** - Comprehensive error guide
2. **Check ARCHITECTURE.md** - System design details
3. **Check API.md** - Endpoint documentation
4. **Read console logs** - Browser and backend logs
5. **Health endpoint** - `http://localhost:5000/health`

---

## ✨ Next Steps

1. ✅ Verify everything is working (5 min)
2. ✅ Test document upload (2 min)
3. ✅ Test Q&A (2 min)
4. ✅ Try with your own documents (5 min)
5. ✅ Review code (30 min)
6. ✅ Read documentation (30 min)

---

Generated: 2025-02-10
Complete setup and debugging guide
