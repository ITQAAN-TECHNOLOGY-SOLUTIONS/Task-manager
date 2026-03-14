import { db } from "@/lib/db";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return auth.unauthorized;

  try {
    const user = await db.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phoneNumber: true,
        bio: true,
      },
    });

    if (!user) {
      return jsonError("User not found", 404);
    }

    return jsonOk({ data: user });
  } catch (error) {
    console.error("GET /api/user/me error", error);
    return jsonError("Failed to fetch user data", 500);
  }
}
