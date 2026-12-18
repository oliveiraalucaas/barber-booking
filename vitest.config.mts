import { defineConfig } from "vitest/config"

// Simula o servidor em produção (a Vercel roda em UTC), para garantir que
// as regras de horário não dependem do fuso da máquina
process.env.TZ = "UTC"

// Os testes usam um banco separado, que é apagado a cada execução.
// Definido aqui para valer no setup global e nos testes; o Prisma não
// sobrescreve variáveis que já existem com as do .env.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:password@localhost:5432/barber_booking_test?schema=public"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: "./tests/global-setup.ts",
    // Os testes de integração compartilham o mesmo banco
    fileParallelism: false,
  },
})
