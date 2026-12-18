import "server-only"

import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
import { bookingWithServiceInclude, serializeBooking } from "../_lib/serialize"

// Agendamentos do usuário logado que ainda vão acontecer
export const getConfirmedBookings = async () => {
  const session = await getServerSession(authOptions)
  if (!session?.user) return []
  const bookings = await db.booking.findMany({
    where: {
      userId: session.user.id,
      date: { gte: new Date() },
    },
    include: bookingWithServiceInclude,
    orderBy: { date: "asc" },
  })
  return bookings.map(serializeBooking)
}
