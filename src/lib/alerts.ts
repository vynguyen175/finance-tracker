import { prisma } from "./prisma";
import { Prisma } from "@/generated/prisma/client";

interface NewTransaction {
  description: string;
  rawDescription: string;
  amount: number;
  date: Date;
  categoryId: string | null;
}

export async function generateAlerts(userId: string, newTransactions: NewTransaction[]) {
  const alerts: { type: string; title: string; message: string; metadata?: Record<string, unknown> }[] = [];

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  await checkSpendingSpikes(userId, currentMonth, alerts);
  await checkNewMerchants(userId, newTransactions, alerts);
  await checkBudgetWarnings(userId, currentMonth, now, alerts);
  checkUnusualTransactions(userId, newTransactions, alerts);

  if (alerts.length > 0) {
    await prisma.alert.createMany({
      data: alerts.map((a) => ({
        userId,
        type: a.type,
        title: a.title,
        message: a.message,
        metadata: (a.metadata as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      })),
    });
  }

  return alerts.length;
}

async function checkSpendingSpikes(
  userId: string,
  currentMonth: string,
  alerts: { type: string; title: string; message: string; metadata?: Record<string, unknown> }[]
) {
  const [year, month] = currentMonth.split("-").map(Number);
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const endOfMonth = new Date(Date.UTC(year, month, 1));

  const currentSpending = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      date: { gte: startOfMonth, lt: endOfMonth },
      amount: { lt: 0 },
      categoryId: { not: null },
    },
    _sum: { amount: true },
  });

  for (const cs of currentSpending) {
    if (!cs.categoryId) continue;
    const currentTotal = Math.abs(Number(cs._sum.amount ?? 0));

    const prev3Months: number[] = [];
    for (let i = 1; i <= 3; i++) {
      const prevDate = new Date(Date.UTC(year, month - 1 - i, 1));
      const prevEnd = new Date(Date.UTC(year, month - i, 1));

      const prevSpending = await prisma.transaction.aggregate({
        where: {
          userId,
          categoryId: cs.categoryId,
          date: { gte: prevDate, lt: prevEnd },
          amount: { lt: 0 },
        },
        _sum: { amount: true },
      });

      prev3Months.push(Math.abs(Number(prevSpending._sum.amount ?? 0)));
    }

    const avg = prev3Months.reduce((a, b) => a + b, 0) / 3;
    if (avg === 0) continue;

    const percentIncrease = ((currentTotal - avg) / avg) * 100;

    if (percentIncrease >= 30) {
      const category = await prisma.category.findUnique({
        where: { id: cs.categoryId },
        select: { name: true },
      });

      alerts.push({
        type: "spending_spike",
        title: `${category?.name ?? "Category"} spending is up`,
        message: `You've spent $${currentTotal.toFixed(2)} on ${category?.name ?? "this category"} this month, ${Math.round(percentIncrease)}% more than your 3-month average of $${avg.toFixed(2)}.`,
        metadata: { categoryId: cs.categoryId, percentIncrease: Math.round(percentIncrease) },
      });
    }
  }
}

async function checkNewMerchants(
  userId: string,
  newTransactions: NewTransaction[],
  alerts: { type: string; title: string; message: string; metadata?: Record<string, unknown> }[]
) {
  const existingDescriptions = await prisma.transaction.findMany({
    where: { userId },
    select: { description: true },
    distinct: ["description"],
  });

  const knownMerchants = new Set(existingDescriptions.map((t) => t.description.toLowerCase()));

  const seenInThisBatch = new Set<string>();

  for (const tx of newTransactions) {
    const lower = tx.description.toLowerCase();
    if (!knownMerchants.has(lower) && !seenInThisBatch.has(lower) && tx.amount < 0) {
      seenInThisBatch.add(lower);
      alerts.push({
        type: "new_merchant",
        title: `New merchant: ${tx.description}`,
        message: `First transaction at ${tx.description} for $${Math.abs(tx.amount).toFixed(2)}.`,
        metadata: { merchant: tx.description, amount: tx.amount },
      });
    }
  }
}

async function checkBudgetWarnings(
  userId: string,
  currentMonth: string,
  now: Date,
  alerts: { type: string; title: string; message: string; metadata?: Record<string, unknown> }[]
) {
  const [year, month] = currentMonth.split("-").map(Number);
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const endOfMonth = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysRemaining = daysInMonth - now.getDate();

  if (daysRemaining <= 7) return;

  const budgets = await prisma.budget.findMany({
    where: { userId, month: currentMonth },
    include: { category: { select: { name: true } } },
  });

  for (const budget of budgets) {
    const spending = await prisma.transaction.aggregate({
      where: {
        userId,
        categoryId: budget.categoryId,
        date: { gte: startOfMonth, lt: endOfMonth },
        amount: { lt: 0 },
      },
      _sum: { amount: true },
    });

    const spent = Math.abs(Number(spending._sum.amount ?? 0));
    const limit = Number(budget.monthlyLimit);
    const usage = (spent / limit) * 100;

    if (usage >= 80) {
      alerts.push({
        type: "budget_warning",
        title: `${budget.category.name} budget at ${Math.round(usage)}%`,
        message: `You've spent $${spent.toFixed(2)} of your $${limit.toFixed(2)} ${budget.category.name} budget with ${daysRemaining} days left.`,
        metadata: { categoryId: budget.categoryId, usage: Math.round(usage), daysRemaining },
      });
    }
  }
}

function checkUnusualTransactions(
  _userId: string,
  newTransactions: NewTransaction[],
  alerts: { type: string; title: string; message: string; metadata?: Record<string, unknown> }[]
) {
  const merchantTotals = new Map<string, number[]>();

  for (const tx of newTransactions) {
    if (tx.amount >= 0) continue;
    const key = tx.description.toLowerCase();
    if (!merchantTotals.has(key)) merchantTotals.set(key, []);
    merchantTotals.get(key)!.push(Math.abs(tx.amount));
  }

  for (const tx of newTransactions) {
    if (tx.amount >= 0) continue;
    const amounts = merchantTotals.get(tx.description.toLowerCase());
    if (!amounts || amounts.length < 2) continue;

    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const txAmount = Math.abs(tx.amount);

    if (txAmount > avg * 3 && txAmount > 50) {
      alerts.push({
        type: "unusual_transaction",
        title: `Unusual amount at ${tx.description}`,
        message: `$${txAmount.toFixed(2)} at ${tx.description} is much higher than your average of $${avg.toFixed(2)} there.`,
        metadata: { merchant: tx.description, amount: txAmount, average: avg },
      });
    }
  }
}
