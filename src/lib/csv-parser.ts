import { z } from "zod";

const CANADIAN_PROVINCES = [
  "AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT",
];

const CANADIAN_CITIES = [
  "TORONTO", "MISSISSAUGA", "BRAMPTON", "HAMILTON", "OTTAWA", "LONDON",
  "MARKHAM", "VAUGHAN", "KITCHENER", "WINDSOR", "RICHMOND HILL", "OAKVILLE",
  "BURLINGTON", "SCARBOROUGH", "ETOBICOKE", "NORTH YORK", "MONTREAL",
  "VANCOUVER", "CALGARY", "EDMONTON", "WINNIPEG",
];

const csvRowSchema = z.object({
  date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Invalid date format"),
  description: z.string().min(1, "Description is empty"),
  amount: z.number().refine((n) => n !== 0, "Amount cannot be zero"),
});

export type ParsedTransaction = {
  date: string;
  rawDescription: string;
  description: string;
  amount: number;
};

export type ParseError = {
  row: number;
  raw: string;
  message: string;
};

export type ParseResult = {
  transactions: ParsedTransaction[];
  errors: ParseError[];
};

function isHeaderRow(line: string): boolean {
  const lower = line.toLowerCase();
  return lower.includes("date") && (lower.includes("description") || lower.includes("debit") || lower.includes("credit"));
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function cleanDescription(raw: string): string {
  let cleaned = raw;

  cleaned = cleaned.replace(/[#*]\s*\d+/g, "");

  for (const city of CANADIAN_CITIES) {
    const cityRegex = new RegExp(`\\s+${city}\\s*$`, "i");
    cleaned = cleaned.replace(cityRegex, "");
  }
  for (const prov of CANADIAN_PROVINCES) {
    const provRegex = new RegExp(`\\s+${prov}\\s*$`, "i");
    cleaned = cleaned.replace(provRegex, "");
  }

  cleaned = cleaned.replace(/\s+$/, "");
  cleaned = cleaned.replace(/\*/g, " ").replace(/\s+/g, " ").trim();

  cleaned = cleaned
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return cleaned;
}

export function parseTdCsv(csvText: string): ParseResult {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim() !== "");

  if (lines.length === 0) {
    return { transactions: [], errors: [{ row: 0, raw: "", message: "File is empty" }] };
  }

  const transactions: ParsedTransaction[] = [];
  const errors: ParseError[] = [];
  const startIndex = isHeaderRow(lines[0]) ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    const fields = parseCsvLine(line);

    if (fields.length < 4) {
      errors.push({ row: i + 1, raw: line, message: "Not enough columns" });
      continue;
    }

    const [dateStr, description, debitStr, creditStr] = fields;

    const debit = debitStr ? parseFloat(debitStr) : 0;
    const credit = creditStr ? parseFloat(creditStr) : 0;
    const amount = credit > 0 ? credit : debit;

    if (isNaN(amount) || amount === 0) {
      errors.push({ row: i + 1, raw: line, message: "Invalid or missing amount" });
      continue;
    }

    const validation = csvRowSchema.safeParse({ date: dateStr, description, amount });
    if (!validation.success) {
      const msg = validation.error.issues[0]?.message ?? "Invalid row";
      errors.push({ row: i + 1, raw: line, message: msg });
      continue;
    }

    transactions.push({
      date: dateStr,
      rawDescription: description,
      description: cleanDescription(description),
      amount: Math.round(amount * 100) / 100,
    });
  }

  return { transactions, errors };
}
