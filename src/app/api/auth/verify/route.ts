import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) {
    return new Response(JSON.stringify({ error: "Token is missing" }), { status: 400 });
  }

  try {
    const user = await db.user.findFirst({
      where: { verificationToken: token },
    });

    if (!user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), { status: 400 });
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
        verificationToken: null,
      },
    });

    // Successfully verified, redirect to login
    return redirect("/login?verified=true");
  } catch (error) {
    console.error("Verification error:", error);
    return new Response(JSON.stringify({ error: "An error occurred during verification" }), { status: 500 });
  }
}
