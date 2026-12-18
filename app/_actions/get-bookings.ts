"use server"

import { addDays } from "date-fns"
import { z } from "zod"
import { db } from "../_lib/prisma"

const getBookingsSchema = z.object({
  barbershopId: z.string().uuid(),
  // Início do dia escolhido no calendário (meia-noite no fuso do usuário)
  date: z.date(),
})

// Horários já ocupados de uma barbearia em um dia.
// Devolve só as datas: quem consulta a disponibilidade não deve ver dados de outros clientes.
export const getBookings = async (params: {
  barbershopId: string
  date: Date
}) => {
  const parsed = getBookingsSchema.safeParse(params)
  if (!parsed.success) return []
  const { barbershopId, date } = parsed.data

  return db.booking.findMany({
    where: {
      barbershopId,
      date: {
        gte: date,
        lt: addDays(date, 1),
      },
    },
    select: { date: true },
  })
}
