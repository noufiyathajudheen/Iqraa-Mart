import { cn, formatPrice } from "~/lib/utils"

type PriceProps = {
  price: number
  oldPrice: number | null
  size: "large" | "medium" | "small"
}

export function Price({ price, oldPrice, size }: PriceProps) {
  return (
    <p className="flex items-baseline gap-2 tabular-nums">
      <span className="sr-only">Price</span>
      <span
        className={cn(
          "font-semibold tracking-tight",
          size === "large" && "text-3xl lg:text-4xl",
          size === "medium" && "text-lg",
          size === "small" && "text-sm"
        )}
      >
        {formatPrice(price)}
      </span>
      {oldPrice && (
        <s className="text-sm text-muted-foreground">
          <span className="sr-only">Was</span>
          {formatPrice(oldPrice)}
        </s>
      )}
    </p>
  )
}
