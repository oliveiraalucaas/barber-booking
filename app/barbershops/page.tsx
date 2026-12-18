import BarbershopItem from "../_components/barbershop-item"
import Header from "../_components/header"
import Search from "../_components/search"
import { searchBarbershops } from "../_data/get-barbershops"

interface BarbershopsPageProps {
  searchParams: Promise<{
    title?: string
    service?: string
  }>
}

const BarbershopsPage = async (props: BarbershopsPageProps) => {
  const searchParams = await props.searchParams
  const barbershops = await searchBarbershops(searchParams)
  const searchTerm = searchParams.title || searchParams.service

  return (
    <div>
      <Header />
      <div className="my-6 px-5">
        <Search />
      </div>
      <div className="px-5">
        <h2 className="mb-3 mt-6 text-xs font-bold uppercase text-gray-400">
          {searchTerm
            ? `Resultados para "${searchTerm}"`
            : "Todas as barbearias"}
        </h2>
        {barbershops.length === 0 && (
          <p className="text-sm text-gray-400">Nenhuma barbearia encontrada.</p>
        )}
        <div className="grid grid-cols-2 gap-4">
          {barbershops.map((barbershop) => (
            <BarbershopItem key={barbershop.id} barbershop={barbershop} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default BarbershopsPage
