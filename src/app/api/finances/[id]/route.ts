import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role !== "ADMIN") {
    return jsonError("Unauthorized. Admin only.", 403);
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { amount, type, description, date, projectId, clientId } = body;

    if (amount !== undefined && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) {
      return jsonError("Amount must be greater than zero", 400);
    }
    if (type && type !== "INCOME" && type !== "EXPENSE") {
      return jsonError("Invalid finance type", 400);
    }

    const updated = await db.finance.update({
      where: { id },
      data: {
        ...(amount !== undefined ? { amount: parseFloat(amount) } : {}),
        ...(type ? { type } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(date ? { date: new Date(date) } : {}),
        ...(projectId !== undefined ? { projectId: projectId === "none" ? null : projectId } : {}),
        ...(clientId !== undefined ? { clientId: clientId === "none" ? null : clientId } : {}),
      },
      include: {
        project: true,
        client: true,
      },
    });

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/finances/[id] error", error);
    return jsonError("Failed to update financial record", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role !== "ADMIN") {
    return jsonError("Unauthorized. Admin only.", 403);
  }

  try {
    const { id } = await context.params;
    await db.finance.delete({ where: { id } });
    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/finances/[id] error", error);
    return jsonError("Failed to delete financial record", 500);
  }
}
