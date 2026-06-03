import { prisma } from "./prisma";

export interface RecurringTransaction {
  description: string;
  amount: number;
  frequency: "weekly" | "biweekly" | "monthly";
  lastDate: string;
  count: number;
}

export async function detectRecurring(userId: string): Promise<RecurringTransaction[]> {
  const transactions = await prisma.transaction.findMany({
    where: { userId, amount: { lt: 0 } },
    orderBy: { date: "asc" },
    select: { description: true, amount: true, date: true },
  });

  const grouped = new Map<string, { amount: number; dates: Date[] }[]>();

  for (const tx of transactions) {
    const key = tx.description.toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push({
      amount: Math.abs(Number(tx.amount)),
      dates: [tx.date],
    });
  }

  const merged = new Map<string, { amounts: number[]; dates: Date[] }>();
  for (const [key, entries] of grouped) {
    merged.set(key, {
      amounts: entries.map((e) => e.amount),
      dates: entries.flatMap((e) => e.dates).sort((a, b) => a.getTime() - b.getTime()),
    });
  }

  const recurring: RecurringTransaction[] = [];

  for (const [description, data] of merged) {
    if (data.dates.length < 3) continue;

    const gaps: number[] = [];
    for (let i = 1; i < data.dates.length; i++) {
      const diff = (data.dates[i].getTime() - data.dates[i - 1].getTime()) / (1000 * 60 * 60 * 24);
      gaps.push(diff);
    }

    const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const consistency = gaps.filter((g) => Math.abs(g - avgGap) < avgGap * 0.3).length / gaps.length;

    if (consistency < 0.6) continue;

    const avgAmount = data.amounts.reduce((a, b) => a + b, 0) / data.amounts.length;
    const amountConsistency = data.amounts.filter(
      (a) => Math.abs(a - avgAmount) < avgAmount * 0.1
    ).length / data.amounts.length;

    if (amountConsistency < 0.6) continue;

    let frequency: "weekly" | "biweekly" | "monthly";
    if (avgGap <= 10) frequency = "weekly";
    else if (avgGap <= 20) frequency = "biweekly";
    else frequency = "monthly";

    const titleCase = description
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    recurring.push({
      description: titleCase,
      amount: Math.round(avgAmount * 100) / 100,
      frequency,
      lastDate: data.dates[data.dates.length - 1].toISOString(),
      count: data.dates.length,
    });
  }

  recurring.sort((a, b) => b.amount - a.amount);

  return recurring;
}
