// Transaction extraction patterns for Indian payment platforms
export interface TransactionData {
  id: string;
  fileName: string;
  recipientName: string;
  amount: number | null;
  date: string;
  utr: string;
  transactionId: string;
  status: 'Successful' | 'Failed' | 'Unknown';
  extractionStatus: 'Extracted' | 'Partial Extraction' | 'Extraction Failed';
  validationStatus: 'Verified' | 'Partial Extraction' | 'Validation Failed' | 'Manual Review Required';
  confidence: number;
  rawText: string;
  issues: string[];
  needsReview: boolean;
}

export interface ExtractionResult {
  data: TransactionData;
  rawText: string;
}

// Regex patterns for extraction
const patterns = {
  // Amount patterns - handle ₹, Rs, INR formats
  amount: [
    /₹\s*([\d,]+(?:\.\d{2})?)/gi,
    /Rs\.?\s*([\d,]+(?:\.\d{2})?)/gi,
    /INR\s*([\d,]+(?:\.\d{2})?)/gi,
    /Amount[:\s]*₹?\s*([\d,]+(?:\.\d{2})?)/gi,
    /Paid[:\s]*₹?\s*([\d,]+(?:\.\d{2})?)/gi,
    /Debited[:\s]*₹?\s*([\d,]+(?:\.\d{2})?)/gi,
    /Credited[:\s]*₹?\s*([\d,]+(?:\.\d{2})?)/gi,
    /Total[:\s]*₹?\s*([\d,]+(?:\.\d{2})?)/gi,
  ],
  
  // UTR patterns (10-15 digits, usually numeric)
  utr: [
    /UTR[:\s#]*([A-Z0-9]{10,22})/gi,
    /UPI\s*Ref[:\s#]*([A-Z0-9]{10,22})/gi,
    /Reference\s*(?:No|Number|ID)?[:\s#]*([0-9]{10,15})/gi,
    /Ref\s*(?:No|Number|ID)?[:\s#]*([0-9]{10,15})/gi,
    /Bank\s*Ref[:\s#]*([0-9]{10,15})/gi,
    /RRN[:\s#]*([0-9]{12})/gi,
  ],
  
  // Transaction ID patterns (often starts with T)
  transactionId: [
    /Transaction\s*ID[:\s#]*([A-Z0-9]{15,30})/gi,
    /Txn\s*ID[:\s#]*([A-Z0-9]{15,30})/gi,
    /Order\s*ID[:\s#]*([A-Z0-9]{10,30})/gi,
    /Payment\s*ID[:\s#]*([A-Z0-9]{10,30})/gi,
    /(T[0-9]{20,30})/g,
    /ID[:\s#]*([A-Z0-9]{15,30})/gi,
  ],
  
  // Date patterns - enhanced for various formats
  date: [
    /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/g,
    /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi,
    /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{2,4})/gi,
    /(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/g,
    // Time patterns with date (e.g., "11:30 am on 23 Jan 2026")
    /(?:\d{1,2}:\d{2}\s*(?:am|pm)?\s*(?:on)?\s*)(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi,
    // "on DD MMM YYYY" pattern
    /on\s+(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi,
  ],
  
  // Recipient/Paid to patterns - enhanced for Indian payment apps
  recipient: [
    // PhonePe specific - name appears after "Paid to" header
    /Paid\s+to\s*\n?\s*([A-Z][A-Z\s]+[A-Z])\s*(?:\n|X{4,}|@|\d)/gi,
    // Generic patterns
    /Paid\s+to[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /To[:\s]+([A-Z][A-Z\s]+[A-Z])(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /Beneficiary[:\s]*(?:Name)?[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /Receiver[:\s]*(?:Name)?[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /Sent\s+to[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /Credited\s+to[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /Transfer\s+to[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    /Money\s+sent\s+to[:\s]*([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    // GPay specific
    /(?:Sent|Paid)\s+(?:₹[\d,]+\s+)?to\s+([A-Za-z][A-Za-z\s]+?)(?:\n|$|UPI|₹|\d|X{4,}|@)/gi,
    // Bank statement patterns
    /(?:IMPS|NEFT|UPI)[\/\-]?[A-Z0-9]*\/([A-Za-z][A-Za-z\s]+?)(?:\/|\n|$)/gi,
  ],
  
  // Status patterns
  status: {
    successful: [
      /Payment\s+Successful/gi,
      /Transaction\s+Successful/gi,
      /Successfully\s+(?:Paid|Transferred|Sent)/gi,
      /Completed/gi,
      /Success/gi,
      /Paid/gi,
    ],
    failed: [
      /Payment\s+Failed/gi,
      /Transaction\s+Failed/gi,
      /Failed/gi,
      /Declined/gi,
      /Rejected/gi,
      /Unsuccessful/gi,
    ],
  },
};

// Month name mapping
const monthMap: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

// Parse and normalize amount - improved for Indian payment apps
function extractAmount(text: string): { value: number | null; confidence: number } {
  const allAmounts: { value: number; confidence: number; context: string }[] = [];
  
  // Debug: log the raw text to see what OCR extracted
  console.log('[v0] extractAmount - Raw text sample:', text.substring(0, 1000));
  
  // Years to exclude (dates like 2026, 2025, etc. are NOT amounts)
  const yearPattern = /20\d{2}/g;
  const years = new Set([...text.matchAll(yearPattern)].map(m => parseInt(m[0])));
  
  // Function to check if a number looks like part of a date
  const isDateRelated = (num: number): boolean => {
    // Exclude years
    if (years.has(num)) return true;
    // Exclude small numbers that are likely dates (1-31) or months extracted from dates
    if (num >= 1 && num <= 31) return true;
    // Exclude numbers like 26 from "2026"
    if (num >= 20 && num <= 30) return true;
    return false;
  };
  
  // Strategy 1: Look for amounts with actual ₹ symbol (best case)
  const rupeeMatches = [...text.matchAll(/₹\s*([\d,]+(?:\.\d{2})?)/g)];
  for (const match of rupeeMatches) {
    const numStr = match[1].replace(/,/g, '');
    const amount = parseFloat(numStr);
    if (!isNaN(amount) && amount >= 50 && amount <= 10000000 && !isDateRelated(amount)) {
      allAmounts.push({ value: amount, confidence: 0.98, context: 'rupee_symbol' });
    }
  }
  
  // Strategy 2: Look for amounts near context keywords (most reliable for OCR)
  const contextPatterns = [
    // "₹200" or "2200" near name (PhonePe shows amount next to name)
    { pattern: /[A-Z][A-Za-z\s]+\s+[₹2F]?(\d{3,6})/g, confidence: 0.9 },
    // After "Debited from" section
    { pattern: /Debited\s+from[\s\S]*?[₹F]?(\d{3,6})/gi, confidence: 0.92 },
    // Standalone amounts like "200", "2,000", "2000" that appear multiple times
    { pattern: /\b(\d{1,2},\d{3})\b/g, confidence: 0.85 }, // "2,000" format
  ];
  
  for (const { pattern, confidence } of contextPatterns) {
    const matches = [...text.matchAll(pattern)];
    for (const match of matches) {
      const numStr = match[1].replace(/,/g, '');
      const amount = parseFloat(numStr);
      if (!isNaN(amount) && amount >= 50 && amount <= 10000000 && !isDateRelated(amount)) {
        allAmounts.push({ value: amount, confidence, context: 'keyword' });
      }
    }
  }
  
  // Strategy 3: Find standalone 3-4 digit amounts (common transaction range ₹100-₹9999)
  // These are most likely transaction amounts if they appear multiple times
  const standaloneMatches = [...text.matchAll(/\b(\d{3,4})\b/g)];
  for (const match of standaloneMatches) {
    const amount = parseInt(match[1]);
    if (amount >= 100 && amount <= 9999 && !isDateRelated(amount)) {
      allAmounts.push({ value: amount, confidence: 0.7, context: 'standalone' });
    }
  }
  
  // Strategy 4: Find larger amounts with comma formatting (₹10,000+)
  const commaMatches = [...text.matchAll(/(\d{1,3}(?:,\d{3})+)/g)];
  for (const match of commaMatches) {
    const amount = parseInt(match[1].replace(/,/g, ''));
    if (amount >= 1000 && amount <= 10000000) {
      allAmounts.push({ value: amount, confidence: 0.85, context: 'comma_format' });
    }
  }
  
  console.log('[v0] All amounts found:', allAmounts);
  
  // If we have amounts, use frequency-based selection
  if (allAmounts.length > 0) {
    // Group amounts by value and count occurrences
    const amountCounts = new Map<number, { count: number; maxConfidence: number }>();
    for (const a of allAmounts) {
      const existing = amountCounts.get(a.value);
      if (existing) {
        existing.count++;
        existing.maxConfidence = Math.max(existing.maxConfidence, a.confidence);
      } else {
        amountCounts.set(a.value, { count: 1, maxConfidence: a.confidence });
      }
    }
    
    console.log('[v0] Amount counts:', [...amountCounts.entries()]);
    
    // Find the amount that appears most frequently (transaction amount usually appears 2+ times)
    let bestAmount: number | null = null;
    let bestScore = 0;
    
    for (const [amount, { count, maxConfidence }] of amountCounts) {
      // Score = count * confidence
      // Amounts appearing multiple times get higher scores
      const score = count * maxConfidence;
      
      if (score > bestScore) {
        bestScore = score;
        bestAmount = amount;
      }
    }
    
    if (bestAmount !== null) {
      const data = amountCounts.get(bestAmount)!;
      console.log('[v0] Selected amount:', bestAmount, 'count:', data.count, 'confidence:', data.maxConfidence);
      return { value: bestAmount, confidence: data.maxConfidence };
    }
  }
  
  return { value: null, confidence: 0 };
}

// Parse and normalize date to DD/MM/YYYY
function extractDate(text: string): { value: string; confidence: number } {
  for (const pattern of patterns.date) {
    const match = text.match(pattern);
    if (match) {
      const dateStr = match[1] || match[0];
      const normalized = normalizeDate(dateStr);
      if (normalized) {
        return { value: normalized, confidence: 0.85 };
      }
    }
  }
  
  // Try to find date with month names
  const monthNameMatch = text.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{2,4})/i);
  if (monthNameMatch) {
    const day = monthNameMatch[1].padStart(2, '0');
    const month = monthMap[monthNameMatch[2].toLowerCase()] || '01';
    let year = monthNameMatch[3];
    if (year.length === 2) {
      year = '20' + year;
    }
    return { value: `${day}/${month}/${year}`, confidence: 0.85 };
  }
  
  return { value: '', confidence: 0 };
}

function normalizeDate(dateStr: string): string | null {
  // Handle different date formats
  const separators = /[\/\-\.]/;
  const parts = dateStr.split(separators);
  
  if (parts.length !== 3) return null;
  
  let day: string, month: string, year: string;
  
  // Check if first part is year (YYYY-MM-DD format)
  if (parts[0].length === 4) {
    year = parts[0];
    month = parts[1].padStart(2, '0');
    day = parts[2].padStart(2, '0');
  } else {
    // DD/MM/YYYY or DD/MM/YY format
    day = parts[0].padStart(2, '0');
    month = parts[1].padStart(2, '0');
    year = parts[2];
    if (year.length === 2) {
      year = '20' + year;
    }
  }
  
  // Validate
  const dayNum = parseInt(day);
  const monthNum = parseInt(month);
  const yearNum = parseInt(year);
  
  if (dayNum < 1 || dayNum > 31) return null;
  if (monthNum < 1 || monthNum > 12) return null;
  if (yearNum < 2000 || yearNum > 2100) return null;
  
  return `${day}/${month}/${year}`;
}

// Extract UTR
function extractUTR(text: string): { value: string; confidence: number } {
  for (const pattern of patterns.utr) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const utr = match[1].trim();
      // Validate UTR format (usually 10-15 digits)
      if (/^[0-9]{10,15}$/.test(utr) || /^[A-Z0-9]{10,22}$/.test(utr)) {
        return { value: utr, confidence: 0.95 };
      }
    }
  }
  
  // Fallback: Look for 12-digit numbers that could be UTR
  const fallbackMatch = text.match(/\b(\d{12})\b/);
  if (fallbackMatch) {
    return { value: fallbackMatch[1], confidence: 0.5 };
  }
  
  return { value: '', confidence: 0 };
}

// Extract Transaction ID
function extractTransactionId(text: string): { value: string; confidence: number } {
  for (const pattern of patterns.transactionId) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const txnId = match[1].trim();
      if (txnId.length >= 10) {
        return { value: txnId, confidence: 0.9 };
      }
    }
  }
  
  return { value: '', confidence: 0 };
}

// Extract recipient name - enhanced for Indian payment apps
function extractRecipient(text: string): { value: string; confidence: number } {
  console.log('[v0] extractRecipient - Raw text sample:', text.substring(0, 800));
  
  // Common non-name words to filter out
  const nonNameWords = new Set([
    'upi', 'transaction', 'successful', 'failed', 'payment', 'transfer',
    'details', 'message', 'amount', 'paid', 'sent', 'received', 'bank',
    'debited', 'credited', 'from', 'ref', 'reference', 'id', 'number',
    'date', 'time', 'status', 'powered', 'yes', 'kotak', 'hdfc', 'icici',
    'sbi', 'axis', 'union', 'pnb', 'bob', 'canara', 'idfc', 'rbl',
    'paytm', 'phonepe', 'gpay', 'google', 'bharatpe', 'cred', 'mobikwik',
    'total', 'balance', 'account', 'view', 'share', 'download', 'done',
    'home', 'back', 'close', 'cancel', 'retry', 'okay', 'yes', 'no',
    'rental', 'deposit', 'return', 'refund', 'recharge', 'bill', 'emi',
    'loan', 'salary', 'invoice', 'order', 'shopping', 'purchase',
    'ev', 'cil', 'vehicle', 'car', 'bike', 'banking', 'name', 'to'
  ]);

  // Check if text is a message/description (not a name)
  const isMessageText = (str: string): boolean => {
    const lower = str.toLowerCase();
    if (/rental|deposit|return|refund|recharge|bill|emi|loan|salary|invoice|order|shopping|purchase/i.test(lower)) {
      return true;
    }
    return false;
  };

  // Validate name
  const isValidName = (name: string): boolean => {
    const cleaned = name.trim().replace(/\s+/g, ' ');
    if (isMessageText(cleaned)) return false;
    if (/^[\d\s@.+]+$/.test(cleaned)) return false;
    if (cleaned.includes('@')) return false;
    if (cleaned.length < 4 || cleaned.length > 40) return false;
    
    const words = cleaned.split(' ');
    if (words.length > 5) return false;
    
    // At least one word should have 2+ letters
    if (!words.some(w => /[A-Za-z]{2,}/.test(w))) return false;
    
    return true;
  };

  // Format name properly
  const formatName = (name: string): string => {
    return name
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^A-Za-z\s]/g, '')
      .trim()
      .split(' ')
      .filter(word => word.length > 0)
      .map(word => {
        // Keep single letters uppercase (like "Mr K Vamsi")
        if (word.length === 1) return word.toUpperCase();
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(' ');
  };

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  // Strategy 1: Look for "Paid to" followed by name on next line
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (/^paid\s*to\s*$/i.test(lines[i]) || lines[i].toLowerCase() === 'paid to') {
      // Next line should be the name
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        // Skip if it contains phone number or UPI ID
        if (/^\+?\d{10,}/.test(nextLine) || nextLine.includes('@')) continue;
        
        const name = formatName(nextLine);
        console.log('[v0] Found name after "Paid to":', name);
        if (isValidName(name)) {
          return { value: name, confidence: 0.95 };
        }
      }
    }
  }
  
  // Strategy 2: Look for name patterns - ALL CAPS names (like "SAFIKUL ALAM", "REDDYPALLY SRINATH")
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prevLine = i > 0 ? lines[i - 1].toLowerCase() : '';
    
    // Skip if previous line is "Message" or "Banking Name"
    if (/^message$/i.test(prevLine) || /banking\s*name/i.test(prevLine)) continue;
    
    // ALL CAPS name (2+ words)
    if (/^[A-Z][A-Z]+(?:\s+[A-Z][A-Z]+)+$/.test(line) && line.length >= 6) {
      const name = formatName(line);
      console.log('[v0] Found ALL CAPS name:', name);
      if (isValidName(name)) {
        return { value: name, confidence: 0.9 };
      }
    }
  }
  
  // Strategy 3: Look for Title Case names (like "Mr K Vamsi Krishna", "Naspuri Vinay")
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prevLine = i > 0 ? lines[i - 1].toLowerCase() : '';
    
    // Skip message lines
    if (/^message$/i.test(prevLine)) continue;
    
    // Title Case name: starts with capital, has multiple words
    // Pattern: "Mr K Vamsi Krishna" or "Naspuri Vinay" or "Kukunuru Bharath"
    if (/^[A-Z][a-z]*(?:\s+[A-Z][a-z]*)+$/.test(line) && line.length >= 6) {
      // Check it's not a UPI ID or phone number nearby
      const nextLine = i + 1 < lines.length ? lines[i + 1] : '';
      if (nextLine.includes('@') || /^\+?\d{10,}/.test(nextLine)) {
        // This is likely a name above UPI ID/phone - high confidence
        const name = formatName(line);
        console.log('[v0] Found Title Case name (above UPI/phone):', name);
        if (isValidName(name)) {
          return { value: name, confidence: 0.92 };
        }
      }
    }
  }
  
  // Strategy 4: Look for "Banking Name" label
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const bankingNameMatch = line.match(/Banking\s*Name\s*[:\s]*(.+)/i);
    if (bankingNameMatch && bankingNameMatch[1]) {
      const name = formatName(bankingNameMatch[1]);
      console.log('[v0] Found Banking Name:', name);
      if (isValidName(name)) {
        return { value: name, confidence: 0.9 };
      }
    }
  }
  
  // Strategy 5: Look for any Title Case multi-word line that looks like a name
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prevLine = i > 0 ? lines[i - 1].toLowerCase() : '';
    
    // Skip if after "Message" or if line contains numbers
    if (/^message$/i.test(prevLine)) continue;
    if (/\d/.test(line)) continue;
    
    // Check for multi-word names
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4) {
      // Check if all words start with capital letter
      const isNameLike = words.every(w => /^[A-Z]/.test(w));
      if (isNameLike && line.length >= 6 && line.length <= 35) {
        const name = formatName(line);
        console.log('[v0] Found potential name:', name);
        if (isValidName(name)) {
          return { value: name, confidence: 0.6 };
        }
      }
    }
  }

  console.log('[v0] No recipient name found');
  return { value: '', confidence: 0 };
}

// Extract payment status
function extractStatus(text: string): { value: 'Successful' | 'Failed' | 'Unknown'; confidence: number } {
  // Check for failed first (more specific)
  for (const pattern of patterns.status.failed) {
    if (pattern.test(text)) {
      return { value: 'Failed', confidence: 0.95 };
    }
  }
  
  // Check for successful
  for (const pattern of patterns.status.successful) {
    if (pattern.test(text)) {
      return { value: 'Successful', confidence: 0.9 };
    }
  }
  
  return { value: 'Unknown', confidence: 0.3 };
}

// Main extraction function
export function extractTransactionData(
  text: string, 
  fileName: string, 
  id: string
): TransactionData {
  const issues: string[] = [];
  let totalConfidence = 0;
  let fieldCount = 0;
  
  // Extract all fields
  const amountResult = extractAmount(text);
  const dateResult = extractDate(text);
  const utrResult = extractUTR(text);
  const txnIdResult = extractTransactionId(text);
  const recipientResult = extractRecipient(text);
  const statusResult = extractStatus(text);
  
  // Track confidence
  if (amountResult.value !== null) {
    totalConfidence += amountResult.confidence;
    fieldCount++;
  } else {
    issues.push('Amount not detected');
  }
  
  if (dateResult.value) {
    totalConfidence += dateResult.confidence;
    fieldCount++;
  } else {
    issues.push('Date not detected');
  }
  
  if (utrResult.value) {
    totalConfidence += utrResult.confidence;
    fieldCount++;
  } else {
    issues.push('UTR not detected');
  }
  
  if (recipientResult.value) {
    totalConfidence += recipientResult.confidence;
    fieldCount++;
  } else {
    issues.push('Recipient name not detected');
  }
  
  // Calculate overall confidence
  const overallConfidence = fieldCount > 0 ? (totalConfidence / fieldCount) * 100 : 0;
  
  // Determine extraction status
  let extractionStatus: TransactionData['extractionStatus'];
  if (fieldCount >= 3 && amountResult.value !== null) {
    extractionStatus = 'Extracted';
  } else if (fieldCount >= 1) {
    extractionStatus = 'Partial Extraction';
  } else {
    extractionStatus = 'Extraction Failed';
  }
  
  // Determine validation status
  let validationStatus: TransactionData['validationStatus'];
  const needsReview = overallConfidence < 60 || 
                      amountResult.value === null || 
                      issues.length >= 3;
  
  if (overallConfidence >= 80 && issues.length === 0) {
    validationStatus = 'Verified';
  } else if (overallConfidence >= 60 && issues.length <= 1) {
    validationStatus = 'Partial Extraction';
  } else if (needsReview) {
    validationStatus = 'Manual Review Required';
  } else {
    validationStatus = 'Validation Failed';
  }
  
  return {
    id,
    fileName,
    recipientName: recipientResult.value || '',
    amount: amountResult.value,
    date: dateResult.value,
    utr: utrResult.value,
    transactionId: txnIdResult.value,
    status: statusResult.value,
    extractionStatus,
    validationStatus,
    confidence: Math.round(overallConfidence),
    rawText: text,
    issues,
    needsReview,
  };
}

// Validate extracted data
export function validateTransaction(data: TransactionData): TransactionData {
  const issues = [...data.issues];
  
  // Validate UTR format
  if (data.utr && !/^[0-9A-Z]{10,22}$/.test(data.utr)) {
    issues.push('Invalid UTR format');
  }
  
  // Validate amount is reasonable
  if (data.amount !== null && (data.amount <= 0 || data.amount > 10000000)) {
    issues.push('Amount seems unreasonable');
  }
  
  // Validate date is not in future
  if (data.date) {
    const parts = data.date.split('/');
    const txnDate = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    if (txnDate > new Date()) {
      issues.push('Date is in the future');
    }
  }
  
  // Update validation status if new issues found
  if (issues.length > data.issues.length) {
    return {
      ...data,
      issues,
      validationStatus: 'Validation Failed',
      needsReview: true,
    };
  }
  
  return data;
}

// Check for duplicate UTRs
export function findDuplicateUTRs(transactions: TransactionData[]): Set<string> {
  const utrCounts = new Map<string, number>();
  const duplicates = new Set<string>();
  
  for (const txn of transactions) {
    if (txn.utr) {
      const count = (utrCounts.get(txn.utr) || 0) + 1;
      utrCounts.set(txn.utr, count);
      if (count > 1) {
        duplicates.add(txn.utr);
      }
    }
  }
  
  return duplicates;
}
