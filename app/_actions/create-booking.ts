"use server"

import { Prisma } from "@prisma/client"
import { isPast } from "date-fns"
import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { MAX_UPCOMING_BOOKINGS_PER_USER } from "../_constants/booking"
import { ActionResult, actionError, actionSuccess } from "../_lib/action-result"
import { recordAudit } from "../_lib/audit"
import { authOptions } from "../_lib/auth"
import { RATE_LIMIT_MESSAGE, consumeRateLimit } from "../_lib/rate-limit"
import { checkBookingTime } from "../_lib/opening-hours"
import { db } from "../_lib/prisma"

const createBookingSchema = z.object({
  serviceId: z.string().uuid(),
  date: z.date(),
})

export const createBooking = async (params: {
  serviceId: string
  date: Date
}): Promise<ActionResult> => {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return actionError("Faça login para agendar.")
  }
  const userId = session.user.id
  if (!(await consumeRateLimit("createBooking", userId))) {
    return actionError(RATE_LIMIT_MESSAGE)
  }

  // Valida no servidor: a action pode ser chamada com qualquer valor, não só pela tela
  const parsed = createBookingSchema.safeParse(params)
  if (!parsed.success) {
    return actionError("Dados do agendamento inválidos.")
  }
  const { serviceId, date } = parsed.data

  if (isPast(date)) {
    return actionError("Não é possível agendar em uma data que já passou.")
  }

  const service = await db.barbershopService.findUnique({
    where: { id: serviceId },
    select: {
      barbershopId: true,
      barbershop: {
        select: {
          slotDuration: true,
          openingHours: {
            select: { weekday: true, opensAt: true, closesAt: true },
          },
        },
      },
    },
  })
  if (!service) {
    return actionError("Serviço não encontrado.")
  }

  const timeCheck = checkBookingTime(date, service.barbershop)
  if (timeCheck === "closed") {
    return actionError("A barbearia não abre neste dia.")
  }
  if (timeCheck === "outside-hours") {
    return actionError("Horário fora do expediente da barbearia.")
  }

  let bookingId: string | null
  try {
    bookingId = await db.$transaction(async (tx) => {
      // Trava por usuário até o fim da transação: duas reservas simultâneas
      // da mesma pessoa não conseguem passar juntas pelo limite
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`
      const upcomingBookings = await tx.booking.count({
        where: { userId, date: { gte: new Date() } },
      })
      if (upcomingBookings >= MAX_UPCOMING_BOOKINGS_PER_USER) return null
      const booking = await tx.booking.create({
        data: {
          serviceId,
          date,
          barbershopId: service.barbershopId,
          userId,
        },
      })
      return booking.id
    })
    if (!bookingId) {
      return actionError(
        `Você já tem ${MAX_UPCOMING_BOOKINGS_PER_USER} reservas futuras. Cancele uma ou aguarde um atendimento para reservar de novo.`,
      )
    }
  } catch (error) {
    // Restrição única [barbershopId, date]: alguém reservou este horário antes
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return actionError("Este horário acabou de ser reservado. Escolha outro.")
    }
    throw error
  }

  await recordAudit("booking.created", userId, bookingId)

  revalidatePath("/barbershops/[id]", "page")
  revalidatePath("/bookings")
  return actionSuccess()
}
