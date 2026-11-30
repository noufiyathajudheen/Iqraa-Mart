import { StarIcon } from "lucide-react"

import { cn } from "~/lib/utils"

type RatingProps = {
  rating: number
  reviewCount?: number
  className?: string
}

export function Rating({ rating, reviewCount, className }: RatingProps) {
  const reviewWord = reviewCount === 1 ? "review" : "reviews"

  return (
    <p
      className={cn(
        "flex items-center gap-1 text-xs text-muted-foreground tabular-nums",
        className
      )}
    >
      <StarIcon
        aria-hidden="true"
        className="size-3.5 fill-accent text-accent"
      />
      <span className="font-medium text-foreground">
        <span className="sr-only">Rated </span>
        {rating.toFixed(1)}
        <span className="sr-only"> out of 5</span>
      </span>
      {reviewCount !== undefined && (
        <span>
          ({reviewCount}
          <span className="sr-only"> {reviewWord}</span>)
        </span>
      )}
    </p>
  )
}
