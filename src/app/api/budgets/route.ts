import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createBudgetSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ error: "Invalid month format" }, { status: 400 });
    }

    const userId = session.user.id;
    const [year, monthNum] = month.split("-").map(Number);
    const startDate = new Date(Date.UTC(year, monthNum - 1, 1));
    const endDate = new Date(Date.UTC(year, monthNum, 1));

    const budgets = await prisma.budget.findMany({
      where: { userId, month },
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
    });

    const spending = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        date: { gte: startDate, lt: endDate },
        amount: { lt: 0 },
      },
      _sum: { amount: true },
    });

    const spendingMap = new Map(
      spending.map((s) => [s.categoryId, Math.abs(Number(s._sum.amount ?? 0))])
    );

    const budgetsWithSpending = budgets.map((b) => ({
      id: b.id,
      month: b.month,
      monthlyLimit: Number(b.monthlyLimit),
      category: b.category,
      spent: spendingMap.get(b.categoryId) ?? 0,
    }));

    return NextResponse.json({ budgets: budgetsWithSpending });
  } catch (error) {
    console.error("Budgets error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createBudgetSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid input";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const userId = session.user.id;
    const { categoryId, monthlyLimit, month } = parsed.data;

    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId },
    });

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const existing = await prisma.budget.findFirst({
      where: { userId, categoryId, month },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Budget already exists for this category and month" },
        { status: 409 }
      );
    }

    const budget = await prisma.budget.create({
      data: { userId, categoryId, monthlyLimit, month },
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
    });

    return NextResponse.json(budget, { status: 201 });
  } catch (error) {
    console.error("Create budget error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
