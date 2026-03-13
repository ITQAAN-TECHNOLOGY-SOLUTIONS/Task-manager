import { Priority, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const now = new Date();

    const [
      totalProjects,
      totalTasks,
      totalClients,
      totalTeam,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      highPriorityTasks,
      overdueTasks,
      recentTasks,
    ] = await Promise.all([
      db.project.count(),
      db.task.count(),
      db.client.count(),
      db.user.count(),
      db.task.count({ where: { status: Status.COMPLETED } }),
      db.task.count({ where: { status: Status.IN_PROGRESS } }),
      db.task.count({ where: { status: Status.PENDING } }),
      db.task.count({
        where: {
          OR: [{ priority: Priority.HIGH }, { priority: Priority.CRITICAL }],
        },
      }),
      db.task.count({
        where: {
          dueDate: { lt: now },
          NOT: { status: Status.COMPLETED },
        },
      }),
      db.task.findMany({
        take: 5,
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: [{ dueDate: "asc" }, { title: "asc" }],
      }),
    ]);

    const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return jsonOk({
      data: {
        counts: {
          totalProjects,
          totalTasks,
          totalClients,
          totalTeam,
        },
        taskStatus: {
          completed: completedTasks,
          inProgress: inProgressTasks,
          pending: pendingTasks,
          overdue: overdueTasks,
          highPriority: highPriorityTasks,
          completionRate,
        },
        recentTasks,
      },
    });
  } catch (error) {
    console.error("GET /api/dashboard/stats error", error);
    return jsonError("Failed to load dashboard stats", 500);
  }
}
