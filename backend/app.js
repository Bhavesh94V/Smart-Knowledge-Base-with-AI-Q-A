import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import documentRoutes from './routes/documents.js';
import qaRoutes from './routes/qa.js';

// ============================================
// ENVIRONMENT SETUP
// ============================================

dotenv.config();

// 🔥 VERIFY ENV VARIABLES IMMEDIATELY
const requiredEnv = ['MONGO_URI', 'GEMINI_API_KEY'];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// Debug: confirm key actually loaded
console.log('🔑 Gemini Key Loaded:', process.env.GEMINI_API_KEY.slice(0, 10) + '...');

// ============================================
// APP INIT
// ============================================

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

console.log('='.repeat(60));
console.log('🚀 KNOWLEDGE BASE AI SERVER STARTING');
console.log('='.repeat(60));

// ============================================
// MIDDLEWARE
// ============================================

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json());

app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ============================================
// DATABASE
// ============================================

async function connectDatabase() {
  try {
    console.log('[Database] Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI, { maxPoolSize: 10 });
    console.log('✓ MongoDB connected successfully');
  } catch (error) {
    console.error('✗ MongoDB connection failed:', error.message);
    process.exit(1);
  }
}

await connectDatabase();

// ============================================
// ROUTES
// ============================================

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/documents', documentRoutes);
app.use('/qa', qaRoutes);

// ============================================
// ERROR HANDLING
// ============================================

app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
  });
});

app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// ============================================
// SERVER START
// ============================================

const server = app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ CORS enabled for: ${FRONTEND_URL}`);
  console.log('='.repeat(60));
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] Shutting down...');
  server.close(() => mongoose.connection.close(false, () => process.exit(0)));
});

export default app;
