'use client';

import React from "react"

import { useState, useEffect } from 'react';
import {
  listDocuments,
  deleteDocument,
  createDocument,
  validateBackendConnection,
} from '@/lib/api';
import { Plus, Trash2, Loader, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * DocumentLibrary Component
 * 
 * PURPOSE:
 * Displays all uploaded documents and allows users to:
 * - View list of documents
 * - Add new documents (paste text or upload file)
 * - Delete documents
 * - Search documents
 * 
 * STATE MANAGEMENT:
 * - documents: Array of all documents in database
 * - loading: True while fetching from API
 * - error: Error message if API call fails
 */

interface Document {
  id: string;
  title: string;
  createdAt: string;
  chunkCount: number;
}

export default function DocumentLibrary() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [connectionError, setConnectionError] = useState('');

  /**
   * Fetches documents from backend on component mount
   * First validates backend connection, then fetches documents
   */
  useEffect(() => {
    checkConnectionAndFetch();
  }, []);

  /**
   * Validates backend connection and shows helpful error if it fails
   */
  async function checkConnectionAndFetch() {
    try {
      const connection = await validateBackendConnection();
      
      if (!connection.connected) {
        setConnectionError(connection.message);
        setLoading(false);
        console.error('[DocumentLibrary] Backend connection failed:', connection.message);
        return;
      }

      setConnectionError('');
      await fetchDocuments();
    } catch (err: any) {
      const message = err.message || 'Failed to validate backend connection';
      setConnectionError(message);
      setLoading(false);
      console.error('[DocumentLibrary] Connection validation error:', err);
    }
  }

  /**
   * Fetches all documents from the backend
   * Shows helpful error messages if API call fails
   */
  async function fetchDocuments() {
    try {
      setLoading(true);
      setError('');
      setConnectionError('');
      const response = await listDocuments();
      setDocuments(response.documents || []);
      console.log('[DocumentLibrary] Loaded documents:', response.documents);
    } catch (err: any) {
      // Extract the best error message available
      let message = 'Failed to load documents';
      
      if (err.suggestion) {
        // This is our custom error from API client
        message = `${err.message}\n\n💡 Hint: ${err.suggestion}`;
      } else if (err.response?.data?.error) {
        message = err.response.data.error;
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
      console.error('[DocumentLibrary] Error loading documents:', {
        message,
        suggestion: err.suggestion,
        status: err.status,
        originalError: err,
      });
    } finally {
      setLoading(false);
    }
  }

  /**
   * Handles document creation
   * - Validates input
   * - Sends to backend
   * - Refreshes document list
   * - Resets form
   * - Shows helpful error messages on failure
   */
  async function handleCreateDocument(e: React.FormEvent) {
    e.preventDefault();

    // Validate input
    if (!title.trim()) {
      setError('Please enter a document title');
      return;
    }

    if (!content.trim()) {
      setError('Please enter document content');
      return;
    }

    if (content.trim().length < 50) {
      setError('Document content must be at least 50 characters');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setConnectionError('');
      console.log('[DocumentLibrary] Creating document:', title);

      await createDocument(title, content);

      // Reset form
      setTitle('');
      setContent('');
      setShowForm(false);

      // Refresh document list
      await fetchDocuments();
      console.log('[DocumentLibrary] Document created successfully');
    } catch (err: any) {
      // Extract the best error message
      let message = 'Failed to create document';

      if (err.suggestion) {
        message = `${err.message}\n\n💡 Hint: ${err.suggestion}`;
      } else if (err.response?.data?.error) {
        message = err.response.data.error;
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
      console.error('[DocumentLibrary] Error creating document:', {
        message,
        suggestion: err.suggestion,
        status: err.status,
        originalError: err,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  /**
   * Handles document deletion
   * - Confirms with user
   * - Calls delete API
   * - Refreshes document list
   * - Shows helpful error messages on failure
   */
  async function handleDeleteDocument(id: string, docTitle: string) {
    if (
      !confirm(
        `Are you sure you want to delete "${docTitle}"? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      console.log('[DocumentLibrary] Deleting document:', id);
      await deleteDocument(id);

      // Refresh document list
      await fetchDocuments();
      console.log('[DocumentLibrary] Document deleted successfully');
    } catch (err: any) {
      // Extract the best error message
      let message = 'Failed to delete document';

      if (err.suggestion) {
        message = `${err.message}\n\n💡 Hint: ${err.suggestion}`;
      } else if (err.response?.data?.error) {
        message = err.response.data.error;
      } else if (err.message) {
        message = err.message;
      }

      setError(message);
      console.error('[DocumentLibrary] Error deleting document:', {
        message,
        suggestion: err.suggestion,
        status: err.status,
        originalError: err,
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">
          📚 Knowledge Base
        </h2>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Document
        </Button>
      </div>

      {/* Create Document Form */}
      {showForm && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle>Add New Document</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateDocument} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Document Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Refund Policy, FAQ, Terms of Service"
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Document Content
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste your document text here..."
                  rows={8}
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={isSubmitting || !title.trim() || !content.trim()}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader className="h-4 w-4 animate-spin mr-2" />
                      Creating...
                    </>
                  ) : (
                    'Create Document'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Connection Error - Most Critical */}
      {connectionError && (
        <div className="p-4 bg-red-50 border-2 border-red-300 rounded-md flex gap-2 text-red-800">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-lg">Cannot Connect to Backend</p>
            <p className="text-sm mt-2 whitespace-pre-wrap">{connectionError}</p>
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
      )}

      {/* API Error Messages */}
      {error && !connectionError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md flex gap-2 text-red-800">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Error</p>
            <p className="text-sm whitespace-pre-wrap">{error}</p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading documents...</span>
        </div>
      )}

      {/* Empty State */}
      {!loading && documents.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-2">
              📄 No documents yet
            </p>
            <p className="text-sm text-muted-foreground">
              Add your first document to get started with AI-powered Q&A
            </p>
          </CardContent>
        </Card>
      )}

      {/* Documents Grid */}
      {!loading && documents.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => (
            <Card
              key={doc.id}
              className="hover:shadow-md transition-shadow"
            >
              <CardContent className="pt-6">
                <h3 className="font-semibold text-foreground line-clamp-2 mb-2">
                  {doc.title}
                </h3>

                <div className="space-y-2 mb-4 text-sm text-muted-foreground">
                  <div>📦 {doc.chunkCount} chunks</div>
                  <div>📅 {new Date(doc.createdAt).toLocaleDateString()}</div>
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteDocument(doc.id, doc.title)}
                  className="w-full gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
