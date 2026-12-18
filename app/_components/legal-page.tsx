import Header from "./header"

interface LegalPageProps {
  title: string
  updatedAt: string
  children: React.ReactNode
}

// Layout das páginas de política de privacidade e termos de uso
const LegalPage = ({ title, updatedAt, children }: LegalPageProps) => {
  return (
    <>
      <Header />
      <main className="space-y-4 p-5 text-sm leading-relaxed text-gray-300 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc">
        <h1 className="text-xl font-bold text-white">{title}</h1>
        <p className="text-xs text-gray-400">Última atualização: {updatedAt}</p>
        {children}
      </main>
    </>
  )
}

export default LegalPage
