import bcrypt from "bcrypt";
import { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isEnumValue, jsonError, jsonOk, requireAuth } from "@/lib/api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden. Staff management access is required.", 403);
  }

  try {
    const { id } = await context.params;

    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phoneNumber: true,
        emailVerified: true,
        createdAt: true,
        team: { select: { id: true, name: true } },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            dueDate: true,
          },
        },
      },
    });

    if (!user) return jsonError("Team member not found", 404);

    return jsonOk({ data: user });
  } catch (error) {
    console.error("GET /api/team/[id] error", error);
    return jsonError("Failed to fetch team member", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden. Staff management access is required.", 403);
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    const name = body?.name?.trim();
    const email = body?.email?.trim()?.toLowerCase();
    const password = body?.password;
    const role = body?.role;
    const phoneNumber = body?.phoneNumber;
    const teamId = body?.teamId;

    const targetUser = await db.user.findUnique({ where: { id }, select: { role: true } });
    if (!targetUser) return jsonError("Team member not found", 404);
    if (auth.user.role === "MANAGER" && targetUser.role === Role.ADMIN) {
      return jsonError("Forbidden. Managers cannot update ADMIN users.", 403);
    }

    if (role && !isEnumValue(Role, role)) {
      return jsonError("Invalid role value", 400);
    }

    if (auth.user.role === "MANAGER" && role === "ADMIN") {
        return jsonError("Forbidden. Managers cannot assign ADMIN role.", 403);
    }

    if (password && password.length < 6) {
      return jsonError("Password must be at least 6 characters", 400);
    }

    if (email) {
      const existing = await db.user.findFirst({
        where: {
          email,
          NOT: { id },
        },
        select: { id: true },
      });

      if (existing) {
        return jsonError("Email already exists", 409);
      }
    }

    const data: {
      name?: string;
      email?: string;
      role?: (typeof Role)[keyof typeof Role];
      password?: string;
      phoneNumber?: string | null;
      teamId?: string | null;
    } = {};

    if (name) data.name = name;
    if (email) data.email = email;
    if (role) data.role = role;
    if (password) data.password = await bcrypt.hash(password, 10);
    if (phoneNumber !== undefined) data.phoneNumber = phoneNumber?.trim() || null;
    if (teamId !== undefined) data.teamId = teamId === "none" || !teamId ? null : teamId;

    const updated = await db.user.update({
      where: { id },
      data,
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

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/team/[id] error", error);
    return jsonError("Failed to update team member", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;
  if (auth.user.role !== "ADMIN" && auth.user.role !== "MANAGER") {
    return jsonError("Forbidden. Staff management access is required.", 403);
  }

  try {
    const { id } = await context.params;

    if (id === auth.user.id) {
      return jsonError("You cannot delete your own account", 400);
    }

    if (auth.user.role === "MANAGER") {
        const targetUser = await db.user.findUnique({ where: { id }, select: { role: true } });
        if (targetUser?.role === "ADMIN") {
             return jsonError("Forbidden. Managers cannot delete ADMIN users.", 403);
        }
    }

    await db.user.delete({ where: { id } });

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/team/[id] error", error);
    return jsonError("Failed to delete team member", 500);
  }
}
