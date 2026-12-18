import type { Metadata } from "next"
import Link from "next/link"
import LegalPage from "../_components/legal-page"

export const metadata: Metadata = {
  title: "Política de privacidade | Barber Booking",
}

const PrivacyPage = () => {
  return (
    <LegalPage
      title="Política de privacidade"
      updatedAt="18 de dezembro de 2026"
    >
      <p>
        O Barber Booking é um projeto de portfólio que demonstra um sistema de
        agendamento para barbearias. As barbearias e os serviços exibidos são
        fictícios, e nenhum agendamento é repassado a estabelecimentos reais.
      </p>

      <h2>Dados que coletamos</h2>
      <p>Ao entrar com a sua conta Google, recebemos e guardamos:</p>
      <ul>
        <li>nome;</li>
        <li>endereço de e-mail;</li>
        <li>foto do perfil.</li>
      </ul>
      <p>
        Também guardamos os agendamentos que você faz (serviço, barbearia, data
        e horário) e as avaliações que você escreve (nota e comentário). Não
        temos acesso à sua senha do Google nem a nenhum outro dado da sua conta.
      </p>

      <h2>O que fica público</h2>
      <p>
        As avaliações são públicas: qualquer visitante da página da barbearia vê
        a nota, o comentário, o seu nome e a sua foto do Google. O seu e-mail e
        os seus agendamentos nunca aparecem para outras pessoas. Para tirar uma
        avaliação do ar, exclua a sua conta na página Minha conta.
      </p>

      <h2>Como usamos os dados</h2>
      <ul>
        <li>para identificar você e manter a sua sessão;</li>
        <li>
          para mostrar o seu nome e a sua foto no aplicativo e nas avaliações
          que você publicar;
        </li>
        <li>para registrar e exibir os seus agendamentos.</li>
      </ul>
      <p>
        Os dados não são vendidos, compartilhados com terceiros nem usados para
        publicidade.
      </p>

      <h2>Registros de segurança</h2>
      <p>
        Para investigar abusos, registramos as ações importantes: reservas,
        cancelamentos, avaliações, exclusão de conta e excesso de tentativas.
        Cada registro guarda só o tipo da ação, a data e identificadores
        internos, sem nome nem e-mail. Os registros são apagados depois de 180
        dias, inclusive quando a conta já foi excluída.
      </p>

      <h2>Onde os dados ficam</h2>
      <p>
        O aplicativo é hospedado na Vercel, e os dados ficam em um banco de
        dados PostgreSQL na Neon. Esses serviços processam os dados apenas para
        manter o aplicativo funcionando.
      </p>

      <h2>Cookies</h2>
      <p>
        Usamos apenas os cookies necessários para o login funcionar. Não usamos
        cookies de rastreamento ou de publicidade.
      </p>

      <h2>Exclusão dos dados</h2>
      <p>
        Você pode cancelar os seus agendamentos na página Agendamentos, até 2
        horas antes do horário. Para excluir a sua conta e todos os seus dados
        (agendamentos e avaliações), use o botão Excluir conta na página{" "}
        <Link href="/account" className="text-primary underline">
          Minha conta
        </Link>
        . Você também pode remover o acesso do aplicativo na sua conta Google,
        em myaccount.google.com/permissions.
      </p>
    </LegalPage>
  )
}

export default PrivacyPage
