"use client"

import { StarIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { saveReview } from "../_actions/save-review"
import { cn } from "../_lib/utils"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog"

const MAX_COMMENT_LENGTH = 500

interface ReviewDialogProps {
  barbershopId: string
  barbershopName: string
  review: { rating: number; comment: string | null } | null
}

const ReviewDialog = ({
  barbershopId,
  barbershopName,
  review,
}: ReviewDialogProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [rating, setRating] = useState(review?.rating ?? 0)
  const [comment, setComment] = useState(review?.comment ?? "")
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async () => {
    setIsSaving(true)
    try {
      const result = await saveReview({ barbershopId, rating, comment })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success(
        review ? "Avaliação atualizada!" : "Obrigado pela avaliação!",
      )
      setIsOpen(false)
    } catch (error) {
      console.error(error)
      toast.error("Erro ao salvar a avaliação. Tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          {review ? "Editar avaliação" : "Avaliar"}
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[90%]">
        <DialogHeader>
          <DialogTitle>Avaliar {barbershopName}</DialogTitle>
          <DialogDescription>Como foi o seu atendimento?</DialogDescription>
        </DialogHeader>

        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              aria-label={`Nota ${star}`}
              aria-pressed={rating === star}
              onClick={() => setRating(star)}
            >
              <StarIcon
                size={32}
                className={cn(
                  "text-primary",
                  star <= rating ? "fill-primary" : "opacity-40",
                )}
              />
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          rows={4}
          placeholder="Conte como foi (opcional)"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="text-right text-xs text-gray-400">
          {comment.length}/{MAX_COMMENT_LENGTH}
        </p>

        <DialogFooter>
          <Button
            className="w-full"
            disabled={rating === 0 || isSaving}
            onClick={handleSubmit}
          >
            {isSaving ? "Salvando..." : "Enviar avaliação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ReviewDialog
