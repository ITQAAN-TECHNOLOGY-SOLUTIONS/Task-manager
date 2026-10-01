import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Access denied.", 403);
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const projectState = searchParams.get("projectState")?.trim();
    const requestedPage = Number.parseInt(searchParams.get("page") || "0", 10);
    const requestedPageSize = Number.parseInt(searchParams.get("pageSize") || "10", 10);
    const shouldPaginate = requestedPage > 0;
    const pageSize = Math.min(100, Math.max(1, requestedPageSize || 10));

    const where = {
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
              { address: { contains: q } },
            ],
          }
        : {}),
      ...(projectState === "WITH_PROJECTS"
        ? { projects: { some: {} } }
        : projectState === "NO_PROJECTS"
          ? { projects: { none: {} } }
          : {}),
    };

    const total = await db.client.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = shouldPaginate ? Math.min(requestedPage, totalPages) : 1;

    const clients = await db.client.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        createdAt: true,
        _count: {
          select: {
            projects: true,
            finances: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      ...(shouldPaginate ? { skip: (page - 1) * pageSize, take: pageSize } : {}),
    });

    return jsonOk({
      data: clients,
      pagination: { page, pageSize: shouldPaginate ? pageSize : Math.max(total, 1), total, totalPages: shouldPaginate ? totalPages : 1 },
    });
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

    const existing = await db.client.findUnique({ where: { email }, select: { id: true } });
    if (existing) return jsonError("A client with this email already exists", 409);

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
