import PhoneItem from "@/app/_components/phone-item"
import ServiceItem from "@/app/_components/service-item"
import SidebarSheet from "@/app/_components/sidebar-sheet"
import { Button } from "@/app/_components/ui/button"
import { Sheet, SheetTrigger } from "@/app/_components/ui/sheet"
import ReviewDialog from "@/app/_components/review-dialog"
import ReviewItem from "@/app/_components/review-item"
import { getBarbershopWithServices } from "@/app/_data/get-barbershops"
import {
  getBarbershopReviews,
  getReviewEligibility,
} from "@/app/_data/get-reviews"
import { getBarbershopWeekday } from "@/app/_constants/booking"
import {
  WEEK_ORDER,
  WEEKDAY_NAMES,
  getDaySchedule,
  minutesToTime,
} from "@/app/_lib/opening-hours"
import { formatRating, formatReviewCount } from "@/app/_lib/rating"
import { cn } from "@/app/_lib/utils"
import { ChevronLeftIcon, MapPinIcon, MenuIcon, StarIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

interface BarbershopPageProps {
  params: Promise<{
    id: string
  }>
}

const BarbershopPage = async (props: BarbershopPageProps) => {
  const params = await props.params
  const barbershop = await getBarbershopWithServices(params.id)

  if (!barbershop) {
    return notFound()
  }

  const today = getBarbershopWeekday(new Date())
  const [{ summary, reviews }, eligibility] = await Promise.all([
    getBarbershopReviews(barbershop.id),
    getReviewEligibility(barbershop.id),
  ])

  return (
    <div>
      {/* IMAGEM */}
      <div className="relative h-[250px] w-full">
        <Image
          alt={barbershop.name}
          src={barbershop?.imageUrl}
          fill
          className="object-cover"
        />

        <Button
          size="icon"
          variant="secondary"
          className="absolute left-4 top-4"
          asChild
        >
          <Link href="/">
            <ChevronLeftIcon />
          </Link>
        </Button>

        <Sheet>
          <SheetTrigger asChild>
            <Button
              size="icon"
              variant="outline"
              className="absolute right-4 top-4"
            >
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SidebarSheet />
        </Sheet>
      </div>

      {/* TÍTULO */}
      <div className="border-b border-solid p-5">
        <h1 className="mb-3 text-xl font-bold">{barbershop.name}</h1>
        <div className="mb-2 flex items-center gap-2">
          <MapPinIcon className="text-primary" size={18} />
          <p className="text-sm">{barbershop?.address}</p>
        </div>

        <div className="flex items-center gap-2">
          <StarIcon className="fill-primary text-primary" size={18} />
          <p className="text-sm">
            {summary.average === null
              ? "Sem avaliações ainda"
              : `${formatRating(summary.average)} (${formatReviewCount(summary.count)})`}
          </p>
        </div>
      </div>

      {/* DESCRIÇÃO */}
      <div className="space-y-2 border-b border-solid p-5">
        <h2 className="text-xs font-bold uppercase text-gray-400">Sobre nós</h2>
        <p className="text-justify text-sm">{barbershop?.description}</p>
      </div>

      {/* SERVIÇOS */}
      <div className="space-y-3 border-b border-solid p-5">
        <h2 className="text-xs font-bold uppercase text-gray-400">Serviços</h2>
        <div className="space-y-3">
          {barbershop.services.map((service) => (
            <ServiceItem
              key={service.id}
              barbershop={{
                name: barbershop.name,
                slotDuration: barbershop.slotDuration,
                openingHours: barbershop.openingHours,
              }}
              service={service}
            />
          ))}
        </div>
      </div>

      {/* HORÁRIO DE FUNCIONAMENTO */}
      <div className="space-y-3 border-b border-solid p-5">
        <h2 className="text-xs font-bold uppercase text-gray-400">
          Horário de funcionamento
        </h2>
        <ul className="space-y-1 text-sm">
          {WEEK_ORDER.map((weekday) => {
            const day = getDaySchedule(barbershop, weekday)
            const isToday = weekday === today
            return (
              <li
                key={weekday}
                className={cn(
                  "flex justify-between",
                  isToday ? "font-bold" : "text-gray-400",
                )}
              >
                <span>
                  {WEEKDAY_NAMES[weekday]}
                  {isToday && " (hoje)"}
                </span>
                <span>
                  {day
                    ? `${minutesToTime(day.opensAt)} – ${minutesToTime(day.closesAt)}`
                    : "Fechado"}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      {/* AVALIAÇÕES */}
      <div className="space-y-3 border-b border-solid p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase text-gray-400">
            Avaliações
          </h2>
          {eligibility.canReview && (
            <ReviewDialog
              barbershopId={barbershop.id}
              barbershopName={barbershop.name}
              review={eligibility.review}
            />
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="text-sm text-gray-400">
            Ninguém avaliou esta barbearia ainda.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>

      {/* CONTATO */}
      <div className="space-y-3 p-5">
        {barbershop.phones.map((phone) => (
          <PhoneItem key={phone} phone={phone} />
        ))}
      </div>
    </div>
  )
}

export default BarbershopPage
