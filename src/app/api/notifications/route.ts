import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const notifications = await db.notification.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk({ data: notifications });
  } catch (error) {
    console.error("GET /api/notifications error", error);
    return jsonError("Failed to fetch notifications", 500);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const body = await request.json();

    if (body.markAllRead) {
      await db.notification.updateMany({
        where: { userId: auth.user.id, read: false },
        data: { read: true },
      });
      return jsonOk({ success: true });
    }

    if (body.id) {
      await db.notification.update({
        where: { id: String(body.id), userId: auth.user.id },
        data: { read: true },
      });
      return jsonOk({ success: true });
    }

    return jsonError("No action specified", 400);
  } catch (error) {
    console.error("PATCH /api/notifications error", error);
    return jsonError("Failed to update notification", 500);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    await db.notification.deleteMany({
      where: { userId: auth.user.id },
    });
    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/notifications error", error);
    return jsonError("Failed to delete notifications", 500);
  }
}

