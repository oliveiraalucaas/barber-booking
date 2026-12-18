// Horários de atendimento oferecidos em todas as barbearias
export const TIME_LIST = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
]

// Fuso das barbearias. O servidor valida os horários nele, e não no fuso da máquina
// (na Vercel, por exemplo, o servidor roda em UTC).
export const BARBERSHOP_TIME_ZONE = "America/Sao_Paulo"

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: BARBERSHOP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

// Retorna o horário ("HH:mm") de uma data no fuso das barbearias
export const getBarbershopTime = (date: Date) => timeFormatter.format(date)

export const isValidBookingTime = (date: Date) =>
  date.getSeconds() === 0 &&
  date.getMilliseconds() === 0 &&
  TIME_LIST.includes(getBarbershopTime(date))
