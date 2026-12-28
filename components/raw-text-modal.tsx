'use client';

import { X, Copy, Check } from 'lucide-react';
import type { TransactionData } from '@/lib/extraction';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface RawTextModalProps {
  transaction: TransactionData | null;
  onClose: () => void;
}

export function RawTextModal({ transaction, onClose }: RawTextModalProps) {
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transaction.rawText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-card border border-border rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <h3 className="font-semibold text-foreground">OCR Extracted Text</h3>
            <p className="text-sm text-muted-foreground">{transaction.fileName}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                copied
                  ? 'bg-success/10 text-success'
                  : 'bg-muted hover:bg-muted/80 text-foreground'
              )}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Extraction Summary */}
          <div className="mb-4 p-3 bg-muted/50 rounded-lg">
            <h4 className="text-sm font-medium text-foreground mb-2">Extracted Values</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Recipient:</span>{' '}
                <span className="font-medium">{transaction.recipientName || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Amount:</span>{' '}
                <span className="font-medium">
                  {transaction.amount !== null ? `₹${transaction.amount.toLocaleString('en-IN')}` : '-'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Date:</span>{' '}
                <span className="font-medium">{transaction.date || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">UTR:</span>{' '}
                <span className="font-medium font-mono">{transaction.utr || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Transaction ID:</span>{' '}
                <span className="font-medium font-mono">{transaction.transactionId || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Status:</span>{' '}
                <span className={cn(
                  'font-medium',
                  transaction.status === 'Successful' && 'text-success',
                  transaction.status === 'Failed' && 'text-destructive'
                )}>
                  {transaction.status}
                </span>
              </div>
            </div>

            {transaction.issues.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border">
                <span className="text-sm text-muted-foreground">Issues:</span>
                <ul className="mt-1 list-disc list-inside text-sm text-warning">
                  {transaction.issues.map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Raw Text */}
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Raw OCR Output</h4>
            <pre className="bg-muted p-4 rounded-lg text-sm font-mono whitespace-pre-wrap break-words text-foreground overflow-x-auto">
              {transaction.rawText || 'No text extracted'}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-border flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Confidence: <span className={cn(
              'font-medium',
              transaction.confidence >= 80 && 'text-success',
              transaction.confidence >= 60 && transaction.confidence < 80 && 'text-warning',
              transaction.confidence < 60 && 'text-destructive'
            )}>{transaction.confidence}%</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
