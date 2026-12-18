import { execSync } from "node:child_process"

// Recria o banco de testes do zero e aplica as migrations antes dos testes
export default function setup() {
  const url = process.env.DATABASE_URL ?? ""

  // Proteção: nunca apagar um banco que não seja de testes
  if (!/test/i.test(new URL(url).pathname)) {
    throw new Error(
      `Os testes só rodam em um banco com "test" no nome. Recebido: ${new URL(url).pathname}`,
    )
  }

  execSync("npx prisma migrate reset --force --skip-seed --skip-generate", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  })
}
