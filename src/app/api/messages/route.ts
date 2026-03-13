import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const box = searchParams.get("box")?.trim() || "inbox";
    const withUser = searchParams.get("withUser")?.trim();

    const userId = auth.user.id;

    const where = withUser
      ? {
          OR: [
            { senderId: userId, receiverId: withUser },
            { senderId: withUser, receiverId: userId },
          ],
        }
      : box === "inbox"
        ? { receiverId: userId }
        : box === "sent"
          ? { senderId: userId }
          : box === "all"
            ? {
                OR: [{ senderId: userId }, { receiverId: userId }],
              }
            : null;

    if (!where) {
      return jsonError("box must be one of: inbox, sent, all", 400);
    }

    const messages = await db.message.findMany({
      where,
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
      orderBy: {
        createdAt: "desc",
      },
    });

    return jsonOk({ data: messages });
  } catch (error) {
    console.error("GET /api/messages error", error);
    return jsonError("Failed to fetch messages", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const body = await request.json();
    const receiverId = body?.receiverId?.trim();
    const content = body?.content?.trim();

    if (!receiverId || !content) {
      return jsonError("receiverId and content are required", 400);
    }

    if (receiverId === auth.user.id) {
      return jsonError("You cannot send a message to yourself", 400);
    }

    const receiver = await db.user.findUnique({
      where: { id: receiverId },
      select: { id: true },
    });

    if (!receiver) {
      return jsonError("Invalid receiverId", 400);
    }

    const message = await db.message.create({
      data: {
        senderId: auth.user.id,
        receiverId,
        content,
      },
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

    return jsonOk({ data: message }, 201);
  } catch (error) {
    console.error("POST /api/messages error", error);
    return jsonError("Failed to send message", 500);
  }
}
