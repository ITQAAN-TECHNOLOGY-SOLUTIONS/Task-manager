import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const memberInclude = {
  user: { select: { id: true, name: true, email: true, role: true } },
} as const;

function cleanRole(value: unknown) {
  const role = typeof value === "string" ? value.trim() : "";
  return role.slice(0, 60);
}

async function requireManager() {
  const auth = await requireAuth();
  if (!auth.user) return { error: auth.unauthorized };
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return { error: jsonError("Forbidden. Only ADMIN or MANAGER can manage project members.", 403) };
  }
  return { user: auth.user };
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const { id } = await context.params;
    const members = await db.projectMember.findMany({
      where: { projectId: id },
      include: memberInclude,
      orderBy: { createdAt: "asc" },
    });
    return jsonOk({ data: members });
  } catch (error) {
    console.error("GET /api/projects/[id]/members error", error);
    return jsonError("Failed to fetch project members", 500);
  }
}

// Add a person to the project (or update their role if already a member).
export async function POST(request: Request, context: RouteContext) {
  const auth = await requireManager();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
    const role = cleanRole(body?.role);

    if (!userId) return jsonError("userId is required", 400);
    if (!role) return jsonError("role is required", 400);

    const [project, user] = await Promise.all([
      db.project.findUnique({ where: { id }, select: { id: true } }),
      db.user.findUnique({ where: { id: userId }, select: { id: true } }),
    ]);
    if (!project) return jsonError("Project not found", 404);
    if (!user) return jsonError("Invalid userId", 400);

    const member = await db.projectMember.upsert({
      where: { projectId_userId: { projectId: id, userId } },
      create: { projectId: id, userId, role },
      update: { role },
      include: memberInclude,
    });

    return jsonOk({ data: member }, 201);
  } catch (error) {
    console.error("POST /api/projects/[id]/members error", error);
    return jsonError("Failed to add project member", 500);
  }
}

// Change a member's role.
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireManager();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
    const role = cleanRole(body?.role);

    if (!userId) return jsonError("userId is required", 400);
    if (!role) return jsonError("role is required", 400);

    const existing = await db.projectMember.findUnique({
      where: { projectId_userId: { projectId: id, userId } },
      select: { id: true },
    });
    if (!existing) return jsonError("This person is not a member of the project", 404);

    const member = await db.projectMember.update({
      where: { id: existing.id },
      data: { role },
      include: memberInclude,
    });

    return jsonOk({ data: member });
  } catch (error) {
    console.error("PATCH /api/projects/[id]/members error", error);
    return jsonError("Failed to update project member", 500);
  }
}

// Remove a person from the project: DELETE /api/projects/:id/members?userId=...
export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireManager();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const userId = new URL(request.url).searchParams.get("userId")?.trim();
    if (!userId) return jsonError("userId is required", 400);

    const result = await db.projectMember.deleteMany({ where: { projectId: id, userId } });
    if (result.count === 0) return jsonError("This person is not a member of the project", 404);

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id]/members error", error);
    return jsonError("Failed to remove project member", 500);
  }
}
