'use client';

import { Download, FileSpreadsheet, FileText, RotateCcw } from 'lucide-react';
import type { TransactionData } from '@/lib/extraction';
import { generateExcelReport, generateCSVReport, downloadFile, downloadCSV } from '@/lib/excel';
import { cn } from '@/lib/utils';

interface ExportActionsProps {
  transactions: TransactionData[];
  onReset: () => void;
}

export function ExportActions({ transactions, onReset }: ExportActionsProps) {
  const handleExportExcel = () => {
    const blob = generateExcelReport(transactions);
    const timestamp = new Date().toISOString().split('T')[0];
    downloadFile(blob, `transactions_${timestamp}.xlsx`);
  };

  const handleExportCSV = () => {
    const csv = generateCSVReport(transactions);
    const timestamp = new Date().toISOString().split('T')[0];
    downloadCSV(csv, `transactions_${timestamp}.csv`);
  };

  // Calculate summary
  const totalAmount = transactions
    .filter(t => t.amount !== null && t.status === 'Successful')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const successfulCount = transactions.filter(t => t.status === 'Successful').length;
  const verifiedCount = transactions.filter(t => t.validationStatus === 'Verified').length;

  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Summary */}
        <div className="space-y-1">
          <h3 className="font-semibold text-foreground">Export Report</h3>
          <p className="text-sm text-muted-foreground">
            {transactions.length} transactions • {verifiedCount} verified • 
            Total: ₹{totalAmount.toLocaleString('en-IN')} ({successfulCount} successful)
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportExcel}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
              'bg-primary text-primary-foreground hover:bg-primary/90'
            )}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>

          <button
            onClick={handleExportCSV}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
              'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border'
            )}
          >
            <FileText className="w-4 h-4" />
            Export CSV
          </button>

          <button
            onClick={onReset}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
              'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
            )}
          >
            <RotateCcw className="w-4 h-4" />
            New Batch
          </button>
        </div>
      </div>
    </div>
  );
}
