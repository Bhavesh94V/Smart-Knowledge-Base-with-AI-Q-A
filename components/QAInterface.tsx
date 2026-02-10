'use client';

import React from "react"

import { useState, useEffect } from 'react';
import { askQuestion, listDocuments, validateBackendConnection } from '@/lib/api';
import {
  Loader,
  Send,
  AlertCircle,
  FileText,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * QAInterface Component
 * 
 * PURPOSE:
 * Allows users to ask questions about documents
 * Displays AI-generated answers with citations
 * 
 * FEATURES:
 * - Ask questions about all documents or specific document
 * - Display grounded answers from Gemini
 * - Show citations (which document/chunk was used)
 * - Loading states and error handling
 * 
 * STATE:
 * - question: Current question text
 * - mode: "all" or "single" document mode
 * - selectedDocId: Selected document ID if mode is "single"
 * - answer: Generated AI answer
 * - citations: Sources used for the answer
 * - loading: True while generating answer
 */

interface Citation {
  documentTitle: string;
  chunkIndex: number;
  snippet: string;
}

interface Document {
  id: string;
  title: string;
}

export default function QAInterface() {
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<'all' | 'single'>('all');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [answer, setAnswer] = useState('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState('');

  /**
   * Fetch available documents on component mount
   * First validates backend connection
   */
  useEffect(() => {
    checkConnectionAndFetchDocs();
  }, []);

  /**
   * Validates backend connection before fetching documents
   */
  async function checkConnectionAndFetchDocs() {
    try {
      const connection = await validateBackendConnection();

      if (!connection.connected) {
        setConnectionError(connection.message);
        setDocumentsLoading(false);
        console.error('[QAInterface] Backend connection failed:', connection.message);
        return;
      }

      setConnectionError('');
      await fetchDocuments();
    } catch (err: any) {
      const message = err.message || 'Failed to validate backend connection';
      setConnectionError(message);
      setDocumentsLoading(false);
      console.error('[QAInterface] Connection validation error:', err);
    }
  }

  /**
   * Fetch available documents
   */
  async function fetchDocuments() {
    try {
      setDocumentsLoading(true);
      setError('');
      const response = await listDocuments();
      const docs = response.documents || [];
      setDocuments(docs);

      // Auto-select first document if available
      if (docs.length > 0) {
        setSelectedDocId(docs[0].id);
      }

      console.log('[QAInterface] Loaded documents:', docs);
    } catch (err: any) {
      let message = 'Failed to load documents';

      if (err.suggestion) {
        message = `${err.message}\n\n💡 Hint: ${err.suggestion}`;
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
      console.error('[QAInterface] Error loading documents:', {
        message,
        suggestion: err.suggestion,
        originalError: err,
      });
    } finally {
      setDocumentsLoading(false);
    }
  }

  /**
   * Handles question submission
   * - Validates question is not empty
   * - Calls askQuestion API
   * - Updates answer and citations
   */
  /**
   * Handles question submission
   * - Validates question is not empty
   * - Calls askQuestion API
   * - Updates answer and citations
   * - Shows helpful error messages on failure
   */
  async function handleAskQuestion(e: React.FormEvent) {
    e.preventDefault();

    // Validate input
    if (!question.trim()) {
      setError('Please enter a question');
      return;
    }

    if (question.trim().length < 5) {
      setError('Question must be at least 5 characters long');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setConnectionError('');
      setAnswer('');
      setCitations([]);

      console.log('[QAInterface] Asking question:', question);
      console.log('[QAInterface] Mode:', mode, 'DocId:', selectedDocId);

      const response = await askQuestion(
        question,
        mode,
        mode === 'single' ? selectedDocId : undefined
      );

      console.log('[QAInterface] Received answer:', response);

      setAnswer(response.answer);
      setCitations(response.citations || []);
    } catch (err: any) {
      // Extract the best error message
      let message = 'Failed to generate answer';

      if (err.suggestion) {
        message = `${err.message}\n\n💡 Hint: ${err.suggestion}`;
      } else if (err.response?.data?.error) {
        message = err.response.data.error;
      } else if (err.response?.data?.details) {
        message = err.response.data.details;
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
      console.error(
        `[QAInterface] Error asking question: ${message} | Status: ${err.status || 'N/A'}`
      );
      if (err.suggestion) {
        console.error(`[QAInterface] Suggestion: ${err.suggestion}`);
      }
    } finally {
      setLoading(false);
    }
  }

  // Show connection error if backend is not reachable
  if (connectionError) {
    return (
      <Card className="border-2 border-red-300 bg-red-50">
        <CardContent className="pt-6">
          <div className="flex gap-2 text-red-800">
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-lg">Cannot Connect to Backend</p>
              <p className="text-sm mt-2">{connectionError}</p>
              <div className="mt-3 p-3 bg-red-100 rounded text-sm">
                <p className="font-semibold mb-1">🔧 How to fix:</p>
                <ol className="list-decimal ml-4 space-y-1">
                  <li>Open terminal in the <code className="bg-red-200 px-1">backend</code> folder</li>
                  <li>Run: <code className="bg-red-200 px-1">pnpm install</code></li>
                  <li>Run: <code className="bg-red-200 px-1">pnpm dev</code></li>
                  <li>Wait for "Server running on http://localhost:5000"</li>
                  <li>Return to this page - it should connect automatically</li>
                </ol>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show loading state while fetching documents
  if (documentsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">
          Loading documents...
        </span>
      </div>
    );
  }

  // Show message if no documents
  if (documents.length === 0) {
    return (
      <Card className="border-yellow-200 bg-yellow-50">
        <CardContent className="pt-6">
          <div className="flex gap-2 text-yellow-800">
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">No documents yet</p>
              <p className="text-sm">
                Please add documents to the knowledge base first to ask questions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <h2 className="text-2xl font-bold text-foreground">🤖 Ask AI</h2>

      {/* Question Form */}
      <Card>
        <CardHeader>
          <CardTitle>Ask a Question</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAskQuestion} className="space-y-4">
            {/* Mode Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Search in:
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={mode === 'all'}
                    onChange={() => {
                      setMode('all');
                      setAnswer('');
                      setCitations([]);
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">All Documents</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={mode === 'single'}
                    onChange={() => {
                      setMode('single');
                      setAnswer('');
                      setCitations([]);
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Specific Document</span>
                </label>
              </div>
            </div>

            {/* Document Selector (visible only in single mode) */}
            {mode === 'single' && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Select Document
                </label>
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Question Input */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Your Question
              </label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask anything about your documents... (e.g., What is your refund policy?)"
                rows={4}
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loading}
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading || !question.trim()}
              className="w-full gap-2"
            >
              {loading ? (
                <>
                  <Loader className="h-4 w-4 animate-spin" />
                  Generating Answer...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Ask Question
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border-2 border-red-300 rounded-md flex gap-2 text-red-800">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5 mt-1" />
          <div className="flex-1">
            <p className="font-bold text-lg">Error Generating Answer</p>
            <p className="text-sm whitespace-pre-wrap mt-2">{error}</p>
            {error.includes('API Key') && (
              <div className="mt-3 p-3 bg-red-100 rounded text-sm">
                <p className="font-semibold mb-1">Fix Required:</p>
                <ol className="list-decimal ml-4 space-y-1 text-xs">
                  <li>Go to backend/.env file</li>
                  <li>Check your GEMINI_API_KEY value</li>
                  <li>Get a valid API key from console.cloud.google.com</li>
                  <li>Restart backend: npm start</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Answer Display */}
      {answer && (
        <div className="space-y-4">
          {/* Answer Card */}
          <Card className="bg-green-50 border-green-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-900">
                <CheckCircle className="h-5 w-5" />
                Answer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none text-green-900">
                <p className="whitespace-pre-wrap leading-relaxed">
                  {answer}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Citations */}
          {citations.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Sources ({citations.length})
              </h4>

              <div className="space-y-2">
                {citations.map((citation, idx) => (
                  <Card key={idx} className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-6">
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-200 text-blue-900 text-xs font-semibold flex-shrink-0">
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-blue-900 break-words">
                              📄 {citation.documentTitle}
                            </p>
                            <p className="text-xs text-blue-700 mt-1">
                              Chunk #{citation.chunkIndex}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm text-blue-900 italic border-l-2 border-blue-300 pl-3 py-2 bg-blue-100 rounded">
                          "{citation.snippet}"
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
