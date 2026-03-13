import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { sendBulkMail } from "@/lib/mail";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role !== "ADMIN") {
    return jsonError("Only admins can send broadcast messages", 403);
  }

  try {
    const { subject, message } = await request.json();

    if (!subject || !message) {
      return jsonError("Subject and message are required", 400);
    }

    const employees = await db.user.findMany({
      where: { role: { in: ["TEAM_MEMBER", "MANAGER"] } },
      select: { email: true },
    });

    const emails = employees.map((u) => u.email);

    if (emails.length === 0) {
      return jsonError("No employees found to send messages to", 404);
    }

    await sendBulkMail({
      to: emails,
      subject,
      html: `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Staff Notification</h2>
          <p>${message}</p>
          <hr>
          <p style="font-size: 12px; color: #666;">This is an automated broadcast from the Admin Panel.</p>
        </div>
      `,
    });

    return jsonOk({ message: `Message sent to ${emails.length} employees` });
  } catch (error) {
    console.error("Bulk message error:", error);
    return jsonError("Failed to send bulk messages", 500);
  }
}
