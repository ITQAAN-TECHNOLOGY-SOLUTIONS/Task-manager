import bcrypt from "bcrypt";
import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const body = await request.json();
    const currentPassword = body?.currentPassword;
    const newPassword = body?.newPassword;

    if (!currentPassword || !newPassword) {
      return jsonError("Current password and new password are required", 400);
    }

    const user = await db.user.findUnique({
      where: { id: auth.user.id },
    });

    if (!user) {
      return jsonError("User not found", 404);
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return jsonError("Current password is incorrect", 401);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.user.update({
      where: { id: auth.user.id },
      data: {
        password: hashedPassword,
      },
    });

    return jsonOk({ message: "Password updated successfully" });
  } catch (error) {
    console.error("PATCH /api/user/password error", error);
    return jsonError("Failed to update password", 500);
  }
}
