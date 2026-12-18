"use server"

import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { DELETE_ACCOUNT_CONFIRMATION } from "../_constants/account"
import { ActionResult, actionError, actionSuccess } from "../_lib/action-result"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"

// Exclui a conta do usuário logado e todos os dados dele
export const deleteAccount = async (
  confirmation: unknown,
): Promise<ActionResult> => {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return actionError("Faça login para excluir a conta.")
  }
  if (confirmation !== DELETE_ACCOUNT_CONFIRMATION) {
    return actionError(
      `Digite ${DELETE_ACCOUNT_CONFIRMATION} para confirmar a exclusão.`,
    )
  }

  const userId = session.user.id
  // Agendamentos não são apagados em cascata: saem antes do usuário.
  // Avaliações, sessões e o vínculo com o Google saem junto com o usuário.
  await db.$transaction([
    db.booking.deleteMany({ where: { userId } }),
    db.user.deleteMany({ where: { id: userId } }),
  ])

  revalidatePath("/", "layout")
  return actionSuccess()
}
