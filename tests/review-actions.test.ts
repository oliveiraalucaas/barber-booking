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

import { saveReview } from "@/app/_actions/save-review"
import {
  getBarbershopReviews,
  getReviewEligibility,
  withRatings,
} from "@/app/_data/get-reviews"
import { db } from "@/app/_lib/prisma"
import { formatRating, formatReviewCount } from "@/app/_lib/rating"

const loginAs = (userId: string | null) => {
  session.userId = userId
}

const USERS = ["review-user-a", "review-user-b", "review-user-c"]
let shop: { id: string; services: { id: string }[] }
let otherShop: { id: string }

const createShop = (name: string) =>
  db.barbershop.create({
    data: {
      name,
      address: "Rua de Teste, 2",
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
    include: { services: true },
  })

const bookAt = (userId: string, date: Date) =>
  db.booking.create({
    data: {
      userId,
      barbershopId: shop.id,
      serviceId: shop.services[0].id,
      date,
    },
  })

beforeAll(async () => {
  await db.user.createMany({
    data: USERS.map((id) => ({ id, email: `${id}@example.com`, name: id })),
  })
  shop = await createShop("Barbearia Avaliada")
  otherShop = await createShop("Barbearia Sem Avaliação")
  // A e B já foram atendidos; C só tem um agendamento futuro
  await bookAt("review-user-a", new Date("2020-01-10T13:00:00Z"))
  await bookAt("review-user-b", new Date("2020-01-11T13:00:00Z"))
  await bookAt("review-user-c", new Date("2099-01-10T13:00:00Z"))
})

beforeEach(async () => {
  await db.rateLimit.deleteMany()
  await db.review.deleteMany()
  loginAs(null)
})

afterAll(async () => {
  await db.review.deleteMany()
  await db.booking.deleteMany({ where: { userId: { in: USERS } } })
  await db.barbershopService.deleteMany({
    where: { barbershopId: { in: [shop.id, otherShop.id] } },
  })
  await db.barbershop.deleteMany({
    where: { id: { in: [shop.id, otherShop.id] } },
  })
  await db.user.deleteMany({ where: { id: { in: USERS } } })
  await db.$disconnect()
})

describe("saveReview", () => {
  it("exige login", async () => {
    const result = await saveReview({ barbershopId: shop.id, rating: 5 })
    expect(result.success).toBe(false)
    expect(await db.review.count()).toBe(0)
  })

  it("salva a avaliação de quem já foi atendido", async () => {
    loginAs("review-user-a")
    const result = await saveReview({
      barbershopId: shop.id,
      rating: 4,
      comment: "  Ótimo corte  ",
    })
    expect(result).toEqual({ success: true })
    const review = await db.review.findFirstOrThrow()
    expect(review).toMatchObject({
      userId: "review-user-a",
      barbershopId: shop.id,
      rating: 4,
      comment: "Ótimo corte",
    })
  })

  it("guarda comentário vazio como null", async () => {
    loginAs("review-user-a")
    await saveReview({ barbershopId: shop.id, rating: 5, comment: "   " })
    expect((await db.review.findFirstOrThrow()).comment).toBeNull()
  })

  it("avaliar de novo edita a avaliação anterior", async () => {
    loginAs("review-user-a")
    await saveReview({ barbershopId: shop.id, rating: 2, comment: "Demorou" })
    await saveReview({ barbershopId: shop.id, rating: 5, comment: "Melhorou" })
    const reviews = await db.review.findMany()
    expect(reviews).toHaveLength(1)
    expect(reviews[0]).toMatchObject({ rating: 5, comment: "Melhorou" })
  })

  it("recusa quem só tem agendamento futuro", async () => {
    loginAs("review-user-c")
    const result = await saveReview({ barbershopId: shop.id, rating: 5 })
    expect(result).toEqual({
      success: false,
      error: "Você só pode avaliar barbearias onde já foi atendido.",
    })
    expect(await db.review.count()).toBe(0)
  })

  it("recusa avaliar outra barbearia", async () => {
    loginAs("review-user-a")
    const result = await saveReview({ barbershopId: otherShop.id, rating: 5 })
    expect(result.success).toBe(false)
  })

  it.each([0, 6, 3.5, "5", null])("recusa a nota %s", async (rating) => {
    loginAs("review-user-a")
    const result = await saveReview({ barbershopId: shop.id, rating })
    expect(result.success).toBe(false)
    expect(await db.review.count()).toBe(0)
  })

  it("recusa comentário com mais de 500 caracteres", async () => {
    loginAs("review-user-a")
    const result = await saveReview({
      barbershopId: shop.id,
      rating: 5,
      comment: "a".repeat(501),
    })
    expect(result.success).toBe(false)
  })

  it("o banco recusa nota fora de 1 a 5", async () => {
    await expect(
      db.review.create({
        data: { userId: "review-user-a", barbershopId: shop.id, rating: 9 },
      }),
    ).rejects.toThrow()
  })
})

describe("média das avaliações", () => {
  it("calcula média e total por barbearia", async () => {
    await db.review.createMany({
      data: [
        { userId: "review-user-a", barbershopId: shop.id, rating: 5 },
        { userId: "review-user-b", barbershopId: shop.id, rating: 4 },
      ],
    })
    const [rated, unrated] = await withRatings([shop, otherShop])
    expect(rated.rating).toEqual({ average: 4.5, count: 2 })
    expect(unrated.rating).toEqual({ average: null, count: 0 })

    const { summary, reviews } = await getBarbershopReviews(shop.id)
    expect(summary).toEqual({ average: 4.5, count: 2 })
    expect(reviews).toHaveLength(2)
    expect(reviews[0].user.name).toBeDefined()
  })

  it("formata nota e total em português", () => {
    expect(formatRating(4.666)).toBe("4,7")
    expect(formatRating(5)).toBe("5,0")
    expect(formatReviewCount(1)).toBe("1 avaliação")
    expect(formatReviewCount(12)).toBe("12 avaliações")
  })
})

describe("getReviewEligibility", () => {
  it("sem login não pode avaliar", async () => {
    expect(await getReviewEligibility(shop.id)).toEqual({
      canReview: false,
      review: null,
    })
  })

  it("devolve a avaliação existente para edição", async () => {
    loginAs("review-user-a")
    await saveReview({ barbershopId: shop.id, rating: 3, comment: "Ok" })
    expect(await getReviewEligibility(shop.id)).toEqual({
      canReview: true,
      review: { rating: 3, comment: "Ok" },
    })
  })

  it("agendamento futuro não libera a avaliação", async () => {
    loginAs("review-user-c")
    expect((await getReviewEligibility(shop.id)).canReview).toBe(false)
  })
})
