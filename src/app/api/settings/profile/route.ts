import bcrypt from "bcrypt";
import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const profile = await db.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    if (!profile) return jsonError("User not found", 404);

    return jsonOk({ data: profile });
  } catch (error) {
    console.error("GET /api/settings/profile error", error);
    return jsonError("Failed to fetch profile", 500);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const body = await request.json();
    const name = body?.name?.trim();
    const email = body?.email?.trim()?.toLowerCase();
    const password = body?.password;

    if (!name && !email && !password) {
      return jsonError("No update fields were provided", 400);
    }

    if (email) {
      const existing = await db.user.findFirst({
        where: {
          email,
          NOT: { id: auth.user.id },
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
      password?: string;
    } = {};

    if (name) data.name = name;
    if (email) data.email = email;
    if (password) data.password = await bcrypt.hash(password, 10);

    const updated = await db.user.update({
      where: { id: auth.user.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return jsonOk({ data: updated });
  } catch (error) {
    console.error("PATCH /api/settings/profile error", error);
    return jsonError("Failed to update profile", 500);
  }
}
