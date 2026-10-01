import bcrypt from "bcrypt";
import { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isEnumValue, jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden. Staff management access is required.", 403);
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const role = searchParams.get("role")?.trim();

    const users = await db.user.findMany({
      where: {
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
              ],
            }
          : {}),
        ...(role && isEnumValue(Role, role) ? { role } : {}),
        ...(auth.user.role === "MANAGER" ? { role: { not: "ADMIN" } } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phoneNumber: true,
        emailVerified: true,
        createdAt: true,
        team: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    return jsonOk({ data: users });
  } catch (error) {
    console.error("GET /api/team error", error);
    return jsonError("Failed to fetch team", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  // Only ADMIN and MANAGER can create team members
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden. You don't have permission to create team members.", 403);
  }

  try {
    const body = await request.json();
    const name = body?.name?.trim();
    const email = body?.email?.trim()?.toLowerCase();
    const password = body?.password;
    const phoneNumber = body?.phoneNumber?.trim() || null;
    const teamId = body?.teamId === "none" ? null : body?.teamId || null;
    let role = body?.role ?? Role.TEAM_MEMBER;

    // A MANAGER cannot create an ADMIN
    if (auth.user.role === "MANAGER" && role === Role.ADMIN) {
      role = Role.TEAM_MEMBER; 
    }

    if (!name || !email || !password) {
      return jsonError("name, email and password are required", 400);
    }

    if (password.length < 6) {
      return jsonError("Password must be at least 6 characters", 400);
    }

    if (!isEnumValue(Role, role)) {
      return jsonError("Invalid role value", 400);
    }

    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return jsonError("Email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        phoneNumber,
        teamId,
        emailVerified: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phoneNumber: true,
        emailVerified: true,
        createdAt: true,
        team: { select: { id: true, name: true } },
        _count: { select: { tasks: true } },
      },
    });

    return jsonOk({ data: user }, 201);
  } catch (error) {
    console.error("POST /api/team error", error);
    return jsonError("Failed to create team member", 500);
  }
}
