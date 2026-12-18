import "server-only"

import { db } from "../_lib/prisma"
import { serializeService } from "../_lib/serialize"
import { withRatings } from "./get-reviews"

export const getBarbershops = async () =>
  withRatings(await db.barbershop.findMany({}))

export const getPopularBarbershops = async () =>
  withRatings(await db.barbershop.findMany({ orderBy: { name: "desc" } }))

interface SearchBarbershopsParams {
  title?: string
  service?: string
}

// Busca por nome da barbearia ou por nome de serviço.
// Sem nenhum termo, devolve todas as barbearias.
export const searchBarbershops = async ({
  title,
  service,
}: SearchBarbershopsParams) => {
  const filters = []
  if (title) {
    filters.push({ name: { contains: title, mode: "insensitive" as const } })
  }
  if (service) {
    filters.push({
      services: {
        some: { name: { contains: service, mode: "insensitive" as const } },
      },
    })
  }
  const barbershops = await db.barbershop.findMany({
    where: filters.length > 0 ? { OR: filters } : {},
  })
  return withRatings(barbershops)
}

export const getBarbershopWithServices = async (id: string) => {
  const barbershop = await db.barbershop.findUnique({
    where: { id },
    include: {
      services: true,
      openingHours: {
        select: { weekday: true, opensAt: true, closesAt: true },
        orderBy: { weekday: "asc" },
      },
    },
  })
  if (!barbershop) return null
  return { ...barbershop, services: barbershop.services.map(serializeService) }
}
