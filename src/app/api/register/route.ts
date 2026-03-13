import { db } from "@/lib/db";
import bcrypt from "bcrypt";
import { sendMail } from "@/lib/mail";
import { randomBytes } from "crypto";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();
    if (!name || !email || !password) {
      return new Response(JSON.stringify({ error: "Fadlan buuxi dhammaan xogta" }), { status: 400 });
    }

    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return new Response(JSON.stringify({ error: "Email-kan waa la isticmaalay" }), { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = randomBytes(32).toString("hex");

    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "TEAM_MEMBER",
        verificationToken,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    const verifyUrl = `${process.env.NEXTAUTH_URL}/api/auth/verify?token=${verificationToken}`;
    
    await sendMail({
      to: email,
      subject: "Verify Your Account",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h1 style="color: #333; text-align: center;">Welcome to Task Manager</h1>
          <p>Hi ${name},</p>
          <p>Thanks for signing up! Please verify your account by clicking the button below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verifyUrl}" style="background-color: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Verify Account</a>
          </div>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #0070f3;">${verifyUrl}</p>
          <p>If you didn't create an account, you can safely ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #888; text-align: center;">Task Manager System &copy; 2024</p>
        </div>
      `,
    });

    return new Response(JSON.stringify({ message: "Success! Check your email for verification.", user }), { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return new Response(JSON.stringify({ error: "Waxaa dhacay qalad" }), { status: 500 });
  }
}