import { Priority, Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { subDays, subMonths, subYears } from "date-fns";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get("timeframe") || "YEARLY";

    if (!["WEEKLY", "MONTHLY", "YEARLY", "ALL"].includes(timeframe)) {
      return jsonError("Invalid report timeframe", 400);
    }

    let dateFilter = {};
    const now = new Date();
    if (timeframe === "WEEKLY") {
      dateFilter = { gte: subDays(now, 7) };
    } else if (timeframe === "MONTHLY") {
      dateFilter = { gte: subMonths(now, 1) };
    } else if (timeframe === "YEARLY") {
      dateFilter = { gte: subYears(now, 1) };
    }

    const hasDateFilter = Object.keys(dateFilter).length > 0;
    const projectWhere = hasDateFilter ? { createdAt: dateFilter } : {};
    const taskWhere = hasDateFilter ? { createdAt: dateFilter } : {};
    const financeWhere = hasDateFilter ? { date: dateFilter } : {};

    const [totalProjects, tasks, performanceProjects, finances, totalClients, totalStaff] =
      await Promise.all([
        db.project.count({ where: projectWhere }),
        db.task.findMany({
          where: taskWhere,
          select: {
            status: true,
            priority: true,
            dueDate: true,
          },
        }),
        db.project.findMany({
          where: hasDateFilter ? { tasks: { some: taskWhere } } : {},
          select: {
            id: true,
            name: true,
            tasks: {
              where: taskWhere,
              select: { status: true },
            },
          },
        }),
        db.finance.findMany({ where: financeWhere, select: { amount: true, type: true } }),
        db.client.count({ where: hasDateFilter ? { createdAt: dateFilter } : {} }),
        db.user.count({
          where: {
            role: { not: "ADMIN" },
            ...(hasDateFilter ? { createdAt: dateFilter } : {}),
          },
        }),
      ]);

    const statusBreakdown = {
      [Status.PENDING]: 0,
      [Status.IN_PROGRESS]: 0,
      [Status.COMPLETED]: 0,
    };

    const priorityBreakdown = {
      [Priority.LOW]: 0,
      [Priority.MEDIUM]: 0,
      [Priority.HIGH]: 0,
      [Priority.CRITICAL]: 0,
    };

    for (const task of tasks) {
      statusBreakdown[task.status] += 1;
      priorityBreakdown[task.priority] += 1;
    }

    const projectPerformance = performanceProjects
      .map((project) => {
        const total = project.tasks.length;
        const completed = project.tasks.filter((task) => task.status === Status.COMPLETED).length;
        const progress = total ? Math.round((completed / total) * 100) : 0;

        return {
          id: project.id,
          name: project.name,
          totalTasks: total,
          completedTasks: completed,
          progress,
        };
      })
      .sort((a, b) => b.progress - a.progress);

    const totalIncome = finances
      .filter((f) => f.type === "INCOME")
      .reduce((sum, f) => sum + f.amount, 0);
    const totalExpense = finances
      .filter((f) => f.type === "EXPENSE")
      .reduce((sum, f) => sum + f.amount, 0);

    return jsonOk({
      data: {
        totalProjects,
        totalTasks: tasks.length,
        totalClients,
        totalStaff,
        overdueTasks: tasks.filter(
          (task) => task.status !== Status.COMPLETED && task.dueDate && task.dueDate < now,
        ).length,
        completionRate: tasks.length
          ? Math.round((statusBreakdown[Status.COMPLETED] / tasks.length) * 100)
          : 0,
        statusBreakdown,
        priorityBreakdown,
        projectPerformance,
        finance: {
          totalIncome,
          totalExpense,
          netProfit: totalIncome - totalExpense,
        },
      },
    });
  } catch (error) {
    console.error("GET /api/report/summary error", error);
    return jsonError("Failed to load report summary", 500);
  }
}
