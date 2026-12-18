import "server-only"

import { db } from "./prisma"

export type AuditAction =
  | "booking.created"
  | "booking.cancelled"
  | "review.saved"
  | "account.deleted"
  | "rate_limit.exceeded"

// Por quanto tempo os registros ficam guardados (citado na política de privacidade)
export const AUDIT_RETENTION_DAYS = 180

// Grava a ação no banco e no log do servidor (visível no painel da Vercel).
// Uma falha ao registrar nunca interrompe a ação do usuário.
export const recordAudit = async (
  action: AuditAction,
  userId: string,
  targetId?: string,
) => {
  try {
    await db.auditLog.create({ data: { action, userId, targetId } })
    console.info(JSON.stringify({ audit: action, userId, targetId }))

    if (Math.random() < 0.01) {
      await db.auditLog.deleteMany({
        where: {
          createdAt: {
            lt: new Date(
              Date.now() - AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000,
            ),
          },
        },
      })
    }
  } catch (error) {
    console.error("Falha ao gravar o registro de auditoria", error)
  }
}
