// Cabeçalhos de segurança enviados em todas as respostas.
// A Content-Security-Policy completa (com nonce nos scripts) fica no middleware.ts.
const securityHeaders = [
  // Impede que o site seja embutido em iframes de outros domínios (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  // O navegador não tenta adivinhar o tipo dos arquivos
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Outros sites recebem só o domínio de origem, nunca o caminho completo
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Recursos do navegador que o app não usa ficam desligados
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // Isola a janela do app de popups e páginas de outros domínios
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Não anuncia a tecnologia do servidor (X-Powered-By: Next.js)
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
      },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
