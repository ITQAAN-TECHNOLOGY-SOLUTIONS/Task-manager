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

    const task = await db.task.findUnique({
      where: { id },
      select: { id: true, assigneeId: true },
    });

    if (!task) return jsonError("Task not found", 404);

    // Team members can only see the history of tasks assigned to them
    if (auth.user.role === "TEAM_MEMBER" && task.assigneeId !== auth.user.id) {
      return jsonError("Forbidden", 403);
    }

    const activities = await db.taskActivity.findMany({
      where: { taskId: id },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk({ data: activities });
  } catch (error) {
    console.error("GET /api/tasks/[id]/activity error", error);
    return jsonError("Failed to fetch task activity", 500);
  }
}
