const KEYWORD_RULES: { keywords: string[]; category: string }[] = [
  {
    category: "Groceries",
    keywords: [
      "loblaws", "no frills", "metro", "sobeys", "freshco", "food basics",
      "walmart", "costco", "t&t", "farm boy", "longos", "whole foods",
      "grocery", "supermarket", "market", "shoppers drug mart",
    ],
  },
  {
    category: "Dining",
    keywords: [
      "tim hortons", "starbucks", "mcdonalds", "subway", "pizza",
      "restaurant", "cafe", "coffee", "doordash", "uber eats", "skip the dishes",
      "popeyes", "wendys", "burger", "sushi", "thai", "pho",
      "a&w", "dairy queen", "kfc", "chipotle", "boston pizza",
    ],
  },
  {
    category: "Transport",
    keywords: [
      "uber", "lyft", "presto", "ttc", "go transit", "metrolinx",
      "parking", "gas", "shell", "esso", "petro-canada", "pioneer",
      "canadian tire gas", "circle k", "car wash", "taxi",
    ],
  },
  {
    category: "Entertainment",
    keywords: [
      "netflix", "spotify", "disney", "apple music", "youtube",
      "cineplex", "movie", "theatre", "concert", "ticketmaster",
      "steam", "playstation", "xbox", "nintendo", "twitch",
    ],
  },
  {
    category: "Shopping",
    keywords: [
      "amazon", "best buy", "canadian tire", "home depot", "ikea",
      "winners", "marshalls", "dollarama", "hudson bay", "indigo",
      "apple store", "sport chek", "staples", "old navy", "h&m", "zara",
    ],
  },
  {
    category: "Bills & Utilities",
    keywords: [
      "rogers", "bell", "telus", "fido", "koodo", "virgin mobile",
      "hydro", "enbridge", "toronto hydro", "alectra",
      "insurance", "rent", "mortgage", "property tax",
    ],
  },
  {
    category: "Health",
    keywords: [
      "pharmacy", "rexall", "lifelab", "dental", "doctor", "clinic",
      "hospital", "medical", "optometrist", "physio", "massage",
      "goodlife", "gym", "fitness", "planet fitness",
    ],
  },
  {
    category: "Subscriptions",
    keywords: [
      "subscription", "monthly", "annual", "membership",
      "adobe", "microsoft", "google storage", "icloud",
      "amazon prime", "costco membership",
    ],
  },
  {
    category: "Income",
    keywords: [
      "payroll", "deposit", "salary", "wage", "direct deposit",
      "etransfer", "e-transfer", "interac",
    ],
  },
  {
    category: "Transfer",
    keywords: [
      "transfer", "tfr", "trf", "payment to", "payment from",
      "credit card payment", "visa payment",
    ],
  },
];

export function categorizeByKeywords(description: string): string {
  const lower = description.toLowerCase();

  for (const rule of KEYWORD_RULES) {
    for (const keyword of rule.keywords) {
      if (lower.includes(keyword)) {
        return rule.category;
      }
    }
  }

  return "Other";
}

export function categorizeMany(descriptions: string[]): string[] {
  return descriptions.map(categorizeByKeywords);
}

export async function categorizeWithAI(
  descriptions: string[]
): Promise<string[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return categorizeMany(descriptions);
  }

  // Batch into groups of 25
  const results: string[] = [];
  const batchSize = 25;

  for (let i = 0; i < descriptions.length; i += batchSize) {
    const batch = descriptions.slice(i, i + batchSize);

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1024,
          messages: [
            {
              role: "user",
              content: `You are a financial transaction categorizer for Canadian bank statements.

Categorize each transaction into exactly one of these categories:
Groceries, Dining, Transport, Entertainment, Shopping, Bills & Utilities, Health, Subscriptions, Income, Transfer, Other

Return ONLY a JSON array of category names in the same order as the input. No explanation.

Transactions:
${batch.map((d, j) => `${j + 1}. ${d}`).join("\n")}`,
            },
          ],
        }),
      });

      if (!response.ok) {
        results.push(...categorizeMany(batch));
        continue;
      }

      const data = await response.json();
      const text = data.content?.[0]?.text ?? "";

      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        results.push(...categorizeMany(batch));
        continue;
      }

      const categories: string[] = JSON.parse(jsonMatch[0]);
      const validCategories = KEYWORD_RULES.map((r) => r.category).concat("Other");

      for (let j = 0; j < batch.length; j++) {
        const cat = categories[j];
        if (cat && validCategories.includes(cat)) {
          results.push(cat);
        } else {
          results.push(categorizeByKeywords(batch[j]));
        }
      }
    } catch {
      results.push(...categorizeMany(batch));
    }
  }

  return results;
}
