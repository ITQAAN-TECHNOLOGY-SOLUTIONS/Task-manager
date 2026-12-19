import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { logTaskActivity } from "@/lib/activity";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;

    const task = await db.task.findUnique({
      where: { id },
      select: { id: true, assigneeId: true },
    });

    if (!task) return jsonError("Task not found", 404);

    // Team members can only see comments on their assigned tasks
    if (auth.user.role === "TEAM_MEMBER" && task.assigneeId !== auth.user.id) {
      return jsonError("Forbidden", 403);
    }

    const comments = await db.comment.findMany({
      where: { taskId: id },
      include: {
        author: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return jsonOk({ data: comments });
  } catch (error) {
    console.error("GET /api/tasks/[id]/comments error", error);
    return jsonError("Failed to fetch comments", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;
    const { text } = await request.json();

    if (!text?.trim()) {
      return jsonError("Text is required", 400);
    }

    const task = await db.task.findUnique({
      where: { id },
      select: { id: true, title: true, assigneeId: true },
    });

    if (!task) return jsonError("Task not found", 404);

    // Team members can only comment on their assigned tasks
    if (auth.user.role === "TEAM_MEMBER" && task.assigneeId !== auth.user.id) {
      return jsonError("Forbidden", 403);
    }

    const comment = await db.comment.create({
      data: {
        text: text.trim(),
        taskId: id,
        authorId: auth.user.id,
      },
      include: {
        author: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    const snippet = text.slice(0, 80) + (text.length > 80 ? "..." : "");

    await logTaskActivity({
      taskId: id,
      userId: auth.user.id,
      action: "COMMENTED",
      message: `commented: "${snippet}"`,
    });

    // If commenter is Admin/Manager → notify the assignee (team member)
    if (
      task.assigneeId &&
      task.assigneeId !== auth.user.id &&
      (auth.user.role === "ADMIN" || auth.user.role === "MANAGER")
    ) {
      await db.notification.create({
        data: {
          userId: task.assigneeId,
          title: "New Comment on Your Task",
          message: `${auth.user.name || "Manager"} commented on "${task.title}": "${snippet}"`,
          link: `/tasks`,
        },
      });
    }

    // If commenter is a Team Member → notify all Admins and Managers
    if (auth.user.role === "TEAM_MEMBER") {
      const managers = await db.user.findMany({
        where: { role: { in: ["ADMIN", "MANAGER"] } },
        select: { id: true },
      });

      if (managers.length > 0) {
        await db.notification.createMany({
          data: managers.map((m) => ({
            userId: m.id,
            title: "Team Member Commented on Task",
            message: `${auth.user.name || "Team Member"} commented on "${task.title}": "${snippet}"`,
            link: `/tasks`,
          })),
        });
      }
    }

    return jsonOk({ data: comment }, 201);
  } catch (error) {
    console.error("POST /api/tasks/[id]/comments error", error);
    return jsonError("Failed to post comment", 500);
  }
}

// DELETE a specific comment (only the author or ADMIN can delete)
export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id: taskId } = await context.params;
    const body = await request.json();
    const commentId = body?.commentId;

    if (!commentId) return jsonError("commentId is required", 400);

    const comment = await db.comment.findUnique({
      where: { id: commentId, taskId },
    });

    if (!comment) return jsonError("Comment not found", 404);

    if (comment.authorId !== auth.user.id && auth.user.role !== "ADMIN") {
      return jsonError("Forbidden", 403);
    }

    await db.comment.delete({ where: { id: commentId } });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/tasks/[id]/comments error", error);
    return jsonError("Failed to delete comment", 500);
  }
}
