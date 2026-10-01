import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const teams = await db.team.findMany({
      include: {
        manager: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: { members: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return jsonOk({ data: teams });
  } catch (error) {
    console.error("GET /api/teams error", error);
    return jsonError("Failed to fetch teams", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user || auth.user.role === "TEAM_MEMBER") {
    return jsonError("Only admins or managers can create teams", 403);
  }

  try {
    const body = await request.json();
    const { name, description, managerId, memberIds } = body;

    if (!name) {
      return jsonError("Team name is required", 400);
    }

    const team = await db.team.create({
      data: {
        name,
        description,
        managerId: managerId || null,
        members: memberIds ? {
          connect: memberIds.map((id: string) => ({ id })),
        } : undefined,
      },
      include: {
        manager: true,
        members: true,
      },
    });

    return jsonOk({ data: team }, 201);
  } catch (error) {
    console.error("POST /api/teams error", error);
    return jsonError("Failed to create team", 500);
  }
}
