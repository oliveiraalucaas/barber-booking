export interface RatingSummary {
  // Média de 0 a 5; null quando ainda não há avaliações
  average: number | null
  count: number
}

export const EMPTY_RATING: RatingSummary = { average: null, count: 0 }

// 4.666 -> "4,7"
export const formatRating = (average: number) =>
  average.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

export const formatReviewCount = (count: number) =>
  count === 1 ? "1 avaliação" : `${count} avaliações`
