import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateBudgetSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid limit" }, { status: 400 });
    }

    const budget = await prisma.budget.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!budget) {
      return NextResponse.json({ error: "Budget not found" }, { status: 404 });
    }

    const updated = await prisma.budget.update({
      where: { id: params.id },
      data: { monthlyLimit: parsed.data.monthlyLimit },
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update budget error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const budget = await prisma.budget.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!budget) {
      return NextResponse.json({ error: "Budget not found" }, { status: 404 });
    }

    await prisma.budget.delete({ where: { id: params.id } });

    return NextResponse.json({ message: "Budget deleted" });
  } catch (error) {
    console.error("Delete budget error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
