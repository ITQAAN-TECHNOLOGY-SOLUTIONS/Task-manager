import { Priority, Role, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { endOfDay, startOfDay, subDays } from "date-fns";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const now = new Date();
    const activityStart = startOfDay(subDays(now, 6));
    const activityEnd = endOfDay(now);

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
      overdueTaskList,
      priorityGroups,
      activityTasks,
    ] = await Promise.all([
      db.project.count(),
      db.task.count(),
      db.client.count(),
      db.user.count({ where: { role: { not: Role.ADMIN } } }),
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
        orderBy: { updatedAt: "desc" },
      }),
      db.task.findMany({
        take: 5,
        where: {
          dueDate: { lt: now },
          NOT: { status: Status.COMPLETED },
        },
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true, email: true, role: true } },
        },
        orderBy: { dueDate: "asc" },
      }),
      db.task.groupBy({
        by: ["priority"],
        _count: { _all: true },
      }),
      db.task.findMany({
        where: {
          OR: [
            { createdAt: { gte: activityStart } },
            { dueDate: { gte: activityStart, lte: activityEnd } },
          ],
        },
        select: { createdAt: true, dueDate: true },
      }),
    ]);

    const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const priorityBreakdown = priorityGroups.reduce(
      (breakdown, group) => ({ ...breakdown, [group.priority]: group._count._all }),
      {
        [Priority.LOW]: 0,
        [Priority.MEDIUM]: 0,
        [Priority.HIGH]: 0,
        [Priority.CRITICAL]: 0,
      },
    );

    const dailyActivity = Array.from({ length: 7 }, (_, index) => {
      const date = subDays(now, 6 - index);
      const dayStart = startOfDay(date);
      const dayEnd = endOfDay(date);

      return {
        date: date.toISOString(),
        label: date.toLocaleDateString("en-US", { weekday: "short" }),
        created: activityTasks.filter(
          (task) => task.createdAt >= dayStart && task.createdAt <= dayEnd,
        ).length,
        due: activityTasks.filter(
          (task) => task.dueDate && task.dueDate >= dayStart && task.dueDate <= dayEnd,
        ).length,
      };
    });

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
        priorityBreakdown,
        dailyActivity,
        recentTasks,
        overdueTasks: overdueTaskList,
      },
    });
  } catch (error) {
    console.error("GET /api/dashboard/stats error", error);
    return jsonError("Failed to load dashboard stats", 500);
  }
}
