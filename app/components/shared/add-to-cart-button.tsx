import { CheckIcon, ShoppingBagIcon } from "lucide-react"
import { useEffect } from "react"
import { useFetcher } from "react-router"

import { Button } from "~/components/ui/button"
import { toast } from "~/components/ui/toast"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { action as cartAction } from "~/routes/customer/cart"

type AddToCartButtonProps = {
  productId: string
  productName: string
  isInStock: boolean
  isCompact?: boolean
  className?: string
}

export function AddToCartButton({
  productId,
  productName,
  isInStock,
  isCompact = false,
  className,
}: AddToCartButtonProps) {
  const fetcher = useFetcher<typeof cartAction>()
  const isAdding = fetcher.state !== "idle"
  const errorMessage = fetcher.data?.error
  const wasAdded = fetcher.state === "idle" && fetcher.data?.error === null

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return
    }
    if (fetcher.data.error) {
      toast.add({ title: fetcher.data.error, type: "error" })
    } else {
      toast.add({
        title: "Added to cart",
        description: productName,
        type: "success",
      })
    }
  }, [fetcher.state, fetcher.data, productName])

  let label = "Add to cart"
  if (isAdding) {
    label = "Adding…"
  } else if (wasAdded) {
    label = "Added to cart"
  }

  const sizeStyle = isCompact ? "size-11" : buttonSizeStyle

  if (!isInStock) {
    return (
      <Button
        disabled
        className={cn(sizeStyle, !isCompact && "w-full", className)}
      >
        {isCompact ? (
          <>
            <ShoppingBagIcon aria-hidden="true" className="size-5" />
            <span className="sr-only">Out of stock: {productName}</span>
          </>
        ) : (
          "Out of stock"
        )}
      </Button>
    )
  }

  return (
    <fetcher.Form
      method="post"
      action="/cart"
      className={cn("relative z-10", className)}
    >
      <input type="hidden" name="intent" value="add" />
      <input type="hidden" name="productId" value={productId} />
      <Button
        type="submit"
        disabled={isAdding}
        aria-label={isCompact ? `${label}: ${productName}` : undefined}
        className={cn(sizeStyle, !isCompact && "w-full")}
      >
        {wasAdded ? (
          <CheckIcon aria-hidden="true" className={isCompact ? "size-5" : ""} />
        ) : (
          <ShoppingBagIcon
            aria-hidden="true"
            className={isCompact ? "size-5" : ""}
          />
        )}
        {!isCompact && label}
      </Button>
      <p
        role="status"
        className={cn("mt-1.5 text-sm empty:hidden", isCompact && "sr-only")}
      >
        {errorMessage}
      </p>
    </fetcher.Form>
  )
}
