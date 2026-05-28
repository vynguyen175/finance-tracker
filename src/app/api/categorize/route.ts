import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { categorizeWithAI } from "@/lib/categorizer";
import { z } from "zod";

const categorizeRequestSchema = z.object({
  descriptions: z
    .array(z.string().min(1))
    .min(1, "No descriptions provided")
    .max(500, "Too many descriptions (max 500)"),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = categorizeRequestSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid input";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const categoryNames = await categorizeWithAI(parsed.data.descriptions);

    const userCategories = await prisma.category.findMany({
      where: { userId: session.user.id },
      select: { id: true, name: true, color: true },
    });

    const categoryMap = new Map(userCategories.map((c) => [c.name, c]));

    const results = categoryNames.map((name) => {
      const match = categoryMap.get(name);
      return match ?? categoryMap.get("Other") ?? null;
    });

    return NextResponse.json({
      categories: results,
      usedAI: !!process.env.ANTHROPIC_API_KEY,
    });
  } catch (error) {
    console.error("Categorize error:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}
