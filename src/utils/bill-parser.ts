// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdf = require("pdf-parse");

interface ExtractedExpense {
  amount: number;
  date: Date;
  vendor?: string;
  items_summary?: string;
  raw_text: string;
}

/**
 * Parse bill PDF and extract total expense amount
 * Looks for keywords like "Total", "Grand Total", "Net Amount", "Amount Payable"
 */
export async function parseBillPDF(
  pdfBuffer: Buffer,
): Promise<ExtractedExpense> {
  const data = await pdf(pdfBuffer);
  const text: string = data.text;

  // Keywords to search for total amount
  const totalKeywords = [
    "grand total",
    "net amount",
    "amount payable",
    "total amount",
    "total payable",
    "net payable",
    "bill total",
    "total:",
    "total",
  ];

  let extractedAmount: number | null = null;
  const lines: string[] = text
    .split("\n")
    .map((line: string) => line.trim().toLowerCase());

  // Search for amount near total keywords
  for (const keyword of totalKeywords) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes(keyword)) {
        // Try to find amount in the same line
        const amountMatch = extractAmountFromLine(line);
        if (amountMatch !== null) {
          extractedAmount = amountMatch;
          break;
        }

        // Check next line for amount
        if (i + 1 < lines.length) {
          const nextLineAmount = extractAmountFromLine(lines[i + 1]);
          if (nextLineAmount !== null) {
            extractedAmount = nextLineAmount;
            break;
          }
        }
      }
    }
    if (extractedAmount !== null) break;
  }

  // If no total found, try to find the largest amount in the document
  if (extractedAmount === null) {
    const allAmounts = extractAllAmounts(text);
    if (allAmounts.length > 0) {
      extractedAmount = Math.max(...allAmounts);
    }
  }

  if (extractedAmount === null) {
    throw new Error("Could not extract total amount from bill PDF");
  }

  // Try to extract date
  const extractedDate = extractDateFromText(text) || new Date();

  // Try to extract vendor name (usually at the top)
  const vendor = extractVendorName(text);

  return {
    amount: extractedAmount,
    date: extractedDate,
    vendor,
    items_summary: extractItemsSummary(text),
    raw_text: text,
  };
}

/**
 * Extract amount from a single line
 * Handles formats like: Rs. 1,234.56, ₹1234, 1234.00, etc.
 */
function extractAmountFromLine(line: string): number | null {
  // Remove currency symbols and clean up
  const cleaned = line
    .replace(/[₹$]/g, "")
    .replace(/rs\.?/gi, "")
    .replace(/inr/gi, "");

  // Match number patterns (with optional commas and decimals)
  const amountRegex = /(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)/g;
  const matches = cleaned.match(amountRegex);

  if (matches && matches.length > 0) {
    // Get the last (usually largest/total) amount in the line
    const amountStr = matches[matches.length - 1].replace(/,/g, "");
    const amount = parseFloat(amountStr);
    if (!isNaN(amount) && amount > 0) {
      return amount;
    }
  }

  return null;
}

/**
 * Extract all amounts from the entire text
 */
function extractAllAmounts(text: string): number[] {
  const amounts: number[] = [];
  const amountRegex = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/gi;

  let match;
  while ((match = amountRegex.exec(text)) !== null) {
    const amountStr = match[1].replace(/,/g, "");
    const amount = parseFloat(amountStr);
    if (!isNaN(amount) && amount > 10) {
      // Filter out small numbers
      amounts.push(amount);
    }
  }

  return amounts;
}

/**
 * Try to extract date from bill text
 */
function extractDateFromText(text: string): Date | null {
  // Common date formats
  const datePatterns = [
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/, // DD/MM/YYYY or DD-MM-YYYY
    /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/, // YYYY-MM-DD
    /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})/i,
  ];

  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      const dateStr = match[0];
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }
  }

  return null;
}

/**
 * Extract vendor name from bill (usually at the top)
 */
function extractVendorName(text: string): string | undefined {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // Usually the vendor name is in the first few lines
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    // Skip if line looks like a date or number
    if (/^\d+[\/\-]/.test(line) || /^[\d.,]+$/.test(line)) continue;
    // Skip common header words
    if (/^(invoice|bill|receipt|tax)/i.test(line)) continue;

    if (line.length > 3 && line.length < 100) {
      return line;
    }
  }

  return undefined;
}

/**
 * Extract a brief summary of items
 */
function extractItemsSummary(text: string): string {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const items: string[] = [];

  for (const line of lines) {
    // Look for lines that look like item entries (item name followed by price)
    if (/\d+(?:\.\d{2})?$/.test(line) && line.length < 100) {
      const itemName = line.replace(/[\d.,]+$/, "").trim();
      if (itemName.length > 2) {
        items.push(itemName);
      }
    }
  }

  return items.slice(0, 10).join(", ");
}

export { ExtractedExpense };
