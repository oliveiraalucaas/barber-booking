import { subHours } from "date-fns"
import { CANCELLATION_NOTICE_HOURS } from "../_constants/booking"

// Último momento em que a reserva ainda pode ser cancelada
export const getCancellationDeadline = (bookingDate: Date) =>
  subHours(bookingDate, CANCELLATION_NOTICE_HOURS)

export const canCancelBooking = (bookingDate: Date, now = new Date()) =>
  now < getCancellationDeadline(bookingDate)

export const CANCELLATION_NOTICE_MESSAGE = `Cancelamentos só podem ser feitos até ${CANCELLATION_NOTICE_HOURS} horas antes do horário.`
