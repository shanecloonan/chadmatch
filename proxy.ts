import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Next.js 16 renamed middleware.ts to proxy.ts. A middleware.ts file next to
// this one fails the build. Confirmation routes stay public: no auth redirect,
// and no cookie refresh that could race the PKCE code verifier.
function isPublicConfirmationPath(pathname: string) {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return path === "/auth/callback" || path === "/auth/confirmed";
}

function withDocumentHeaders(response: NextResponse, accept: string | null) {
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  if ((accept ?? "").includes("text/html")) {
    response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
  }
  return response;
}

export async function proxy(request: NextRequest) {
  if (isPublicConfirmationPath(request.nextUrl.pathname)) {
    return withDocumentHeaders(NextResponse.next(), request.headers.get("accept"));
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  await supabase.auth.getUser();
  return withDocumentHeaders(response, request.headers.get("accept"));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
