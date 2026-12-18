import { NextRequest, NextResponse } from "next/server"

// Content-Security-Policy com nonce: o navegador só executa scripts que
// carregam o nonce gerado nesta requisição. Um script injetado na página
// (por exemplo, por uma falha de XSS) não tem o nonce e é bloqueado.
// O Next lê o nonce do cabeçalho da requisição e o aplica nos próprios scripts.
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID())
  const isDev = process.env.NODE_ENV === "development"

  const csp = [
    "default-src 'self'",
    // 'strict-dynamic': scripts carregados por um script confiável também valem
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Os componentes de UI (Radix, sonner) aplicam estilos inline
    "style-src 'self' 'unsafe-inline'",
    // Fotos do Google (avatares) e imagens das barbearias
    "img-src 'self' blob: data: https://lh3.googleusercontent.com https://utfs.io",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ")

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  matcher: [
    {
      // Páginas; arquivos estáticos e rotas de API não precisam de CSP
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
