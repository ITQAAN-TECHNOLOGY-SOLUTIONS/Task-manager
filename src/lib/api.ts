import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string;
};

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: message,
      ...(details ? { details } : {}),
    },
    { status },
  );
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function isEnumValue<T extends Record<string, string>>(
  enumObject: T,
  value: unknown,
): value is T[keyof T] {
  return typeof value === "string" && Object.values(enumObject).includes(value as T[keyof T]);
}

export async function requireAuth() {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;

  console.log("requireAuth - Full Session Object:", JSON.stringify(session, null, 2));

  if (!user?.id) {
    console.warn("requireAuth - Denied access: No user ID found in session");
    return {
      user: null,
      unauthorized: jsonError("Unauthorized", 401),
    };
  }

  return {
    user,
    unauthorized: null,
  };
}
