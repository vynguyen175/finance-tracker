import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const importLog = await prisma.importLog.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!importLog) {
      return NextResponse.json({ error: "Import not found" }, { status: 404 });
    }

    await prisma.transaction.deleteMany({
      where: { importLogId: params.id },
    });

    await prisma.importLog.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Import and its transactions deleted" });
  } catch (error) {
    console.error("Delete import error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
