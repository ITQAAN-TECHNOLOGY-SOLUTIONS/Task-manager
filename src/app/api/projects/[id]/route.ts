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
    const project = await db.project.findUnique({
      where: { id },
      include: {
        client: true,
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        tasks: {
          include: {
            assignee: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
              },
            },
          },
        },
      },
    });

    if (!project) return jsonError("Project not found", 404);

    return jsonOk({ data: project });
  } catch (error) {
    console.error("GET /api/projects/[id] error", error);
    return jsonError("Failed to fetch project", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden", 403);
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    const data: {
      name?: string;
      description?: string | null;
      status?: string;
      clientId?: string | null;
      budget?: number;
    } = {};

    if (body?.name) data.name = body.name.trim();
    if (Object.prototype.hasOwnProperty.call(body, "description")) {
      data.description = body.description ? String(body.description).trim() : null;
    }
    if (body?.status) data.status = String(body.status).trim();
    if (Object.prototype.hasOwnProperty.call(body, "budget")) {
      const budget = Number(body.budget);
      if (!Number.isFinite(budget) || budget < 0) {
        return jsonError("Budget must be a positive number", 400);
      }
      data.budget = budget;
    }

    if (Object.prototype.hasOwnProperty.call(body, "clientId")) {
      const nextClientId = body.clientId ? String(body.clientId).trim() : null;
      if (nextClientId) {
        const client = await db.client.findUnique({
          where: { id: nextClientId },
          select: { id: true },
        });

        if (!client) return jsonError("Invalid clientId", 400);
      }
      data.clientId = nextClientId;
    }

    const updated = await db.project.update({
      where: { id },
      data,
      include: {
        client: true,
      },
    });

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/projects/[id] error", error);
    return jsonError("Failed to update project", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden", 403);
  }

  try {
    const { id } = await context.params;

    await db.$transaction(async (tx) => {
      await tx.task.deleteMany({ where: { projectId: id } });
      await tx.project.delete({ where: { id } });
    });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error", error);
    return jsonError("Failed to delete project", 500);
  }
}
