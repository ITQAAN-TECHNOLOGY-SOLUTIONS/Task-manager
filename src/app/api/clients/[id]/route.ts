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
    const client = await db.client.findUnique({
      where: { id },
      include: {
        projects: {
          include: {
            _count: {
              select: {
                tasks: true,
              },
            },
          },
        },
      },
    });

    if (!client) return jsonError("Client not found", 404);

    return jsonOk({ data: client });
  } catch (error) {
    console.error("GET /api/clients/[id] error", error);
    return jsonError("Failed to fetch client", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN") return jsonError("Forbidden", 403);

  try {
    const { id } = await context.params;
    const body = await request.json();
    const name = body?.name?.trim();
    const email = body?.email?.trim()?.toLowerCase();
    const phone = body?.phone;
    const address = body?.address;

    if (email) {
      const existing = await db.client.findFirst({ where: { email, NOT: { id } }, select: { id: true } });
      if (existing) return jsonError("A client with this email already exists", 409);
    }

    const updated = await db.client.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(email ? { email } : {}),
        ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
        ...(address !== undefined ? { address: address?.trim() || null } : {}),
      },
    });

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/clients/[id] error", error);
    return jsonError("Failed to update client", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN") return jsonError("Forbidden", 403);

  try {
    const { id } = await context.params;

    const linked = await db.client.findUnique({
      where: { id },
      select: { _count: { select: { projects: true, finances: true } } },
    });
    if (!linked) return jsonError("Client not found", 404);
    if (linked._count.projects || linked._count.finances) {
      return jsonError("Remove this client from linked projects and finance records before deleting", 409);
    }

    await db.client.delete({ where: { id } });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/clients/[id] error", error);
    return jsonError("Failed to delete client", 500);
  }
}
