import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import { BarbershopReview } from "../_data/get-reviews"
import RatingStars from "./rating-stars"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Card, CardContent } from "./ui/card"

interface ReviewItemProps {
  review: BarbershopReview
}

const ReviewItem = ({ review }: ReviewItemProps) => {
  const name = review.user.name ?? "Cliente"
  return (
    <Card>
      <CardContent className="space-y-2 p-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={review.user.image ?? undefined} alt={name} />
            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="text-xs text-gray-400">
              {formatDistanceToNow(review.updatedAt, {
                addSuffix: true,
                locale: ptBR,
              })}
            </p>
          </div>
          <RatingStars rating={review.rating} />
        </div>
        {review.comment && (
          <p className="whitespace-pre-line break-words text-sm text-gray-300">
            {review.comment}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export default ReviewItem
