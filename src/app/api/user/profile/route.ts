import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const body = await request.json();
    const name = body?.name?.trim();
    const email = body?.email?.trim()?.toLowerCase();
    const phoneNumber = body?.phoneNumber?.trim();
    const bio = body?.bio?.trim();

    if (email && email !== auth.user.email) {
      const existingUser = await db.user.findUnique({ where: { email } });
      if (existingUser) {
        return jsonError("Email already in use", 409);
      }
    }

    const updatedUser = await db.user.update({
      where: { id: auth.user.id },
      data: {
        ...(name ? { name } : {}),
        ...(email ? { email } : {}),
        ...(phoneNumber !== undefined ? { phoneNumber } : {}),
        ...(bio !== undefined ? { bio } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        bio: true,
      },
    });

    return jsonOk({ data: updatedUser, message: "Profile updated successfully" });
  } catch (error) {
    console.error("PATCH /api/user/profile error", error);
    return jsonError("Failed to update profile", 500);
  }
}
