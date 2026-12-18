import { describe, expect, it } from "vitest"
import {
  getBarbershopTime,
  getBarbershopWeekday,
} from "@/app/_constants/booking"
import {
  BarbershopSchedule,
  checkBookingTime,
  getTimeSlots,
  minutesToTime,
  timeToMinutes,
} from "@/app/_lib/opening-hours"

// Data no fuso das barbearias (UTC-3, sem horário de verão)
const sp = (day: string, time: string) => new Date(`${day}T${time}-03:00`)

const FRIDAY = "2027-01-15"
const SATURDAY = "2027-01-16"
const SUNDAY = "2027-01-17"

// Segunda a sexta 08:00–18:00, sábado 08:00–14:00, domingo fechado
const schedule: BarbershopSchedule = {
  slotDuration: 30,
  openingHours: [
    ...[1, 2, 3, 4, 5].map((weekday) => ({
      weekday,
      opensAt: 480,
      closesAt: 1080,
    })),
    { weekday: 6, opensAt: 480, closesAt: 840 },
  ],
}

describe("fuso das barbearias", () => {
  it("converte a data para o horário de São Paulo, mesmo com o servidor em UTC", () => {
    expect(getBarbershopTime(new Date("2027-01-15T12:00:00Z"))).toBe("09:00")
  })

  it("usa o dia da semana de São Paulo", () => {
    // Sábado 01:00 em UTC ainda é sexta 22:00 em São Paulo
    expect(getBarbershopWeekday(new Date("2027-01-16T01:00:00Z"))).toBe(5)
    expect(getBarbershopWeekday(sp(SUNDAY, "10:00:00"))).toBe(0)
  })

  it("converte minutos e horários", () => {
    expect(minutesToTime(480)).toBe("08:00")
    expect(minutesToTime(1035)).toBe("17:15")
    expect(timeToMinutes("08:30")).toBe(510)
  })
})

describe("getTimeSlots", () => {
  it("gera os horários do expediente; o último atendimento termina no fechamento", () => {
    const slots = getTimeSlots(schedule, 5)
    expect(slots[0]).toBe("08:00")
    expect(slots.at(-1)).toBe("17:30")
    expect(slots).toHaveLength(20)
  })

  it("respeita o expediente de cada dia", () => {
    expect(getTimeSlots(schedule, 6).at(-1)).toBe("13:30")
  })

  it("não gera horários em dia fechado", () => {
    expect(getTimeSlots(schedule, 0)).toEqual([])
  })

  it("respeita a duração do atendimento", () => {
    const hourly = { ...schedule, slotDuration: 60 }
    expect(getTimeSlots(hourly, 6)).toEqual([
      "08:00",
      "09:00",
      "10:00",
      "11:00",
      "12:00",
      "13:00",
    ])
    // 45 min: 08:00, 08:45, 09:30 ... 13:15, que termina exatamente às 14:00
    const slots45 = getTimeSlots({ ...schedule, slotDuration: 45 }, 6)
    expect(slots45.slice(0, 3)).toEqual(["08:00", "08:45", "09:30"])
    expect(slots45.at(-1)).toBe("13:15")
  })
})

describe("checkBookingTime", () => {
  it.each(getTimeSlots(schedule, 5))("aceita %s na sexta", (time) => {
    expect(checkBookingTime(sp(FRIDAY, `${time}:00`), schedule)).toBe("ok")
  })

  it.each([
    ["fora da grade", FRIDAY, "09:15:00"],
    ["antes da abertura", FRIDAY, "07:30:00"],
    ["que termina depois do fechamento", FRIDAY, "18:00:00"],
    ["com segundos", FRIDAY, "09:00:30"],
    ["depois do fechamento de sábado", SATURDAY, "14:00:00"],
  ])("recusa horário %s", (_, day, time) => {
    expect(checkBookingTime(sp(day, time), schedule)).toBe("outside-hours")
  })

  it("recusa dia em que a barbearia não abre", () => {
    expect(checkBookingTime(sp(SUNDAY, "10:00:00"), schedule)).toBe("closed")
  })

  it("recusa 09:00 em UTC, que é 06:00 em São Paulo", () => {
    expect(checkBookingTime(new Date("2027-01-15T09:00:00Z"), schedule)).toBe(
      "outside-hours",
    )
  })
})
