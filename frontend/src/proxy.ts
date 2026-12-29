import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ACCESS_TOKEN_COOKIE = "access_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasAccess = Boolean(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
  const hasRefresh = Boolean(request.cookies.get(REFRESH_TOKEN_COOKIE)?.value);
  const isAuthenticated = hasAccess || hasRefresh;

  if (pathname.startsWith("/dashboard") && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/routes") && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (
    (pathname === "/marshrutebi" || pathname.startsWith("/marshrutebi/")) &&
    !isAuthenticated
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/profile") && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (
    (pathname === "/chemi-marshrutebi" ||
      pathname.startsWith("/chemi-marshrutebi/")) &&
    !isAuthenticated
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/mistake-notes") && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAssistantPath =
    pathname === "/asistenti" ||
    pathname.startsWith("/asistenti/") ||
    pathname === "/ai" ||
    pathname.startsWith("/ai/");

  if (isAssistantPath && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    const nextPath =
      pathname === "/ai" || pathname.startsWith("/ai/")
        ? `/asistenti${pathname.slice(3)}`
        : pathname;
    loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/practice") && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/my-practices") && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin") && !isAuthenticated) {
    if (pathname.startsWith("/admin/setup")) {
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/about",
    "/about/:path*",
    "/marshrutebi",
    "/marshrutebi/:path*",
    "/chemi-marshrutebi",
    "/chemi-marshrutebi/:path*",
    "/dashboard/:path*",
    "/routes/:path*",
    "/profile/:path*",
    "/mistake-notes/:path*",
    "/practice/:path*",
    "/my-practices/:path*",
    "/admin",
    "/admin/:path*",
    "/asistenti",
    "/asistenti/:path*",
    "/ai",
    "/ai/:path*",
  ],
};