import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { importRequestSchema } from "@/lib/validators";
import { generateAlerts } from "@/lib/alerts";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const logs = await prisma.importLog.findMany({
      where: { userId: session.user.id },
      orderBy: { importedAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("Import history error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    await prisma.transaction.deleteMany({ where: { userId } });
    await prisma.importLog.deleteMany({ where: { userId } });
    await prisma.alert.deleteMany({ where: { userId } });

    return NextResponse.json({ message: "All imports, transactions, and alerts deleted" });
  } catch (error) {
    console.error("Delete all error:", error);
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
    const parsed = importRequestSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid input";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { filename, transactions } = parsed.data;
    const userId = session.user.id;

    // Fetch existing transactions to check for duplicates
    const existing = await prisma.transaction.findMany({
      where: { userId },
      select: { date: true, amount: true, rawDescription: true },
    });

    const existingSet = new Set(
      existing.map((t) => `${t.date.toISOString()}|${t.amount}|${t.rawDescription}`)
    );

    const newTransactions: typeof transactions = [];
    let skippedCount = 0;

    for (const tx of transactions) {
      const [month, day, year] = tx.date.split("/");
      const dateObj = new Date(`${year}-${month}-${day}T00:00:00.000Z`);
      const key = `${dateObj.toISOString()}|${tx.amount}|${tx.rawDescription}`;

      if (existingSet.has(key)) {
        skippedCount++;
      } else {
        newTransactions.push(tx);
      }
    }

    // Create import log
    const importLog = await prisma.importLog.create({
      data: {
        userId,
        filename,
        rowCount: newTransactions.length,
        skippedCount,
      },
    });

    // Insert transactions
    if (newTransactions.length > 0) {
      const transactionData = newTransactions.map((tx) => {
        const [month, day, year] = tx.date.split("/");
        return {
          userId,
          date: new Date(`${year}-${month}-${day}T00:00:00.000Z`),
          description: tx.description,
          rawDescription: tx.rawDescription,
          amount: tx.amount,
          categoryId: tx.categoryId ?? null,
          source: "td_csv",
          importLogId: importLog.id,
        };
      });

      await prisma.transaction.createMany({ data: transactionData });

      // Generate alerts based on new transactions
      await generateAlerts(userId, transactionData.map((td) => ({
        description: td.description,
        rawDescription: td.rawDescription,
        amount: Number(td.amount),
        date: td.date,
        categoryId: td.categoryId ?? null,
      })));
    }

    return NextResponse.json({
      imported: newTransactions.length,
      skipped: skippedCount,
      importLogId: importLog.id,
    }, { status: 201 });
  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json(
      { error: "Something went wrong during import." },
      { status: 500 }
    );
  }
}
