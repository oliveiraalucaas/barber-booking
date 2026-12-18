"use server"

import { isPast } from "date-fns"
import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { ActionResult, actionError, actionSuccess } from "../_lib/action-result"
import { recordAudit } from "../_lib/audit"
import { authOptions } from "../_lib/auth"
import { RATE_LIMIT_MESSAGE, consumeRateLimit } from "../_lib/rate-limit"
import {
  CANCELLATION_NOTICE_MESSAGE,
  canCancelBooking,
} from "../_lib/cancellation"
import { db } from "../_lib/prisma"

export const deleteBooking = async (
  bookingId: string,
): Promise<ActionResult> => {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return actionError("Faça login para cancelar a reserva.")
  }
  if (!(await consumeRateLimit("deleteBooking", session.user.id))) {
    return actionError(RATE_LIMIT_MESSAGE)
  }

  const booking = await db.booking.findUnique({
    where: { id: String(bookingId) },
    select: { userId: true, date: true },
  })

  // Mesma resposta para "não existe" e "é de outro usuário",
  // para não revelar quais ids de agendamento existem
  if (!booking || booking.userId !== session.user.id) {
    return actionError("Reserva não encontrada.")
  }
  if (isPast(booking.date)) {
    return actionError("Não é possível cancelar uma reserva que já passou.")
  }
  if (!canCancelBooking(booking.date)) {
    return actionError(CANCELLATION_NOTICE_MESSAGE)
  }

  await db.booking.delete({ where: { id: String(bookingId) } })
  await recordAudit("booking.cancelled", session.user.id, String(bookingId))

  revalidatePath("/bookings")
  revalidatePath("/barbershops/[id]", "page")
  return actionSuccess()
}
