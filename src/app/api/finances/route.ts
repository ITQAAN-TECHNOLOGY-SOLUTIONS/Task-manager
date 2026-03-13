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

    const finances = await db.finance.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(clientId ? { clientId } : {}),
        ...(projectId ? { projectId } : {}),
      },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    });

    return jsonOk({ data: finances });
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

    if (!amount || !type) {
      return jsonError("Amount and type are required", 400);
    }

    const finance = await db.finance.create({
      data: {
        amount: parseFloat(amount),
        type,
        description,
        date: date ? new Date(date) : new Date(),
        clientId: clientId || null,
        projectId: projectId || null,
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
