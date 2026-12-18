import { BarbershopService, Prisma } from "@prisma/client"

// O Prisma devolve os preços como Decimal, que não pode ser enviado
// de um Server Component para um Client Component. Estas funções
// convertem o preço para number.

type WithNumberPrice<T> = Omit<T, "price"> & { price: number }

export type SerializedService = WithNumberPrice<BarbershopService>

export const serializeService = <T extends { price: Prisma.Decimal }>(
  service: T,
) => ({ ...service, price: service.price.toNumber() }) as WithNumberPrice<T>

// Agendamento com o serviço e a barbearia, como as telas de agendamento usam
export const bookingWithServiceInclude = {
  service: { include: { barbershop: true } },
} satisfies Prisma.BookingInclude

type BookingWithService = Prisma.BookingGetPayload<{
  include: typeof bookingWithServiceInclude
}>

export type SerializedBooking = Omit<BookingWithService, "service"> & {
  service: WithNumberPrice<BookingWithService["service"]>
}

export const serializeBooking = (
  booking: BookingWithService,
): SerializedBooking => ({
  ...booking,
  service: serializeService(booking.service),
})
