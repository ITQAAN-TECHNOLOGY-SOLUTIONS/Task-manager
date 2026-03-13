import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  if (auth.user.role !== "ADMIN") {
    return jsonError("Access denied. Admin only.", 403);
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();

    const clients = await db.client.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
            ],
          }
        : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        _count: {
          select: {
            projects: true,
          },
        },
      },
    });

    return jsonOk({ data: clients });
  } catch (error) {
    console.error("GET /api/clients error", error);
    return jsonError("Failed to fetch clients", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  if (auth.user.role !== "ADMIN") {
    return jsonError("Access denied. Admin only.", 403);
  }

  try {
    const body = await request.json();
    const name = body?.name?.trim();
    const email = body?.email?.trim()?.toLowerCase();
    const phone = body?.phone?.trim();
    const address = body?.address?.trim();

    if (!name || !email) {
      return jsonError("name and email are required", 400);
    }

    const client = await db.client.create({
      data: {
        name,
        email,
        phone,
        address,
      },
    });

    return jsonOk({ data: client }, 201);
  } catch (error) {
    console.error("POST /api/clients error", error);
    return jsonError("Failed to create client", 500);
  }
}
