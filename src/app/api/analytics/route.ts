import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");

    const now = new Date();
    const targetYear = monthParam ? parseInt(monthParam.split("-")[0]) : now.getFullYear();
    const targetMonth = monthParam ? parseInt(monthParam.split("-")[1]) : now.getMonth() + 1;

    const startOfMonth = new Date(Date.UTC(targetYear, targetMonth - 1, 1));
    const endOfMonth = new Date(Date.UTC(targetYear, targetMonth, 1));
    const prevStartOfMonth = new Date(Date.UTC(targetYear, targetMonth - 2, 1));

    // 1. Spending over time (last 12 months)
    const spendingOverTime: { month: string; total: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const mStart = new Date(Date.UTC(targetYear, targetMonth - 1 - i, 1));
      const mEnd = new Date(Date.UTC(targetYear, targetMonth - i, 1));
      const label = `${mStart.getFullYear()}-${String(mStart.getMonth() + 1).padStart(2, "0")}`;

      const result = await prisma.transaction.aggregate({
        where: {
          userId,
          date: { gte: mStart, lt: mEnd },
          amount: { lt: 0 },
        },
        _sum: { amount: true },
      });

      spendingOverTime.push({
        month: label,
        total: Math.abs(Number(result._sum.amount ?? 0)),
      });
    }

    // 2. Category breakdown (selected month)
    const categorySpending = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        date: { gte: startOfMonth, lt: endOfMonth },
        amount: { lt: 0 },
      },
      _sum: { amount: true },
    });

    const categoryIds = categorySpending
      .map((c) => c.categoryId)
      .filter((id): id is string => id !== null);

    const categoryDetails = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, name: true, color: true },
    });

    const categoryMap = new Map(categoryDetails.map((c) => [c.id, c]));

    const categoryBreakdown = categorySpending
      .filter((c) => c.categoryId)
      .map((c) => {
        const cat = categoryMap.get(c.categoryId!);
        return {
          name: cat?.name ?? "Other",
          color: cat?.color ?? "#9E9E9E",
          amount: Math.abs(Number(c._sum.amount ?? 0)),
        };
      })
      .sort((a, b) => b.amount - a.amount);

    // 3. Month vs previous month comparison
    const prevCategorySpending = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        date: { gte: prevStartOfMonth, lt: startOfMonth },
        amount: { lt: 0 },
      },
      _sum: { amount: true },
    });

    const prevMap = new Map(
      prevCategorySpending.map((c) => [c.categoryId, Math.abs(Number(c._sum.amount ?? 0))])
    );

    const allCategoryIds = new Set([
      ...categorySpending.map((c) => c.categoryId),
      ...prevCategorySpending.map((c) => c.categoryId),
    ]);

    const monthComparison = Array.from(allCategoryIds)
      .filter((id): id is string => id !== null)
      .map((id) => {
        const cat = categoryMap.get(id);
        const current = categorySpending.find((c) => c.categoryId === id);
        const prev = prevMap.get(id) ?? 0;
        return {
          name: cat?.name ?? "Other",
          color: cat?.color ?? "#9E9E9E",
          current: Math.abs(Number(current?._sum.amount ?? 0)),
          previous: prev,
        };
      })
      .filter((c) => c.current > 0 || c.previous > 0)
      .sort((a, b) => b.current - a.current);

    // 4. Top merchants (selected month)
    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: startOfMonth, lt: endOfMonth },
        amount: { lt: 0 },
      },
      select: { description: true, amount: true },
    });

    const merchantTotals = new Map<string, number>();
    for (const tx of transactions) {
      const current = merchantTotals.get(tx.description) ?? 0;
      merchantTotals.set(tx.description, current + Math.abs(Number(tx.amount)));
    }

    const topMerchants = Array.from(merchantTotals.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    return NextResponse.json({
      spendingOverTime,
      categoryBreakdown,
      monthComparison,
      topMerchants,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
