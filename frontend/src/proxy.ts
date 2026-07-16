import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";

const PROTECTED_ROUTES = [
  "/dashboard",
  "/history",
  "/profile",
  "/admin",
  "/workspace",
  "/api",
];

const rateLimitStore = new Map<
  string,
  { count: number; resetTime: number }
>();

function checkRateLimit(
  identifier: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(identifier);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    });
    return true;
  }

  if (record.count >= maxRequests) {
    return false;
  }

  record.count += 1;
  rateLimitStore.set(identifier, record);

  return true;
}

// Build the connect-src directive.
// In development we allow the Rust backend directly for SSE streaming.
// In production NEXT_PUBLIC_BACKEND_URL should be an https:// URL.
function buildConnectSrc(): string {
  const rustBackend = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:9080";
  // Always include 'self' (BFF calls). Add the Rust backend only for SSE.
  const origins = new Set(["'self'", rustBackend]);
  return Array.from(origins).join(" ");
}

function addSecurityHeaders(response: NextResponse) {
  response.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      `connect-src ${buildConnectSrc()}`,
      "frame-ancestors 'none'",
    ].join("; ")
  );

  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload"
  );

  response.headers.set("X-Frame-Options", "DENY");

  response.headers.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  response.headers.set(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );

  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  return response;
}


export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const ip =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "unknown";


  console.log(
    `[Proxy Debug] ${request.method} ${pathname}`
  );


  const response = NextResponse.next();

  addSecurityHeaders(response);


  // Skip assets and auth endpoints
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.includes(".")
  ) {
    return response;
  }


  // API rate limiting
  if (pathname.startsWith("/api")) {
    const allowed = checkRateLimit(
      `api:${ip}`,
      100,
      60 * 1000
    );

    if (!allowed) {
      return NextResponse.json(
        {
          error: "Too many requests. Please try again later.",
        },
        {
          status: 429,
        }
      );
    }
  }


  const isProtected = PROTECTED_ROUTES.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`)
  );


  if (!isProtected) {
    return response;
  }


  const session = await getSession(request);

  console.log(
    `[Proxy Debug] Protected path=${pathname}, session=${!!session}`
  );


  if (!session || !session.user) {
    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }


  return response;
}


export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
