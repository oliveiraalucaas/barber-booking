import { getBarbershopTime, getBarbershopWeekday } from "../_constants/booking"

// Expediente de um dia da semana, em minutos desde 00:00 (480 = 08:00)
export interface DaySchedule {
  weekday: number
  opensAt: number
  closesAt: number
}

export interface BarbershopSchedule {
  slotDuration: number
  openingHours: DaySchedule[]
}

export const WEEKDAY_NAMES = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
]

// Ordem de exibição: segunda a domingo
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

// 480 -> "08:00"
export const minutesToTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

// "08:30" -> 510
export const timeToMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

export const getDaySchedule = (schedule: BarbershopSchedule, weekday: number) =>
  schedule.openingHours.find((day) => day.weekday === weekday)

export const isOpenOn = (schedule: BarbershopSchedule, weekday: number) =>
  Boolean(getDaySchedule(schedule, weekday))

// Horários de início de atendimento do dia. Cada atendimento precisa
// terminar até o fechamento: abre 08:00, fecha 10:00, de 30 em 30 min
// -> 08:00, 08:30, 09:00 e 09:30.
export const getTimeSlots = (
  schedule: BarbershopSchedule,
  weekday: number,
): string[] => {
  const day = getDaySchedule(schedule, weekday)
  if (!day) return []
  const slots = []
  for (
    let start = day.opensAt;
    start + schedule.slotDuration <= day.closesAt;
    start += schedule.slotDuration
  ) {
    slots.push(minutesToTime(start))
  }
  return slots
}

export type BookingTimeCheck = "ok" | "closed" | "outside-hours"

// Confere, no fuso das barbearias, se a data é um horário de atendimento válido
export const checkBookingTime = (
  date: Date,
  schedule: BarbershopSchedule,
): BookingTimeCheck => {
  const weekday = getBarbershopWeekday(date)
  if (!isOpenOn(schedule, weekday)) return "closed"
  if (date.getSeconds() !== 0 || date.getMilliseconds() !== 0) {
    return "outside-hours"
  }
  return getTimeSlots(schedule, weekday).includes(getBarbershopTime(date))
    ? "ok"
    : "outside-hours"
}
