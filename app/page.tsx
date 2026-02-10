'use client';

import { useState } from 'react';
import DocumentLibrary from '@/components/DocumentLibrary';
import QAInterface from '@/components/QAInterface';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/**
 * MAIN APP PAGE
 * 
 * PURPOSE:
 * Root page of the Knowledge Base AI application
 * 
 * LAYOUT:
 * - Header with title and description
 * - Two main tabs:
 *   1. Document Library: Manage documents
 *   2. Ask AI: Query the knowledge base
 * 
 * FLOW:
 * 1. Users add documents to the knowledge base
 * 2. System chunks the documents (400-800 chars each)
 * 3. Users ask questions
 * 4. System retrieves relevant chunks using keyword matching
 * 5. Gemini AI generates grounded answers
 * 6. Citations show which documents were used
 */

export default function Page() {
  const [activeTab, setActiveTab] = useState('library');

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            📚 Smart Knowledge Base with AI Q&A
          </h1>
          <p className="text-gray-600 mt-2">
            Upload documents and ask questions powered by Google Gemini
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          {/* Tab Navigation */}
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="library">📚 Documents</TabsTrigger>
            <TabsTrigger value="qa">🤖 Ask AI</TabsTrigger>
          </TabsList>

          {/* Tab 1: Document Library */}
          <TabsContent value="library" className="space-y-4">
            <DocumentLibrary />
          </TabsContent>

          {/* Tab 2: Q&A Interface */}
          <TabsContent value="qa" className="space-y-4">
            <QAInterface />
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 border-t border-gray-200 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-sm text-gray-600">
          <p>
            Built with Next.js, Node.js, MongoDB, and Google Gemini API
          </p>
          <p className="mt-2 text-xs text-gray-500">
            All answers are grounded in your documents • No hallucinations
          </p>
        </div>
      </div>
    </main>
  );
}
