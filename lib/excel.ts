import * as XLSX from 'xlsx';
import type { TransactionData } from './extraction';

export function generateExcelReport(transactions: TransactionData[]): Blob {
  // Prepare data for Excel
  const excelData = transactions.map((txn, index) => ({
    'S.No': index + 1,
    'File Name': txn.fileName,
    'Recipient Name': txn.recipientName || '-',
    'Amount (₹)': txn.amount !== null ? txn.amount : '-',
    'Date': txn.date || '-',
    'UTR / Transaction ID': txn.utr || txn.transactionId || '-',
    'Payment Status': txn.status,
    'Extraction Status': txn.extractionStatus,
    'Validation Status': txn.validationStatus,
    'Confidence (%)': txn.confidence,
    'Issues': txn.issues.join('; ') || 'None',
  }));
  
  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(excelData);
  
  // Set column widths
  const colWidths = [
    { wch: 6 },   // S.No
    { wch: 20 },  // File Name
    { wch: 25 },  // Recipient Name
    { wch: 15 },  // Amount
    { wch: 12 },  // Date
    { wch: 25 },  // UTR
    { wch: 15 },  // Payment Status
    { wch: 18 },  // Extraction Status
    { wch: 20 },  // Validation Status
    { wch: 15 },  // Confidence
    { wch: 40 },  // Issues
  ];
  ws['!cols'] = colWidths;
  
  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
  
  // Create summary sheet
  const summary = createSummarySheet(transactions);
  XLSX.utils.book_append_sheet(wb, summary, 'Summary');
  
  // Generate Excel file
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function createSummarySheet(transactions: TransactionData[]): XLSX.WorkSheet {
  const totalTransactions = transactions.length;
  const successfulExtractions = transactions.filter(t => t.extractionStatus === 'Extracted').length;
  const partialExtractions = transactions.filter(t => t.extractionStatus === 'Partial Extraction').length;
  const failedExtractions = transactions.filter(t => t.extractionStatus === 'Extraction Failed').length;
  
  const verifiedCount = transactions.filter(t => t.validationStatus === 'Verified').length;
  const manualReviewCount = transactions.filter(t => t.validationStatus === 'Manual Review Required').length;
  
  const successfulPayments = transactions.filter(t => t.status === 'Successful').length;
  const failedPayments = transactions.filter(t => t.status === 'Failed').length;
  
  const totalAmount = transactions
    .filter(t => t.amount !== null && t.status === 'Successful')
    .reduce((sum, t) => sum + (t.amount || 0), 0);
  
  const avgConfidence = transactions.length > 0 
    ? Math.round(transactions.reduce((sum, t) => sum + t.confidence, 0) / transactions.length)
    : 0;
  
  const summaryData = [
    { Metric: 'Total Images Processed', Value: totalTransactions },
    { Metric: 'Successful Extractions', Value: successfulExtractions },
    { Metric: 'Partial Extractions', Value: partialExtractions },
    { Metric: 'Failed Extractions', Value: failedExtractions },
    { Metric: '', Value: '' },
    { Metric: 'Verified Transactions', Value: verifiedCount },
    { Metric: 'Manual Review Required', Value: manualReviewCount },
    { Metric: '', Value: '' },
    { Metric: 'Successful Payments', Value: successfulPayments },
    { Metric: 'Failed Payments', Value: failedPayments },
    { Metric: '', Value: '' },
    { Metric: 'Total Amount (₹)', Value: totalAmount.toLocaleString('en-IN') },
    { Metric: 'Average Confidence', Value: `${avgConfidence}%` },
  ];
  
  const ws = XLSX.utils.json_to_sheet(summaryData);
  ws['!cols'] = [{ wch: 25 }, { wch: 20 }];
  
  return ws;
}

export function generateCSVReport(transactions: TransactionData[]): string {
  const headers = [
    'S.No',
    'File Name',
    'Recipient Name',
    'Amount (₹)',
    'Date',
    'UTR / Transaction ID',
    'Payment Status',
    'Extraction Status',
    'Validation Status',
    'Confidence (%)',
    'Issues'
  ];
  
  const rows = transactions.map((txn, index) => [
    index + 1,
    txn.fileName,
    txn.recipientName || '-',
    txn.amount !== null ? txn.amount : '-',
    txn.date || '-',
    txn.utr || txn.transactionId || '-',
    txn.status,
    txn.extractionStatus,
    txn.validationStatus,
    txn.confidence,
    txn.issues.join('; ') || 'None'
  ]);
  
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
  
  return csvContent;
}

export function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, filename);
}
