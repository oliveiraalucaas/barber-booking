import { describe, expect, it } from "vitest"
import {
  getBarbershopTime,
  isValidBookingTime,
  TIME_LIST,
} from "@/app/_constants/booking"

// Data no fuso das barbearias (UTC-3, sem horário de verão)
const sp = (day: string, time: string) => new Date(`${day}T${time}-03:00`)

describe("grade de horários", () => {
  it("converte a data para o horário de São Paulo, mesmo com o servidor em UTC", () => {
    expect(getBarbershopTime(new Date("2027-01-15T12:00:00Z"))).toBe("09:00")
  })

  it.each(TIME_LIST)("aceita o horário %s", (time) => {
    expect(isValidBookingTime(sp("2027-01-15", `${time}:00`))).toBe(true)
  })

  it.each([
    ["fora da grade", "09:15:00"],
    ["antes do expediente", "07:30:00"],
    ["depois do expediente", "18:30:00"],
    ["com segundos", "09:00:30"],
  ])("recusa horário %s", (_, time) => {
    expect(isValidBookingTime(sp("2027-01-15", time))).toBe(false)
  })

  it("recusa 09:00 em UTC, que é 06:00 em São Paulo", () => {
    expect(isValidBookingTime(new Date("2027-01-15T09:00:00Z"))).toBe(false)
  })
})
