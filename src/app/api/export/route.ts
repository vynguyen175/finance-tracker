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

    const transactions = await prisma.transaction.findMany({
      where: { userId: session.user.id },
      orderBy: { date: "desc" },
      include: {
        category: { select: { name: true } },
      },
    });

    const header = "Date,Description,Amount,Category\n";
    const rows = transactions.map((tx) =>
      `${tx.date.toISOString().split("T")[0]},"${tx.description}",${tx.amount},${tx.category?.name ?? "Uncategorized"}`
    ).join("\n");

    return new Response(header + rows, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": "attachment; filename=cashflow-transactions.csv",
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
