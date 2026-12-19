import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

const ACTIONS = ["CREATED", "STATUS_CHANGED", "ASSIGNED", "UPDATED", "COMMENTED"];

// General activity feed across all tasks.
// ADMIN / MANAGER see everything; TEAM_MEMBER sees activity on their own tasks.
export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId")?.trim();
    const userId = searchParams.get("userId")?.trim();
    const action = searchParams.get("action")?.trim();
    const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const requestedPageSize = Number.parseInt(searchParams.get("pageSize") || "30", 10);
    const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const pageSize = Number.isFinite(requestedPageSize) ? Math.min(100, Math.max(1, requestedPageSize)) : 30;

    if (action && !ACTIONS.includes(action)) {
      return jsonError("Invalid action value", 400);
    }

    const where = {
      ...(action ? { action } : {}),
      ...(userId ? { userId } : {}),
      task: {
        ...(projectId ? { projectId } : {}),
        ...(auth.user.role === "TEAM_MEMBER" ? { assigneeId: auth.user.id } : {}),
      },
    };

    const total = await db.taskActivity.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, totalPages);

    const activities = await db.taskActivity.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, role: true } },
        task: {
          select: {
            id: true,
            title: true,
            status: true,
            project: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    });

    return jsonOk({
      data: activities,
      pagination: { page: currentPage, pageSize, total, totalPages },
    });
  } catch (error) {
    console.error("GET /api/activity error", error);
    return jsonError("Failed to fetch activity", 500);
  }
}
