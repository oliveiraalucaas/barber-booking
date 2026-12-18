import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

const session = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock("next-auth", () => ({
  getServerSession: async () =>
    session.userId ? { user: { id: session.userId } } : null,
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("server-only", () => ({}))

import { deleteAccount } from "@/app/_actions/delete-account"
import { getAccountSummary } from "@/app/_data/get-account"
import { db } from "@/app/_lib/prisma"

const loginAs = (userId: string | null) => {
  session.userId = userId
}

const USERS = ["account-user-a", "account-user-b"]
let shopId: string

// Cria o usuário com tudo o que pertence a ele: vínculo com o Google,
// sessão, agendamentos passado e futuro, e uma avaliação
const createUserWithData = async (userId: string) => {
  await db.user.create({
    data: {
      id: userId,
      email: `${userId}@example.com`,
      name: userId,
      accounts: {
        create: {
          type: "oauth",
          provider: "google",
          providerAccountId: `google-${userId}`,
        },
      },
      sessions: {
        create: {
          sessionToken: `token-${userId}`,
          expires: new Date(Date.now() + 3600e3),
        },
      },
    },
  })
  const shop = await db.barbershop.findUniqueOrThrow({
    where: { id: shopId },
    include: { services: true },
  })
  await db.booking.createMany({
    data: [
      new Date(`2020-03-1${USERS.indexOf(userId)}T13:00:00Z`),
      new Date(`2099-03-1${USERS.indexOf(userId)}T13:00:00Z`),
    ].map((date) => ({
      userId,
      barbershopId: shopId,
      serviceId: shop.services[0].id,
      date,
    })),
  })
  await db.review.create({
    data: { userId, barbershopId: shopId, rating: 5, comment: "Ótimo" },
  })
}

const countData = async (userId: string) => ({
  users: await db.user.count({ where: { id: userId } }),
  accounts: await db.account.count({ where: { userId } }),
  sessions: await db.session.count({ where: { userId } }),
  bookings: await db.booking.count({ where: { userId } }),
  reviews: await db.review.count({ where: { userId } }),
})

beforeEach(async () => {
  await db.rateLimit.deleteMany()
  loginAs(null)
  await db.booking.deleteMany({ where: { userId: { in: USERS } } })
  await db.user.deleteMany({ where: { id: { in: USERS } } })
  if (!shopId) {
    const shop = await db.barbershop.create({
      data: {
        name: "Barbearia da Conta",
        address: "Rua de Teste, 3",
        description: "Barbearia de teste",
        imageUrl: "https://example.com/shop.png",
        phones: [],
        services: {
          create: {
            name: "Corte",
            description: "Corte",
            imageUrl: "https://example.com/c.png",
            price: 50,
          },
        },
      },
    })
    shopId = shop.id
  }
  for (const userId of USERS) await createUserWithData(userId)
})

afterAll(async () => {
  await db.booking.deleteMany({ where: { userId: { in: USERS } } })
  await db.user.deleteMany({ where: { id: { in: USERS } } })
  await db.barbershopService.deleteMany({ where: { barbershopId: shopId } })
  await db.barbershop.delete({ where: { id: shopId } })
  await db.$disconnect()
})

describe("getAccountSummary", () => {
  it("resume os dados do usuário", async () => {
    const summary = await getAccountSummary("account-user-a")
    expect(summary).toMatchObject({
      user: { email: "account-user-a@example.com" },
      upcomingBookings: 1,
      concludedBookings: 1,
      reviews: 1,
    })
  })

  it("devolve null para um usuário que não existe", async () => {
    expect(await getAccountSummary("nao-existe")).toBeNull()
  })
})

describe("deleteAccount", () => {
  it("exige login", async () => {
    expect((await deleteAccount("EXCLUIR")).success).toBe(false)
    expect((await countData("account-user-a")).users).toBe(1)
  })

  it.each(["", "excluir", "EXCLUIR ", null])(
    "exige a confirmação exata (%s)",
    async (confirmation) => {
      loginAs("account-user-a")
      const result = await deleteAccount(confirmation)
      expect(result).toEqual({
        success: false,
        error: expect.stringMatching(/Digite EXCLUIR/),
      })
      expect((await countData("account-user-a")).users).toBe(1)
    },
  )

  it("apaga o usuário e todos os dados dele", async () => {
    loginAs("account-user-a")
    expect(await deleteAccount("EXCLUIR")).toEqual({ success: true })
    expect(await countData("account-user-a")).toEqual({
      users: 0,
      accounts: 0,
      sessions: 0,
      bookings: 0,
      reviews: 0,
    })
  })

  it("não mexe nos dados de outros usuários", async () => {
    loginAs("account-user-a")
    await deleteAccount("EXCLUIR")
    expect(await countData("account-user-b")).toEqual({
      users: 1,
      accounts: 1,
      sessions: 1,
      bookings: 2,
      reviews: 1,
    })
  })
})
