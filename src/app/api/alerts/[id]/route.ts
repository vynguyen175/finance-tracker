import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const alert = await prisma.alert.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!alert) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }

    await prisma.alert.update({
      where: { id: params.id },
      data: { isDismissed: true },
    });

    return NextResponse.json({ message: "Alert dismissed" });
  } catch (error) {
    console.error("Dismiss alert error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
