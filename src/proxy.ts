import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Primera barrera, solo optimista: si no hay cookie de sesión, manda al
 * login sin cargar la página. No valida la sesión (eso se hace en el
 * servidor con src/lib/sesion.ts), solo evita un viaje inútil.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const login = new URL("/ingresar", request.url);
    login.searchParams.set(
      "desde",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/panel/:path*"] };
