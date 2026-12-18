import "server-only"

import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
import { bookingWithServiceInclude, serializeBooking } from "../_lib/serialize"

// Agendamentos do usuário logado que já aconteceram
export const getConcludedBookings = async () => {
  const session = await getServerSession(authOptions)
  if (!session?.user) return []
  const bookings = await db.booking.findMany({
    where: {
      userId: session.user.id,
      date: { lt: new Date() },
    },
    include: bookingWithServiceInclude,
    orderBy: { date: "desc" },
  })
  return bookings.map(serializeBooking)
}
