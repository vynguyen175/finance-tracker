import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { detectRecurring } from "@/lib/recurring";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const recurring = await detectRecurring(session.user.id);

    return NextResponse.json({ recurring });
  } catch (error) {
    console.error("Recurring error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
