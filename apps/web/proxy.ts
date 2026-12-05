import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";

export default function proxy(request: NextRequest){

    const session = getSessionCookie(request)
    const isAuthenticated = !!session
    const pathname = request.nextUrl.pathname
    const isDashboardRoute = pathname.startsWith("/dashboard")
    const isAuthRoute = pathname.startsWith("/auth")

    if(isDashboardRoute && !isAuthenticated)
    {
        return NextResponse.redirect( new URL("/auth/login", request.url))
    }

    if(isAuthRoute && isAuthenticated)
    {
        return NextResponse.redirect(new URL("/dashboard", request.url))
    }

    return NextResponse.next()
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/auth/:path*",
    ]
}