import { db } from "@/lib/db";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";

export async function GET() {
  const email = process.env.ADMIN_EMAIL || "admin@taskly.com";
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = await db.user.upsert({
      where: { email },
      update: {
        role: "ADMIN",
        password: hashedPassword,
        emailVerified: new Date(),
      },
      create: {
        email,
        name: "Super Admin",
        password: hashedPassword,
        role: "ADMIN",
        emailVerified: new Date(),
      },
    });

    return NextResponse.json({
      message: "Admin account fixed/created successfully!",
      user: {
        email: user.email,
        role: user.role,
        verified: !!user.emailVerified
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
