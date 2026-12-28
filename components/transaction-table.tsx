'use client';

import { useState, useMemo } from 'react';
import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  Eye,
  Edit3,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import type { TransactionData } from '@/lib/extraction';
import { cn } from '@/lib/utils';

interface TransactionTableProps {
  transactions: TransactionData[];
  duplicateUTRs: Set<string>;
  onUpdateTransaction: (id: string, updates: Partial<TransactionData>) => void;
  onViewRawText: (transaction: TransactionData) => void;
}

type SortField = 'fileName' | 'amount' | 'date' | 'confidence' | 'validationStatus';
type SortDirection = 'asc' | 'desc';
type FilterStatus = 'all' | 'verified' | 'needs-review' | 'failed';

export function TransactionTable({
  transactions,
  duplicateUTRs,
  onUpdateTransaction,
  onViewRawText,
}: TransactionTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortField, setSortField] = useState<SortField>('fileName');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<TransactionData>>({});

  // Filter and sort transactions
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        txn =>
          txn.fileName.toLowerCase().includes(query) ||
          txn.recipientName.toLowerCase().includes(query) ||
          txn.utr.toLowerCase().includes(query) ||
          txn.transactionId.toLowerCase().includes(query)
      );
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      result = result.filter(txn => {
        if (filterStatus === 'verified') return txn.validationStatus === 'Verified';
        if (filterStatus === 'needs-review') return txn.needsReview;
        if (filterStatus === 'failed') return txn.extractionStatus === 'Extraction Failed';
        return true;
      });
    }

    // Apply sorting
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'fileName':
          comparison = a.fileName.localeCompare(b.fileName);
          break;
        case 'amount':
          comparison = (a.amount || 0) - (b.amount || 0);
          break;
        case 'date':
          comparison = a.date.localeCompare(b.date);
          break;
        case 'confidence':
          comparison = a.confidence - b.confidence;
          break;
        case 'validationStatus':
          comparison = a.validationStatus.localeCompare(b.validationStatus);
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [transactions, searchQuery, filterStatus, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const startEditing = (txn: TransactionData) => {
    setEditingId(txn.id);
    setEditValues({
      recipientName: txn.recipientName,
      amount: txn.amount,
      date: txn.date,
      utr: txn.utr,
      transactionId: txn.transactionId,
    });
  };

  const saveEditing = () => {
    if (editingId) {
      onUpdateTransaction(editingId, {
        ...editValues,
        validationStatus: 'Verified',
        needsReview: false,
      });
      setEditingId(null);
      setEditValues({});
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValues({});
  };

  const getStatusBadge = (txn: TransactionData) => {
    const isDuplicate = txn.utr && duplicateUTRs.has(txn.utr);

    if (isDuplicate) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive">
          <AlertCircle className="w-3 h-3" />
          Duplicate UTR
        </span>
      );
    }

    switch (txn.validationStatus) {
      case 'Verified':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-success/10 text-success">
            <CheckCircle className="w-3 h-3" />
            Verified
          </span>
        );
      case 'Partial Extraction':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-warning/10 text-warning">
            <AlertTriangle className="w-3 h-3" />
            Partial
          </span>
        );
      case 'Manual Review Required':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-warning/10 text-warning">
            <AlertTriangle className="w-3 h-3" />
            Review
          </span>
        );
      case 'Validation Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive">
            <XCircle className="w-3 h-3" />
            Failed
          </span>
        );
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4" />
    ) : (
      <ChevronDown className="w-4 h-4" />
    );
  };

  // Calculate stats for needs review section
  const needsReviewCount = transactions.filter(t => t.needsReview).length;

  return (
    <div className="space-y-4">
      {/* Needs Review Alert */}
      {needsReviewCount > 0 && filterStatus !== 'needs-review' && (
        <div className="bg-warning/10 border border-warning/30 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-warning" />
            <div>
              <p className="font-medium text-warning">
                {needsReviewCount} record{needsReviewCount !== 1 ? 's' : ''} need manual review
              </p>
              <p className="text-sm text-muted-foreground">
                Low confidence extractions or missing data detected
              </p>
            </div>
          </div>
          <button
            onClick={() => setFilterStatus('needs-review')}
            className="px-3 py-1.5 bg-warning text-warning-foreground rounded-md text-sm font-medium hover:bg-warning/90 transition-colors"
          >
            Review Now
          </button>
        </div>
      )}

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, UTR, file name..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-input border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as FilterStatus)}
            className="px-3 py-2 bg-input border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Records</option>
            <option value="verified">Verified</option>
            <option value="needs-review">Needs Review</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  S.No
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('fileName')}
                >
                  <div className="flex items-center gap-1">
                    File Name
                    <SortIcon field="fileName" />
                  </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Recipient
                </th>
                <th
                  className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('amount')}
                >
                  <div className="flex items-center justify-end gap-1">
                    Amount (₹)
                    <SortIcon field="amount" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('date')}
                >
                  <div className="flex items-center gap-1">
                    Date
                    <SortIcon field="date" />
                  </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  UTR / Txn ID
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th
                  className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('confidence')}
                >
                  <div className="flex items-center justify-center gap-1">
                    Confidence
                    <SortIcon field="confidence" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('validationStatus')}
                >
                  <div className="flex items-center justify-center gap-1">
                    Validation
                    <SortIcon field="validationStatus" />
                  </div>
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTransactions.map((txn, index) => (
                <tr
                  key={txn.id}
                  className={cn(
                    'hover:bg-muted/30 transition-colors',
                    txn.needsReview && 'bg-warning/5'
                  )}
                >
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-foreground truncate max-w-[150px]">
                    {txn.fileName}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {editingId === txn.id ? (
                      <input
                        type="text"
                        value={editValues.recipientName || ''}
                        onChange={e =>
                          setEditValues(prev => ({ ...prev, recipientName: e.target.value }))
                        }
                        className="w-full px-2 py-1 border border-border rounded text-sm bg-input"
                      />
                    ) : (
                      <span className={cn(!txn.recipientName && 'text-muted-foreground italic')}>
                        {txn.recipientName || '-'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-mono">
                    {editingId === txn.id ? (
                      <input
                        type="number"
                        value={editValues.amount ?? ''}
                        onChange={e =>
                          setEditValues(prev => ({
                            ...prev,
                            amount: e.target.value ? parseFloat(e.target.value) : null,
                          }))
                        }
                        className="w-24 px-2 py-1 border border-border rounded text-sm bg-input text-right"
                      />
                    ) : (
                      <span className={cn(!txn.amount && 'text-muted-foreground italic')}>
                        {txn.amount !== null ? `₹${txn.amount.toLocaleString('en-IN')}` : '-'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono">
                    {editingId === txn.id ? (
                      <input
                        type="text"
                        value={editValues.date || ''}
                        onChange={e =>
                          setEditValues(prev => ({ ...prev, date: e.target.value }))
                        }
                        placeholder="DD/MM/YYYY"
                        className="w-28 px-2 py-1 border border-border rounded text-sm bg-input"
                      />
                    ) : (
                      <span className={cn(!txn.date && 'text-muted-foreground italic')}>
                        {txn.date || '-'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono truncate max-w-[150px]">
                    {editingId === txn.id ? (
                      <input
                        type="text"
                        value={editValues.utr || editValues.transactionId || ''}
                        onChange={e =>
                          setEditValues(prev => ({ ...prev, utr: e.target.value }))
                        }
                        className="w-full px-2 py-1 border border-border rounded text-sm bg-input"
                      />
                    ) : (
                      <span
                        className={cn(
                          !txn.utr && !txn.transactionId && 'text-muted-foreground italic',
                          txn.utr && duplicateUTRs.has(txn.utr) && 'text-destructive'
                        )}
                        title={txn.utr || txn.transactionId || undefined}
                      >
                        {txn.utr || txn.transactionId || '-'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={cn(
                        'inline-flex px-2 py-1 rounded-full text-xs font-medium',
                        txn.status === 'Successful' && 'bg-success/10 text-success',
                        txn.status === 'Failed' && 'bg-destructive/10 text-destructive',
                        txn.status === 'Unknown' && 'bg-muted text-muted-foreground'
                      )}
                    >
                      {txn.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                        txn.confidence >= 80 && 'bg-success/10 text-success',
                        txn.confidence >= 60 && txn.confidence < 80 && 'bg-warning/10 text-warning',
                        txn.confidence < 60 && 'bg-destructive/10 text-destructive'
                      )}
                    >
                      {txn.confidence}%
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">{getStatusBadge(txn)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      {editingId === txn.id ? (
                        <>
                          <button
                            onClick={saveEditing}
                            className="p-1.5 rounded hover:bg-success/10 text-success transition-colors"
                            title="Save"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={cancelEditing}
                            className="p-1.5 rounded hover:bg-destructive/10 text-destructive transition-colors"
                            title="Cancel"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => onViewRawText(txn)}
                            className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title="View OCR Text"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => startEditing(txn)}
                            className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTransactions.length === 0 && (
          <div className="p-8 text-center">
            <p className="text-muted-foreground">No transactions found matching your filters</p>
          </div>
        )}
      </div>

      {/* Footer Stats */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing {filteredTransactions.length} of {transactions.length} records
        </span>
        {filterStatus !== 'all' && (
          <button
            onClick={() => setFilterStatus('all')}
            className="text-primary hover:underline"
          >
            Clear filter
          </button>
        )}
      </div>
    </div>
  );
}
