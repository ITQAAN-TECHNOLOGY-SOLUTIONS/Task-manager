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
    const type = searchParams.get("type"); // INCOME or EXPENSE
    const clientId = searchParams.get("clientId");
    const projectId = searchParams.get("projectId");
    const q = searchParams.get("q")?.trim();
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const requestedPageSize = Number.parseInt(searchParams.get("pageSize") || "10", 10);
    const pageSize = Math.min(100, Math.max(1, requestedPageSize || 10));
    const requestedSafePage = Math.max(1, requestedPage || 1);

    if (type && type !== "INCOME" && type !== "EXPENSE") {
      return jsonError("Invalid finance type", 400);
    }

    const where = {
      ...(type ? { type } : {}),
      ...(clientId === "none" ? { clientId: null } : clientId ? { clientId } : {}),
      ...(projectId === "none" ? { projectId: null } : projectId ? { projectId } : {}),
      ...(q
        ? {
            OR: [
              { description: { contains: q } },
              { project: { name: { contains: q } } },
              { client: { name: { contains: q } } },
            ],
          }
        : {}),
      ...(dateFrom || dateTo
        ? {
            date: {
              ...(dateFrom ? { gte: new Date(`${dateFrom}T00:00:00`) } : {}),
              ...(dateTo ? { lte: new Date(`${dateTo}T23:59:59.999`) } : {}),
            },
          }
        : {}),
    };

    const [total, incomeAggregate, expenseAggregate] = await Promise.all([
      db.finance.count({ where }),
      db.finance.aggregate({ where: { ...where, type: "INCOME" }, _sum: { amount: true } }),
      db.finance.aggregate({ where: { ...where, type: "EXPENSE" }, _sum: { amount: true } }),
    ]);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedSafePage, totalPages);

    const finances = await db.finance.findMany({
      where,
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const income = incomeAggregate._sum.amount || 0;
    const expense = expenseAggregate._sum.amount || 0;
    return jsonOk({
      data: finances,
      summary: { income, expense, net: income - expense },
      pagination: { page, pageSize, total, totalPages },
    });
  } catch (error) {
    console.error("GET /api/finances error", error);
    return jsonError("Failed to fetch finances", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role !== "ADMIN") {
    return jsonError("Only admins can manage finances", 403);
  }

  try {
    const body = await request.json();
    const { amount, type, description, date, clientId, projectId } = body;

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !["INCOME", "EXPENSE"].includes(type)) {
      return jsonError("Amount and type are required", 400);
    }

    const normalizedClientId = clientId === "none" ? null : clientId || null;
    const normalizedProjectId = projectId === "none" ? null : projectId || null;

    const finance = await db.finance.create({
      data: {
        amount: numericAmount,
        type,
        description,
        date: date ? new Date(date) : new Date(),
        clientId: normalizedClientId,
        projectId: normalizedProjectId,
      },
      include: {
        client: true,
        project: true,
      },
    });

    return jsonOk({ data: finance }, 201);
  } catch (error) {
    console.error("POST /api/finances error", error);
    return jsonError("Failed to create finance record", 500);
  }
}
