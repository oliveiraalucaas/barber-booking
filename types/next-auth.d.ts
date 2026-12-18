import { DefaultSession } from "next-auth"

// O callback de sessão em app/_lib/auth.ts adiciona o id do usuário à sessão
declare module "next-auth" {
  // eslint-disable-next-line no-unused-vars
  interface Session {
    user: {
      id: string
    } & DefaultSession["user"]
  }
}
