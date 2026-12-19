import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const status = searchParams.get("status")?.trim();
    const clientId = searchParams.get("clientId")?.trim();
    const assigneeId = searchParams.get("assigneeId")?.trim();

    const projects = await db.project.findMany({
      where: {
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { description: { contains: q } },
                { client: { name: { contains: q } } },
                { tasks: { some: { title: { contains: q } } } },
              ],
            }
          : {}),
        ...(status ? { status } : {}),
        ...(clientId === "none" ? { clientId: null } : clientId ? { clientId } : {}),
        ...(assigneeId === "none"
          ? { tasks: { none: { assigneeId: { not: null } } } }
          : assigneeId
            ? { tasks: { some: { assigneeId } } }
            : {}),
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            assignee: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return jsonOk({ data: projects });
  } catch (error) {
    console.error("GET /api/projects error", error);
    return jsonError("Failed to fetch projects", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden", 403);
  }

  try {
    const body = await request.json();
    const name = body?.name?.trim();
    const description = body?.description?.trim();
    const status = body?.status?.trim() || "PLANNED";
    const clientId = body?.clientId?.trim() || null;
    const budget = parseFloat(body?.budget) || 0;

    if (!name) {
      return jsonError("name is required", 400);
    }

    if (budget < 0) {
      return jsonError("Budget cannot be negative", 400);
    }

    if (clientId) {
      const client = await db.client.findUnique({
        where: { id: clientId },
        select: { id: true },
      });

      if (!client) {
        return jsonError("Invalid clientId", 400);
      }
    }

    const project = await db.project.create({
      data: {
        name,
        description,
        status,
        budget,
        clientId: clientId,
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return jsonOk({ data: project }, 201);
  } catch (error) {
    console.error("POST /api/projects error", error);
    return jsonError("Failed to create project", 500);
  }
}
