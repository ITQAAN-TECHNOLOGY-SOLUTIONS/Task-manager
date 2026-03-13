import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  return NextResponse.json({
    timestamp: new Date().toISOString(),
    hasSession: !!session,
    user: session?.user || null,
    raw: session
  });
}
