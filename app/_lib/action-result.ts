// Resposta padrão das Server Actions que alteram dados.
// Em produção o Next.js esconde a mensagem de erros lançados com throw,
// então as actions devolvem o erro para o cliente conseguir exibi-lo.
export type ActionResult = { success: true } | { success: false; error: string }

export const actionError = (error: string): ActionResult => ({
  success: false,
  error,
})

export const actionSuccess = (): ActionResult => ({ success: true })
