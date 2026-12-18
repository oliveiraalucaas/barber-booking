import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

const session = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock("next-auth", () => ({
  getServerSession: async () =>
    session.userId ? { user: { id: session.userId } } : null,
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("server-only", () => ({}))

import { createBooking } from "@/app/_actions/create-booking"
import { deleteAccount } from "@/app/_actions/delete-account"
import { deleteBooking } from "@/app/_actions/delete-booking"
import { db } from "@/app/_lib/prisma"
import { RATE_LIMITS, consumeRateLimit } from "@/app/_lib/rate-limit"

const USER = "audit-user"
let shop: { id: string; services: { id: string }[] }

const logsOf = (userId: string) =>
  db.auditLog.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { action: true, targetId: true },
  })

beforeAll(async () => {
  shop = await db.barbershop.create({
    data: {
      name: "Barbearia Auditada",
      address: "Rua de Teste, 5",
      description: "Barbearia de teste",
      imageUrl: "https://example.com/shop.png",
      phones: [],
      openingHours: {
        create: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          opensAt: 480,
          closesAt: 1110,
        })),
      },
      services: {
        create: {
          name: "Corte",
          description: "Corte",
          imageUrl: "https://example.com/c.png",
          price: 50,
        },
      },
    },
    include: { services: true },
  })
})

beforeEach(async () => {
  await db.booking.deleteMany({ where: { userId: USER } })
  await db.user.deleteMany({ where: { id: USER } })
  await db.user.create({ data: { id: USER, email: "audit@example.com" } })
  await db.auditLog.deleteMany()
  await db.rateLimit.deleteMany()
  session.userId = USER
})

afterAll(async () => {
  await db.booking.deleteMany({ where: { userId: USER } })
  await db.user.deleteMany({ where: { id: USER } })
  await db.auditLog.deleteMany()
  await db.barbershopService.deleteMany({ where: { barbershopId: shop.id } })
  await db.barbershop.delete({ where: { id: shop.id } })
  await db.$disconnect()
})

describe("registro de auditoria", () => {
  it("registra a reserva e o cancelamento com o id da reserva", async () => {
    await createBooking({
      serviceId: shop.services[0].id,
      date: new Date("2099-05-10T10:00:00-03:00"),
    })
    const booking = await db.booking.findFirstOrThrow({
      where: { userId: USER },
    })
    await deleteBooking(booking.id)
    expect(await logsOf(USER)).toEqual([
      { action: "booking.created", targetId: booking.id },
      { action: "booking.cancelled", targetId: booking.id },
    ])
  })

  it("não registra ações recusadas", async () => {
    await deleteBooking("id-inexistente")
    expect(await logsOf(USER)).toEqual([])
  })

  it("o registro da exclusão continua depois que a conta some", async () => {
    await deleteAccount("EXCLUIR")
    expect(await db.user.count({ where: { id: USER } })).toBe(0)
    expect(await logsOf(USER)).toEqual([
      { action: "account.deleted", targetId: null },
    ])
  })

  it("registra só a primeira recusa por excesso de chamadas em cada janela", async () => {
    const { limit } = RATE_LIMITS.saveReview
    for (let i = 0; i < limit + 5; i++)
      await consumeRateLimit("saveReview", USER)
    expect(await logsOf(USER)).toEqual([
      { action: "rate_limit.exceeded", targetId: "saveReview" },
    ])
  })
})
