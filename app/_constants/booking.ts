// Fuso das barbearias. O servidor valida os horários nele, e não no fuso da máquina
// (na Vercel, por exemplo, o servidor roda em UTC).
export const BARBERSHOP_TIME_ZONE = "America/Sao_Paulo"

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: BARBERSHOP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

const weekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: BARBERSHOP_TIME_ZONE,
  weekday: "short",
})

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

// Retorna o horário ("HH:mm") de uma data no fuso das barbearias
export const getBarbershopTime = (date: Date) => timeFormatter.format(date)

// Dia da semana (0 = domingo) de uma data no fuso das barbearias
export const getBarbershopWeekday = (date: Date) =>
  WEEKDAY_INDEX[weekdayFormatter.format(date)]

// Antecedência mínima, em horas, para o cliente cancelar uma reserva
export const CANCELLATION_NOTICE_HOURS = 2

// Máximo de reservas futuras por cliente: impede que uma conta
// bloqueie a agenda das barbearias reservando todos os horários
export const MAX_UPCOMING_BOOKINGS_PER_USER = 3
