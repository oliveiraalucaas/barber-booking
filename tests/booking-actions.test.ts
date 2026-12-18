import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

// Só a sessão e o cache do Next são simulados; validação, Prisma e banco são reais
const session = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock("next-auth", () => ({
  getServerSession: async () =>
    session.userId ? { user: { id: session.userId } } : null,
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("server-only", () => ({}))

import { createBooking } from "@/app/_actions/create-booking"
import { deleteBooking } from "@/app/_actions/delete-booking"
import { getBookings } from "@/app/_actions/get-bookings"
import { canCancelBooking } from "@/app/_lib/cancellation"
import { db } from "@/app/_lib/prisma"

const loginAs = (userId: string | null) => {
  session.userId = userId
}

// Data no fuso das barbearias (UTC-3, sem horário de verão)
const sp = (day: string, time: string) => new Date(`${day}T${time}:00-03:00`)
const DAY = "2099-02-10"

let shopA: { id: string; services: { id: string }[] }
let shopB: { id: string; services: { id: string }[] }

const createShop = (name: string) =>
  db.barbershop.create({
    data: {
      name,
      address: "Rua de Teste, 1",
      description: "Barbearia de teste",
      imageUrl: "https://example.com/shop.png",
      phones: ["(11) 99999-9999"],
      // Segunda a sábado, 08:00 às 18:30 (último horário: 18:00); domingo fechado
      openingHours: {
        create: [1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          opensAt: 480,
          closesAt: 1110,
        })),
      },
      services: {
        create: [
          {
            name: "Corte",
            description: "Corte",
            imageUrl: "https://example.com/c.png",
            price: 50,
          },
          {
            name: "Barba",
            description: "Barba",
            imageUrl: "https://example.com/b.png",
            price: 30,
          },
        ],
      },
    },
    include: { services: true },
  })

beforeAll(async () => {
  await db.user.createMany({
    data: [
      { id: "user-a", email: "a@example.com", name: "Usuário A" },
      { id: "user-b", email: "b@example.com", name: "Usuário B" },
    ],
  })
  shopA = await createShop("Barbearia A")
  shopB = await createShop("Barbearia B")
})

beforeEach(async () => {
  await db.booking.deleteMany()
  await db.rateLimit.deleteMany()
  loginAs(null)
})

afterAll(async () => {
  await db.$disconnect()
})

describe("createBooking", () => {
  it("exige login", async () => {
    const result = await createBooking({
      serviceId: shopA.services[0].id,
      date: sp(DAY, "10:00"),
    })
    expect(result.success).toBe(false)
    expect(await db.booking.count()).toBe(0)
  })

  it("cria o agendamento com a barbearia do serviço", async () => {
    loginAs("user-a")
    const result = await createBooking({
      serviceId: shopA.services[0].id,
      date: sp(DAY, "10:00"),
    })
    expect(result).toEqual({ success: true })
    const booking = await db.booking.findFirstOrThrow()
    expect(booking).toMatchObject({ userId: "user-a", barbershopId: shopA.id })
  })

  it("recusa o mesmo horário na mesma barbearia, mesmo em outro serviço", async () => {
    loginAs("user-a")
    await createBooking({
      serviceId: shopA.services[0].id,
      date: sp(DAY, "10:00"),
    })
    loginAs("user-b")
    const result = await createBooking({
      serviceId: shopA.services[1].id,
      date: sp(DAY, "10:00"),
    })
    expect(result).toEqual({
      success: false,
      error: expect.stringMatching(/reservado/),
    })
  })

  it("permite o mesmo horário em outra barbearia", async () => {
    loginAs("user-a")
    await createBooking({
      serviceId: shopA.services[0].id,
      date: sp(DAY, "10:00"),
    })
    const result = await createBooking({
      serviceId: shopB.services[0].id,
      date: sp(DAY, "10:00"),
    })
    expect(result.success).toBe(true)
  })

  it("com dois pedidos simultâneos no mesmo horário, só um é aceito", async () => {
    loginAs("user-a")
    const results = await Promise.all([
      createBooking({
        serviceId: shopA.services[0].id,
        date: sp(DAY, "15:00"),
      }),
      createBooking({
        serviceId: shopA.services[1].id,
        date: sp(DAY, "15:00"),
      }),
    ])
    expect(results.filter((r) => r.success)).toHaveLength(1)
    expect(await db.booking.count()).toBe(1)
  })

  it.each([
    ["data no passado", sp("2020-01-01", "10:00"), /passou/],
    ["horário fora da grade", sp(DAY, "10:15"), /expediente/],
    ["horário fora do expediente", sp(DAY, "20:00"), /expediente/],
    ["dia em que a barbearia fecha", sp("2099-02-08", "10:00"), /não abre/],
  ])("recusa %s", async (_, date, message) => {
    loginAs("user-a")
    const result = await createBooking({
      serviceId: shopA.services[0].id,
      date,
    })
    expect(result).toEqual({
      success: false,
      error: expect.stringMatching(message),
    })
  })

  it("recusa serviceId inválido ou inexistente", async () => {
    loginAs("user-a")
    expect(
      (await createBooking({ serviceId: "nao-e-uuid", date: sp(DAY, "10:00") }))
        .success,
    ).toBe(false)
    expect(
      (
        await createBooking({
          serviceId: "00000000-0000-4000-8000-000000000000",
          date: sp(DAY, "10:00"),
        })
      ).success,
    ).toBe(false)
  })

  it("ignora campos extras enviados à action", async () => {
    loginAs("user-b")
    const forged = {
      serviceId: shopA.services[0].id,
      date: sp(DAY, "11:00"),
      userId: "user-a",
      barbershopId: shopB.id,
    }
    expect((await createBooking(forged)).success).toBe(true)
    const booking = await db.booking.findFirstOrThrow()
    expect(booking).toMatchObject({ userId: "user-b", barbershopId: shopA.id })
  })
})

describe("getBookings (disponibilidade)", () => {
  beforeEach(async () => {
    loginAs("user-a")
    await createBooking({
      serviceId: shopA.services[0].id,
      date: sp(DAY, "09:00"),
    })
    await createBooking({
      serviceId: shopA.services[1].id,
      date: sp(DAY, "14:00"),
    })
    await createBooking({
      serviceId: shopB.services[0].id,
      date: sp(DAY, "09:00"),
    })
    loginAs(null)
  })

  it("devolve só as datas ocupadas, sem dados de quem agendou", async () => {
    const bookings = await getBookings({
      barbershopId: shopA.id,
      date: sp(DAY, "00:00"),
    })
    expect(bookings).toHaveLength(2)
    bookings.forEach((booking) =>
      expect(Object.keys(booking)).toEqual(["date"]),
    )
  })

  it("considera só a barbearia pedida", async () => {
    const bookings = await getBookings({
      barbershopId: shopB.id,
      date: sp(DAY, "00:00"),
    })
    expect(bookings).toHaveLength(1)
  })

  it("não inclui o dia seguinte", async () => {
    const bookings = await getBookings({
      barbershopId: shopA.id,
      date: sp("2099-02-11", "00:00"),
    })
    expect(bookings).toHaveLength(0)
  })
})

describe("deleteBooking", () => {
  let bookingId: string

  beforeEach(async () => {
    loginAs("user-a")
    await createBooking({
      serviceId: shopA.services[0].id,
      date: sp(DAY, "10:00"),
    })
    bookingId = (await db.booking.findFirstOrThrow()).id
    loginAs(null)
  })

  it("exige login", async () => {
    expect((await deleteBooking(bookingId)).success).toBe(false)
    expect(await db.booking.count()).toBe(1)
  })

  it("não deixa cancelar o agendamento de outro usuário", async () => {
    loginAs("user-b")
    expect(await deleteBooking(bookingId)).toEqual({
      success: false,
      error: "Reserva não encontrada.",
    })
    expect(await db.booking.count()).toBe(1)
  })

  it("dá a mesma resposta para um id que não existe", async () => {
    loginAs("user-b")
    expect(await deleteBooking("id-inexistente")).toEqual({
      success: false,
      error: "Reserva não encontrada.",
    })
  })

  it("deixa o dono cancelar", async () => {
    loginAs("user-a")
    expect(await deleteBooking(bookingId)).toEqual({ success: true })
    expect(await db.booking.count()).toBe(0)
  })

  it.each([
    ["recusa", 1, false],
    ["recusa", 1.99, false],
    ["permite", 2.01, true],
    ["permite", 3, true],
  ])("%s cancelar faltando %s horas", async (_, hoursAhead, allowed) => {
    const soon = await db.booking.create({
      data: {
        userId: "user-a",
        serviceId: shopA.services[0].id,
        barbershopId: shopA.id,
        date: new Date(Date.now() + hoursAhead * 60 * 60 * 1000),
      },
    })
    loginAs("user-a")
    const result = await deleteBooking(soon.id)
    expect(result.success).toBe(allowed)
    if (!allowed) {
      expect(result).toEqual({
        success: false,
        error: expect.stringMatching(/até 2 horas antes/),
      })
    }
    expect(await db.booking.count({ where: { id: soon.id } })).toBe(
      allowed ? 0 : 1,
    )
  })

  it("calcula o prazo de cancelamento", () => {
    const booking = new Date("2099-02-10T13:00:00Z")
    expect(canCancelBooking(booking, new Date("2099-02-10T10:59:59Z"))).toBe(
      true,
    )
    expect(canCancelBooking(booking, new Date("2099-02-10T11:00:00Z"))).toBe(
      false,
    )
  })

  it("não deixa cancelar um agendamento que já passou", async () => {
    const past = await db.booking.create({
      data: {
        userId: "user-a",
        serviceId: shopA.services[0].id,
        barbershopId: shopA.id,
        date: sp("2024-05-05", "10:00"),
      },
    })
    loginAs("user-a")
    expect(await deleteBooking(past.id)).toEqual({
      success: false,
      error: expect.stringMatching(/passou/),
    })
  })
})
