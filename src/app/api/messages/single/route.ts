import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { sendMail } from "@/lib/mail";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user || (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER")) {
    return jsonError("Only admins and managers can send messages", 403);
  }

  try {
    const { userId, subject, message } = await request.json();

    if (!userId || !subject || !message) {
      return jsonError("Recipient, subject, and message are required", 400);
    }

    const recipient = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true },
    });

    if (!recipient) {
      return jsonError("Recipient not found", 404);
    }

    await sendMail({
      to: recipient.email,
      subject,
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 600px; margin: auto;">
          <h2 style="color: #333;">Message from Management</h2>
          <p>Dear ${recipient.name},</p>
          <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
            ${message.replace(/\n/g, '<br>')}
          </div>
          <hr style="border: 0; border-top: 1px solid #eee;">
          <p style="font-size: 12px; color: #888;">This is a direct notification sent via the Company Task Manager.</p>
        </div>
      `,
    });

    return jsonOk({ message: `Email sent successfully to ${recipient.name}` });
  } catch (error) {
    console.error("Single message error:", error);
    return jsonError("Failed to send message", 500);
  }
}
