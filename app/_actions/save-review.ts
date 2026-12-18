"use server"

import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { ActionResult, actionError, actionSuccess } from "../_lib/action-result"
import { recordAudit } from "../_lib/audit"
import { authOptions } from "../_lib/auth"
import { RATE_LIMIT_MESSAGE, consumeRateLimit } from "../_lib/rate-limit"
import { db } from "../_lib/prisma"

const saveReviewSchema = z.object({
  barbershopId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((comment) => comment || null),
})

// Cria a avaliação do usuário para a barbearia ou edita a que já existe
export const saveReview = async (params: unknown): Promise<ActionResult> => {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return actionError("Faça login para avaliar.")
  }
  if (!(await consumeRateLimit("saveReview", session.user.id))) {
    return actionError(RATE_LIMIT_MESSAGE)
  }

  const parsed = saveReviewSchema.safeParse(params)
  if (!parsed.success) {
    return actionError(
      "Avaliação inválida. Dê uma nota de 1 a 5 e use até 500 caracteres.",
    )
  }
  const { barbershopId, rating, comment } = parsed.data
  const userId = session.user.id

  const concludedBooking = await db.booking.findFirst({
    where: { userId, barbershopId, date: { lt: new Date() } },
    select: { id: true },
  })
  if (!concludedBooking) {
    return actionError("Você só pode avaliar barbearias onde já foi atendido.")
  }

  const review = await db.review.upsert({
    where: { userId_barbershopId: { userId, barbershopId } },
    create: { userId, barbershopId, rating, comment },
    update: { rating, comment },
    select: { id: true },
  })
  await recordAudit("review.saved", userId, review.id)

  // A média aparece na página da barbearia e nos cards da home e da busca
  revalidatePath("/", "layout")
  return actionSuccess()
}
