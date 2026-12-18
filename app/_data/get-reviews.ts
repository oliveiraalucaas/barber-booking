import "server-only"

import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
import { EMPTY_RATING, RatingSummary } from "../_lib/rating"

// Média e total de avaliações de várias barbearias numa única consulta
export const getRatingsByBarbershop = async (
  barbershopIds: string[],
): Promise<Map<string, RatingSummary>> => {
  if (barbershopIds.length === 0) return new Map()
  const groups = await db.review.groupBy({
    by: ["barbershopId"],
    where: { barbershopId: { in: barbershopIds } },
    _avg: { rating: true },
    _count: { _all: true },
  })
  return new Map(
    groups.map((group) => [
      group.barbershopId,
      { average: group._avg.rating, count: group._count._all },
    ]),
  )
}

// Acrescenta { rating } a cada barbearia da lista
export const withRatings = async <T extends { id: string }>(
  barbershops: T[],
) => {
  const ratings = await getRatingsByBarbershop(barbershops.map((b) => b.id))
  return barbershops.map((barbershop) => ({
    ...barbershop,
    rating: ratings.get(barbershop.id) ?? EMPTY_RATING,
  }))
}

export const getBarbershopReviews = async (barbershopId: string) => {
  const [ratings, reviews] = await Promise.all([
    getRatingsByBarbershop([barbershopId]),
    db.review.findMany({
      where: { barbershopId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: {
        id: true,
        rating: true,
        comment: true,
        updatedAt: true,
        user: { select: { name: true, image: true } },
      },
    }),
  ])
  return { summary: ratings.get(barbershopId) ?? EMPTY_RATING, reviews }
}

export type BarbershopReview = Awaited<
  ReturnType<typeof getBarbershopReviews>
>["reviews"][number]

// Só avalia quem já teve um atendimento concluído na barbearia
export const getReviewEligibility = async (barbershopId: string) => {
  const session = await getServerSession(authOptions)
  if (!session?.user) return { canReview: false, review: null }
  const [concludedBooking, review] = await Promise.all([
    db.booking.findFirst({
      where: {
        userId: session.user.id,
        barbershopId,
        date: { lt: new Date() },
      },
      select: { id: true },
    }),
    db.review.findUnique({
      where: {
        userId_barbershopId: { userId: session.user.id, barbershopId },
      },
      select: { rating: true, comment: true },
    }),
  ])
  return { canReview: Boolean(concludedBooking), review }
}
