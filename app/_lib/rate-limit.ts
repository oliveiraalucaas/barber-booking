import "server-only"

import { recordAudit } from "./audit"
import { db } from "./prisma"

// Limite de chamadas por usuário em cada ação que altera dados
export const RATE_LIMITS = {
  createBooking: { limit: 10, windowSeconds: 60 },
  deleteBooking: { limit: 10, windowSeconds: 60 },
  saveReview: { limit: 10, windowSeconds: 60 },
  deleteAccount: { limit: 3, windowSeconds: 60 },
} as const

export type RateLimitedAction = keyof typeof RATE_LIMITS

export const RATE_LIMIT_MESSAGE =
  "Muitas tentativas em pouco tempo. Aguarde um minuto e tente de novo."

// Janela fixa guardada no Postgres: funciona com várias instâncias
// serverless, que não compartilham memória entre si.
// Devolve true se a chamada está dentro do limite.
export const consumeRateLimit = async (
  action: RateLimitedAction,
  identifier: string,
): Promise<boolean> => {
  const { limit, windowSeconds } = RATE_LIMITS[action]
  const windowMs = windowSeconds * 1000
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs)
  const key = `${action}:${identifier}`

  // Incremento atômico: duas chamadas simultâneas nunca leem o mesmo valor
  const [{ count }] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count")
    VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key", "windowStart")
    DO UPDATE SET "count" = "RateLimit"."count" + 1
    RETURNING "count"`

  // Limpeza ocasional das janelas antigas
  if (Math.random() < 0.01) {
    await db.rateLimit.deleteMany({
      where: {
        windowStart: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    })
  }

  // Registra só a primeira recusa de cada janela, para um ataque não lotar o registro
  if (count === limit + 1)
    await recordAudit("rate_limit.exceeded", identifier, action)

  return count <= limit
}
