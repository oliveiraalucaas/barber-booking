import {
  afterAll,
  afterEach,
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
import { deleteBooking } from "@/app/_actions/delete-booking"
import { MAX_UPCOMING_BOOKINGS_PER_USER } from "@/app/_constants/booking"
import { db } from "@/app/_lib/prisma"
import {
  RATE_LIMIT_MESSAGE,
  RATE_LIMITS,
  consumeRateLimit,
} from "@/app/_lib/rate-limit"

const loginAs = (userId: string | null) => {
  session.userId = userId
}

const USERS = ["limit-user-a", "limit-user-b"]
// Datas no fuso de São Paulo; a barbearia de teste abre todos os dias
const sp = (day: string, time: string) => new Date(`${day}T${time}:00-03:00`)
let shop: { id: string; services: { id: string }[] }

beforeAll(async () => {
  await db.user.createMany({
    data: USERS.map((id) => ({ id, email: `${id}@example.com`, name: id })),
  })
  shop = await db.barbershop.create({
    data: {
      name: "Barbearia dos Limites",
      address: "Rua de Teste, 4",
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
  await db.booking.deleteMany({ where: { userId: { in: USERS } } })
  await db.rateLimit.deleteMany()
  loginAs(null)
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await db.booking.deleteMany({ where: { userId: { in: USERS } } })
  await db.rateLimit.deleteMany()
  await db.barbershopService.deleteMany({ where: { barbershopId: shop.id } })
  await db.barbershop.delete({ where: { id: shop.id } })
  await db.user.deleteMany({ where: { id: { in: USERS } } })
  await db.$disconnect()
})

const book = (time: string, day = "2099-04-10") =>
  createBooking({ serviceId: shop.services[0].id, date: sp(day, time) })

describe("consumeRateLimit", () => {
  const { limit } = RATE_LIMITS.saveReview

  it(`aceita ${limit} chamadas por minuto e recusa a seguinte`, async () => {
    for (let i = 0; i < limit; i++) {
      expect(await consumeRateLimit("saveReview", "user-x")).toBe(true)
    }
    expect(await consumeRateLimit("saveReview", "user-x")).toBe(false)
  })

  it("conta cada usuário e cada ação separadamente", async () => {
    for (let i = 0; i <= limit; i++)
      await consumeRateLimit("saveReview", "user-x")
    expect(await consumeRateLimit("saveReview", "user-y")).toBe(true)
    expect(await consumeRateLimit("createBooking", "user-x")).toBe(true)
  })

  it("libera de novo na janela seguinte", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2099-01-01T12:00:10Z"))
    for (let i = 0; i <= limit; i++)
      await consumeRateLimit("saveReview", "user-x")
    expect(await consumeRateLimit("saveReview", "user-x")).toBe(false)
    vi.setSystemTime(new Date("2099-01-01T12:01:00Z"))
    expect(await consumeRateLimit("saveReview", "user-x")).toBe(true)
  })

  it("conta certo com chamadas simultâneas", async () => {
    const results = await Promise.all(
      Array.from({ length: limit + 5 }, () =>
        consumeRateLimit("saveReview", "user-z"),
      ),
    )
    expect(results.filter(Boolean)).toHaveLength(limit)
  })
})

describe("limite nas actions", () => {
  it("a action responde com a mensagem de limite", async () => {
    loginAs("limit-user-a")
    const { limit } = RATE_LIMITS.deleteBooking
    for (let i = 0; i < limit; i++) await deleteBooking("id-qualquer")
    expect(await deleteBooking("id-qualquer")).toEqual({
      success: false,
      error: RATE_LIMIT_MESSAGE,
    })
  })
})

describe(`no máximo ${MAX_UPCOMING_BOOKINGS_PER_USER} reservas futuras por cliente`, () => {
  it("recusa a reserva além do limite", async () => {
    loginAs("limit-user-a")
    for (const time of ["09:00", "10:00", "11:00"]) {
      expect(await book(time)).toEqual({ success: true })
    }
    expect(await book("12:00")).toEqual({
      success: false,
      error: expect.stringMatching(/já tem 3 reservas futuras/),
    })
    expect(await db.booking.count({ where: { userId: "limit-user-a" } })).toBe(
      3,
    )
  })

  it("reservas que já passaram não contam", async () => {
    await db.booking.createMany({
      data: ["2020-01-01", "2020-01-02", "2020-01-03"].map((day) => ({
        userId: "limit-user-a",
        barbershopId: shop.id,
        serviceId: shop.services[0].id,
        date: sp(day, "10:00"),
      })),
    })
    loginAs("limit-user-a")
    expect(await book("09:00")).toEqual({ success: true })
  })

  it("cancelar uma reserva libera uma vaga", async () => {
    loginAs("limit-user-a")
    for (const time of ["09:00", "10:00", "11:00"]) await book(time)
    const booking = await db.booking.findFirstOrThrow({
      where: { userId: "limit-user-a" },
    })
    expect(await deleteBooking(booking.id)).toEqual({ success: true })
    expect(await book("12:00")).toEqual({ success: true })
  })

  it("o limite vale por cliente", async () => {
    loginAs("limit-user-a")
    for (const time of ["09:00", "10:00", "11:00"]) await book(time)
    loginAs("limit-user-b")
    expect(await book("12:00")).toEqual({ success: true })
  })

  it("reservas simultâneas não furam o limite", async () => {
    loginAs("limit-user-a")
    await book("09:00")
    await book("10:00")
    const results = await Promise.all(
      ["11:00", "12:00", "13:00", "14:00", "15:00"].map((time) => book(time)),
    )
    expect(results.filter((r) => r.success)).toHaveLength(1)
    expect(await db.booking.count({ where: { userId: "limit-user-a" } })).toBe(
      3,
    )
  })
})
