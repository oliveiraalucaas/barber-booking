import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { getServerSession } from "next-auth"
import Link from "next/link"
import DeleteAccountDialog from "../_components/delete-account-dialog"
import Header from "../_components/header"
import SignInPrompt from "../_components/sign-in-prompt"
import { Avatar, AvatarFallback, AvatarImage } from "../_components/ui/avatar"
import { Button } from "../_components/ui/button"
import { Card, CardContent } from "../_components/ui/card"
import { getAccountSummary } from "../_data/get-account"
import { authOptions } from "../_lib/auth"

const AccountPage = async () => {
  const session = await getServerSession(authOptions)
  const account = session?.user
    ? await getAccountSummary(session.user.id)
    : null

  if (!account) {
    return (
      <>
        <Header />
        <div className="space-y-3 p-5">
          <h1 className="text-xl font-bold">Minha conta</h1>
          <SignInPrompt message="Faça login para ver a sua conta." />
        </div>
      </>
    )
  }

  const { user } = account
  const name = user.name ?? "Cliente"
  const stats = [
    { label: "Próximos agendamentos", value: account.upcomingBookings },
    { label: "Atendimentos concluídos", value: account.concludedBookings },
    { label: "Avaliações feitas", value: account.reviews },
  ]

  return (
    <>
      <Header />
      <div className="space-y-6 p-5">
        <h1 className="text-xl font-bold">Minha conta</h1>

        <div className="flex items-center gap-3">
          <Avatar className="h-16 w-16">
            <AvatarImage src={user.image ?? undefined} alt={name} />
            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold">{name}</p>
            <p className="truncate text-sm text-gray-400">{user.email}</p>
            <p className="text-xs text-gray-400">
              Cliente desde{" "}
              {format(user.createdAt, "MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="flex flex-col items-center gap-1 p-3 text-center">
                <p className="text-2xl font-bold text-primary">{stat.value}</p>
                <p className="text-xs text-gray-400">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button variant="secondary" className="w-full" asChild>
          <Link href="/bookings">Ver meus agendamentos</Link>
        </Button>

        <div className="space-y-3 border-t border-solid pt-6">
          <h2 className="text-xs font-bold uppercase text-gray-400">
            Excluir conta
          </h2>
          <p className="text-sm text-gray-400">
            Apaga a sua conta e todos os seus dados deste aplicativo. Você pode
            entrar de novo depois com o Google, mas começará do zero.
          </p>
          <DeleteAccountDialog />
        </div>
      </div>
    </>
  )
}

export default AccountPage
