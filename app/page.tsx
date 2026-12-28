'use client';

import { useState, useCallback } from 'react';
import { createWorker, Worker } from 'tesseract.js';
import { FileUpload } from '@/components/file-upload';
import { ProcessingStatus, ExtractionStats } from '@/components/processing-status';
import { TransactionTable } from '@/components/transaction-table';
import { RawTextModal } from '@/components/raw-text-modal';
import { ExportActions } from '@/components/export-actions';
import {
  extractTransactionData,
  validateTransaction,
  findDuplicateUTRs,
  type TransactionData,
} from '@/lib/extraction';
import {
  Scan,
  FileImage,
  Shield,
  Download,
  Zap,
} from 'lucide-react';

interface ProcessingFile {
  file: File;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

type AppState = 'idle' | 'processing' | 'complete';

export default function TransactionExtractor() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [processingFiles, setProcessingFiles] = useState<ProcessingFile[]>([]);
  const [transactions, setTransactions] = useState<TransactionData[]>([]);
  const [duplicateUTRs, setDuplicateUTRs] = useState<Set<string>>(new Set());
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionData | null>(null);

  const processImages = useCallback(async (files: File[]) => {
    setAppState('processing');
    setProcessingFiles(files.map(file => ({
      file,
      status: 'pending',
      progress: 0,
    })));

    let worker: Worker | null = null;

    try {
      // Initialize Tesseract worker
      worker = await createWorker('eng', undefined, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProcessingFiles(prev =>
              prev.map(f =>
                f.status === 'processing'
                  ? { ...f, progress: Math.round(m.progress * 100) }
                  : f
              )
            );
          }
        },
      });

      const results: TransactionData[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Update status to processing
        setProcessingFiles(prev =>
          prev.map((f, idx) =>
            idx === i ? { ...f, status: 'processing', progress: 0 } : f
          )
        );

        try {
          // Read file as data URL
          const dataUrl = await readFileAsDataURL(file);

          // Perform OCR
          const { data } = await worker.recognize(dataUrl);

          // Extract transaction data
          const transactionId = `txn_${Date.now()}_${i}`;
          const extracted = extractTransactionData(data.text, file.name, transactionId);
          const validated = validateTransaction(extracted);

          results.push(validated);

          // Update status to completed
          setProcessingFiles(prev =>
            prev.map((f, idx) =>
              idx === i ? { ...f, status: 'completed', progress: 100 } : f
            )
          );
        } catch (error) {
          console.error(`Error processing ${file.name}:`, error);

          // Update status to error
          setProcessingFiles(prev =>
            prev.map((f, idx) =>
              idx === i
                ? {
                    ...f,
                    status: 'error',
                    error: error instanceof Error ? error.message : 'Unknown error',
                  }
                : f
            )
          );

          // Add failed transaction record
          results.push({
            id: `txn_${Date.now()}_${i}`,
            fileName: file.name,
            recipientName: '',
            amount: null,
            date: '',
            utr: '',
            transactionId: '',
            status: 'Unknown',
            extractionStatus: 'Extraction Failed',
            validationStatus: 'Validation Failed',
            confidence: 0,
            rawText: '',
            issues: ['OCR processing failed'],
            needsReview: true,
          });
        }
      }

      // Update state with results
      setTransactions(results);
      setDuplicateUTRs(findDuplicateUTRs(results));
      setAppState('complete');
    } catch (error) {
      console.error('Worker initialization error:', error);
      setAppState('idle');
    } finally {
      if (worker) {
        await worker.terminate();
      }
    }
  }, []);

  const handleUpdateTransaction = useCallback(
    (id: string, updates: Partial<TransactionData>) => {
      setTransactions(prev => {
        const updated = prev.map(txn =>
          txn.id === id ? { ...txn, ...updates } : txn
        );
        setDuplicateUTRs(findDuplicateUTRs(updated));
        return updated;
      });
    },
    []
  );

  const handleReset = useCallback(() => {
    setAppState('idle');
    setProcessingFiles([]);
    setTransactions([]);
    setDuplicateUTRs(new Set());
    setSelectedTransaction(null);
  }, []);

  // Calculate stats
  const stats = {
    total: transactions.length,
    extracted: transactions.filter(t => t.extractionStatus === 'Extracted').length,
    partial: transactions.filter(t => t.extractionStatus === 'Partial Extraction').length,
    failed: transactions.filter(t => t.extractionStatus === 'Extraction Failed').length,
    verified: transactions.filter(t => t.validationStatus === 'Verified').length,
    needsReview: transactions.filter(t => t.needsReview).length,
  };

  const completedFiles = processingFiles.filter(f => f.status === 'completed' || f.status === 'error').length;

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <Scan className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-bold text-lg text-foreground">TransactExtract</h1>
                <p className="text-xs text-muted-foreground">Payment Screenshot OCR</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Idle State - Upload Section */}
        {appState === 'idle' && (
          <div className="space-y-12">
            {/* Hero Section */}
            <section className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                <Zap className="w-4 h-4" />
                AI-Powered OCR Extraction
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground text-balance">
                Extract Transaction Data from Payment Screenshots
              </h2>
              <p className="mt-4 text-lg text-muted-foreground text-balance">
                Upload screenshots from PhonePe, GPay, Paytm, bank statements, and more. 
                Our intelligent OCR automatically extracts and validates transaction details.
              </p>
            </section>

            {/* Upload Section */}
            <section className="max-w-3xl mx-auto">
              <FileUpload onFilesSelected={processImages} isProcessing={false} />
            </section>

            {/* Features */}
            <section className="grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <div className="bg-card border border-border rounded-lg p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <FileImage className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Bulk Upload</h3>
                <p className="text-sm text-muted-foreground">
                  Process multiple screenshots at once with drag & drop support
                </p>
              </div>

              <div className="bg-card border border-border rounded-lg p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Auto Validation</h3>
                <p className="text-sm text-muted-foreground">
                  Automatic validation of UTR, amounts, and date formats
                </p>
              </div>

              <div className="bg-card border border-border rounded-lg p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Download className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Excel Export</h3>
                <p className="text-sm text-muted-foreground">
                  Export to Excel or CSV with summary statistics
                </p>
              </div>
            </section>

            {/* Supported Platforms */}
            <section className="text-center">
              <p className="text-sm text-muted-foreground mb-4">Supports screenshots from</p>
              <div className="flex flex-wrap justify-center gap-3">
                {['PhonePe', 'Google Pay', 'Paytm', 'WhatsApp Pay', 'BHIM UPI', 'Bank Apps', 'Scanned Receipts'].map(platform => (
                  <span key={platform} className="px-3 py-1.5 bg-muted rounded-md text-sm text-muted-foreground">
                    {platform}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Processing State */}
        {appState === 'processing' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground">Processing Images</h2>
              <p className="text-muted-foreground mt-1">
                Extracting transaction data using OCR...
              </p>
            </div>

            <ProcessingStatus
              files={processingFiles}
              totalFiles={processingFiles.length}
              completedFiles={completedFiles}
            />
          </div>
        )}

        {/* Complete State - Results */}
        {appState === 'complete' && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Extraction Results</h2>
                <p className="text-muted-foreground mt-1">
                  Review extracted data and export to Excel
                </p>
              </div>
            </div>

            {/* Stats */}
            <ExtractionStats {...stats} />

            {/* Export Actions */}
            <ExportActions transactions={transactions} onReset={handleReset} />

            {/* Results Table */}
            <TransactionTable
              transactions={transactions}
              duplicateUTRs={duplicateUTRs}
              onUpdateTransaction={handleUpdateTransaction}
              onViewRawText={setSelectedTransaction}
            />
          </div>
        )}
      </div>

      {/* Raw Text Modal */}
      <RawTextModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </main>
  );
}

// Helper function to read file as data URL
function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
