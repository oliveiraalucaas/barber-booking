import type { Metadata } from "next"
import Link from "next/link"
import LegalPage from "../_components/legal-page"

export const metadata: Metadata = {
  title: "Termos de uso | Barber Booking",
}

const TermsPage = () => {
  return (
    <LegalPage title="Termos de uso" updatedAt="18 de dezembro de 2026">
      <h2>Sobre o serviço</h2>
      <p>
        O Barber Booking é um projeto de portfólio, oferecido gratuitamente para
        demonstração. As barbearias, os serviços e os preços são fictícios. Os
        agendamentos feitos aqui não têm valor real e não geram nenhum
        compromisso com estabelecimentos ou profissionais.
      </p>

      <h2>Uso permitido</h2>
      <p>
        Você pode criar conta, explorar o aplicativo e fazer agendamentos de
        teste. Não é permitido tentar acessar dados de outros usuários,
        sobrecarregar o serviço ou usá-lo para qualquer fim ilegal.
      </p>

      <h2>Disponibilidade</h2>
      <p>
        O serviço é oferecido &quot;como está&quot;, sem garantia de
        disponibilidade. Os dados podem ser apagados a qualquer momento, por
        exemplo durante a manutenção do banco de demonstração.
      </p>

      <h2>Privacidade</h2>
      <p>
        O tratamento dos seus dados está descrito na{" "}
        <Link href="/privacidade" className="text-primary underline">
          política de privacidade
        </Link>
        .
      </p>

      <h2>Alterações</h2>
      <p>
        Estes termos podem ser atualizados. A data da última atualização fica no
        topo desta página.
      </p>
    </LegalPage>
  )
}

export default TermsPage
