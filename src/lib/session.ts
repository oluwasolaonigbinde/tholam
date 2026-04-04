import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import type { JWT } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { authOptions } from "./auth";

/** JWT token narrowed to guarantee sub (user id) and role are present. */
export type AuthenticatedToken = JWT & { sub: string };

/**
 * Get the JWT from the request and narrow it to AuthenticatedToken.
 * Returns null if no token or sub is missing.
 */
export async function getAuthToken(req: NextRequest): Promise<AuthenticatedToken | null> {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token || !token.sub) return null;
  return token as AuthenticatedToken;
}

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user) throw new Error("Unauthorized");
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  if (session.user.role !== "ADMIN") throw new Error("Forbidden");
  return session;
}
