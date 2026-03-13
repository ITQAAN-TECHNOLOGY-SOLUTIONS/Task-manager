import { Status } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const [activeProjects, totalProjects, totalTasks, completedTasks, openTasks, team] = await Promise.all([
      db.project.count({ where: { status: "Active" } }),
      db.project.count(),
      db.task.count(),
      db.task.count({ where: { status: Status.COMPLETED } }),
      db.task.count({
        where: {
          OR: [{ status: Status.PENDING }, { status: Status.IN_PROGRESS }],
        },
      }),
      db.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          _count: {
            select: {
              tasks: true,
            },
          },
        },
      }),
    ]);

    const productivityRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return jsonOk({
      data: {
        totals: {
          activeProjects,
          totalProjects,
          totalTasks,
          completedTasks,
          openTasks,
        },
        productivityRate,
        teamWorkload: team.map((member) => ({
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
          assignedTasks: member._count.tasks,
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/finance/summary error", error);
    return jsonError("Failed to load finance summary", 500);
  }
}
