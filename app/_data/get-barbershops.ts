import "server-only"

import { db } from "../_lib/prisma"
import { serializeService } from "../_lib/serialize"

export const getBarbershops = () => db.barbershop.findMany({})

export const getPopularBarbershops = () =>
  db.barbershop.findMany({ orderBy: { name: "desc" } })

interface SearchBarbershopsParams {
  title?: string
  service?: string
}

// Busca por nome da barbearia ou por nome de serviço.
// Sem nenhum termo, devolve todas as barbearias.
export const searchBarbershops = ({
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
  return db.barbershop.findMany({
    where: filters.length > 0 ? { OR: filters } : {},
  })
}

export const getBarbershopWithServices = async (id: string) => {
  const barbershop = await db.barbershop.findUnique({
    where: { id },
    include: { services: true },
  })
  if (!barbershop) return null
  return { ...barbershop, services: barbershop.services.map(serializeService) }
}
