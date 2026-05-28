import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const startOfMonth = new Date(Date.UTC(year, month, 1));
    const endOfMonth = new Date(Date.UTC(year, month + 1, 1));
    const currentMonth = `${year}-${String(month + 1).padStart(2, "0")}`;

    const [expenses, income, recentTransactions, budgets, alerts] = await Promise.all([
      prisma.transaction.aggregate({
        where: { userId, date: { gte: startOfMonth, lt: endOfMonth }, amount: { lt: 0 } },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { userId, date: { gte: startOfMonth, lt: endOfMonth }, amount: { gt: 0 } },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        take: 10,
        include: { category: { select: { id: true, name: true, color: true } } },
      }),
      prisma.budget.findMany({
        where: { userId, month: currentMonth },
        include: { category: { select: { id: true, name: true, color: true } } },
        take: 3,
      }),
      prisma.alert.findMany({
        where: { userId, isDismissed: false },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    const totalExpenses = Math.abs(Number(expenses._sum.amount ?? 0));
    const totalIncome = Number(income._sum.amount ?? 0);

    // Calculate spent for each budget
    const budgetSpending = await Promise.all(
      budgets.map(async (b) => {
        const spent = await prisma.transaction.aggregate({
          where: {
            userId,
            categoryId: b.categoryId,
            date: { gte: startOfMonth, lt: endOfMonth },
            amount: { lt: 0 },
          },
          _sum: { amount: true },
        });
        return {
          id: b.id,
          monthlyLimit: Number(b.monthlyLimit),
          category: b.category,
          spent: Math.abs(Number(spent._sum.amount ?? 0)),
        };
      })
    );

    return NextResponse.json({
      totalExpenses,
      totalIncome,
      net: totalIncome - totalExpenses,
      recentTransactions,
      budgets: budgetSpending,
      alerts,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
