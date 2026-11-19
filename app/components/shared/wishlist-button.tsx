import { HeartIcon } from "lucide-react"
import { useFetcher, useRouteLoaderData } from "react-router"

import { cn } from "~/lib/utils"
import type { loader as storeLayoutLoader } from "~/routes/layouts/store-layout"

type WishlistButtonProps = {
  productId: string
  productName: string
  className?: string
}

export function WishlistButton({
  productId,
  productName,
  className,
}: WishlistButtonProps) {
  const fetcher = useFetcher()
  const layoutData = useRouteLoaderData<typeof storeLayoutLoader>(
    "routes/layouts/store-layout"
  )
  const wishlistIds = layoutData ? layoutData.wishlistIds : []

  let isSaved = wishlistIds.includes(productId)
  if (fetcher.formData) {
    isSaved = !isSaved
  }

  const label = isSaved
    ? `Remove ${productName} from wishlist`
    : `Save ${productName} to wishlist`

  return (
    <fetcher.Form method="post" action="/wishlist" className={className}>
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        aria-label={label}
        aria-pressed={isSaved}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-card text-card-foreground shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:bg-secondary"
      >
        <HeartIcon
          aria-hidden="true"
          className={cn("size-5", isSaved && "fill-primary text-primary")}
        />
      </button>
    </fetcher.Form>
  )
}
