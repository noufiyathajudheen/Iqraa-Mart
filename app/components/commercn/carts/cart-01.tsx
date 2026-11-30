import type { ReactNode } from "react"
import { Minus, Plus, Trash2 } from "lucide-react"
import { Link } from "react-router"

import { Card, CardDescription, CardTitle } from "~/components/ui/card"
import { Button } from "~/components/ui/button"
import { productPhotoStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"

export type ShoppingCartOneItem = {
  name: string
  image: string
  price: number
  quantity: number
  category?: string
  href?: string
  maxQuantity?: number
}

type ShoppingCartOneProps = {
  item: ShoppingCartOneItem
  onQuantityChange?: (quantity: number) => void
  onRemove?: () => void
  disabled?: boolean
  className?: string
  children?: ReactNode
}

export function ShoppingCartOne({
  item,
  onQuantityChange,
  onRemove,
  disabled = false,
  className,
  children,
}: ShoppingCartOneProps) {
  const { quantity } = item
  const canDecrease = quantity > 1
  const canIncrease =
    item.maxQuantity === undefined || quantity < item.maxQuantity

  const image = <img src={item.image} alt="" className={productPhotoStyle} />

  return (
    <Card
      className={cn(
        "w-full flex-row gap-4 rounded-xl border-0 bg-muted p-4 shadow-none",
        className
      )}
    >
      {item.href ? (
        <Link
          to={item.href}
          tabIndex={-1}
          aria-hidden="true"
          className="isolate h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-muted sm:h-36 sm:w-36"
        >
          {image}
        </Link>
      ) : (
        <div className="isolate h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-muted sm:h-36 sm:w-36">
          {image}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col space-y-4">
        <div className="flex gap-4">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg font-medium tracking-tight">
              {item.href ? (
                <Link
                  to={item.href}
                  className="rounded-sm underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
                >
                  {item.name}
                </Link>
              ) : (
                item.name
              )}
            </CardTitle>
            {item.category && (
              <CardDescription className="mt-0.5 text-sm">
                {item.category}
              </CardDescription>
            )}
          </div>

          {onRemove && (
            <Button
              size="icon"
              variant="ghost"
              disabled={disabled}
              onClick={onRemove}
              aria-label={`Remove ${item.name} from cart`}
              className="-mt-2 -mr-2 size-11 text-muted-foreground pointer-fine:hover:text-destructive"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center rounded-full border border-input bg-card text-foreground">
            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-full hover:bg-muted"
              disabled={disabled || !onQuantityChange || !canDecrease}
              onClick={() => onQuantityChange?.(quantity - 1)}
              aria-label={`Decrease quantity of ${item.name}`}
            >
              <Minus aria-hidden="true" className="h-4 w-4" />
            </Button>
            <span
              aria-live="polite"
              className="w-8 text-center text-sm font-medium tabular-nums"
            >
              <span className="sr-only">Quantity </span>
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-full hover:bg-muted"
              disabled={disabled || !onQuantityChange || !canIncrease}
              onClick={() => onQuantityChange?.(quantity + 1)}
              aria-label={`Increase quantity of ${item.name}`}
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>

          <p className="text-lg font-medium tabular-nums">
            <span className="sr-only">Line total </span>
            {formatPrice(item.price * quantity)}
          </p>
        </div>

        {children}
      </div>
    </Card>
  )
}
