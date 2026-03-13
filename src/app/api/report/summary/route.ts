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

    let dateFilter = {};
    const now = new Date();
    if (timeframe === "WEEKLY") {
      dateFilter = { gte: subDays(now, 7) };
    } else if (timeframe === "MONTHLY") {
      dateFilter = { gte: subMonths(now, 1) };
    } else if (timeframe === "YEARLY") {
      dateFilter = { gte: subYears(now, 1) };
    }

    const projectWhere = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};
    const financeWhere = Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {};

    const projects = await db.project.findMany({
      where: projectWhere,
      include: {
        tasks: {
          select: {
            id: true,
            status: true,
            priority: true,
          },
        },
      },
    });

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

    for (const project of projects) {
      for (const task of project.tasks) {
        statusBreakdown[task.status] += 1;
        priorityBreakdown[task.priority] += 1;
      }
    }

    const projectPerformance = projects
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

    const finances = await db.finance.findMany({
      where: financeWhere,
    });
    const totalIncome = finances
      .filter((f) => f.type === "INCOME")
      .reduce((sum, f) => sum + f.amount, 0);
    const totalExpense = finances
      .filter((f) => f.type === "EXPENSE")
      .reduce((sum, f) => sum + f.amount, 0);

    return jsonOk({
      data: {
        totalProjects: projects.length,
        totalTasks: projects.reduce((sum, project) => sum + project.tasks.length, 0),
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
