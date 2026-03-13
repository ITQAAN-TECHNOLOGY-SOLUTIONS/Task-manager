import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;

    const message = await db.message.findUnique({
      where: { id },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!message) return jsonError("Message not found", 404);

    if (message.senderId !== auth.user.id && message.receiverId !== auth.user.id) {
      return jsonError("Forbidden", 403);
    }

    return jsonOk({ data: message });
  } catch (error) {
    console.error("GET /api/messages/[id] error", error);
    return jsonError("Failed to fetch message", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;

    const message = await db.message.findUnique({
      where: { id },
      select: {
        senderId: true,
        receiverId: true,
      },
    });

    if (!message) return jsonError("Message not found", 404);

    if (message.senderId !== auth.user.id && message.receiverId !== auth.user.id) {
      return jsonError("Forbidden", 403);
    }

    await db.message.delete({ where: { id } });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/messages/[id] error", error);
    return jsonError("Failed to delete message", 500);
  }
}
