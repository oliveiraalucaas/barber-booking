"use server"

import { Prisma } from "@prisma/client"
import { isPast } from "date-fns"
import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { ActionResult, actionError, actionSuccess } from "../_lib/action-result"
import { authOptions } from "../_lib/auth"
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

  try {
    await db.booking.create({
      data: {
        serviceId,
        date,
        barbershopId: service.barbershopId,
        userId: session.user.id,
      },
    })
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

  revalidatePath("/barbershops/[id]", "page")
  revalidatePath("/bookings")
  return actionSuccess()
}
