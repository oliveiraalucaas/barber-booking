import "server-only"

import { db } from "../_lib/prisma"

// Dados da página "Minha conta"
export const getAccountSummary = async (userId: string) => {
  const now = new Date()
  const [user, upcomingBookings, concludedBookings, reviews] =
    await Promise.all([
      db.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true, image: true, createdAt: true },
      }),
      db.booking.count({ where: { userId, date: { gte: now } } }),
      db.booking.count({ where: { userId, date: { lt: now } } }),
      db.review.count({ where: { userId } }),
    ])
  if (!user) return null
  return { user, upcomingBookings, concludedBookings, reviews }
}
