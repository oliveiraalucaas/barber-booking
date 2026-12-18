import { StarIcon } from "lucide-react"
import { cn } from "../_lib/utils"

interface RatingStarsProps {
  rating: number
  size?: number
}

// Cinco estrelas, preenchidas até a nota
const RatingStars = ({ rating, size = 14 }: RatingStarsProps) => (
  <div className="flex gap-0.5" aria-label={`Nota ${rating} de 5`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <StarIcon
        key={star}
        size={size}
        className={cn(
          "text-primary",
          star <= Math.round(rating) ? "fill-primary" : "opacity-40",
        )}
      />
    ))}
  </div>
)

export default RatingStars
