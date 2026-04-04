import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkLoginRateLimit, recordLoginAttempt } from "@/lib/rate-limit";

const protectedApiPrefixes = ["/api/customers", "/api/guarantors", "/api/loans", "/api/upload", "/api/uploads", "/api/staff", "/api/payments"];
const isProtectedApi = (path: string) =>
  protectedApiPrefixes.some((p) => path === p || path.startsWith(p + "/"));

export async function middleware(req: NextRequest) {
  // Rate limit login attempts (POST to /api/auth)
  if (req.method === "POST" && req.nextUrl.pathname.startsWith("/api/auth")) {
    const { allowed, retryAfter } = checkLoginRateLimit(req);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Try again later." },
        { status: 429, headers: retryAfter ? { "Retry-After": String(retryAfter) } : {} }
      );
    }
    recordLoginAttempt(req);
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const isAuth = !!token;

  if (isProtectedApi(req.nextUrl.pathname)) {
    if (!isAuth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.next();
  }

  if (req.nextUrl.pathname.startsWith("/dashboard")) {
    if (!isAuth) {
      const loginUrl = new URL("/login", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/auth/:path*",
    "/api/customers/:path*",
    "/api/guarantors/:path*",
    "/api/loans/:path*",
    "/api/upload",
    "/api/uploads/:path*",
    "/api/staff",
    "/api/payments/:path*",
  ],
};
