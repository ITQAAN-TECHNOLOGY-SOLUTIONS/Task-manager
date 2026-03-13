import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role !== "ADMIN") {
    return jsonError("Only admins can update departments", 403);
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, description, managerId } = body;

    const updated = await db.team.update({
      where: { id },
      data: {
        name: name || undefined,
        description: description ?? undefined,
        managerId: managerId === "none" ? null : managerId || undefined,
      },
    });

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/teams/[id] error", error);
    return jsonError("Failed to update department", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role !== "ADMIN") {
    return jsonError("Only admins can delete departments", 403);
  }

  try {
    const { id } = await context.params;

    await db.team.delete({ where: { id } });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/teams/[id] error", error);
    return jsonError("Failed to delete department", 500);
  }
}
