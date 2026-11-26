import { HeartIcon } from "lucide-react"
import { useFetcher, useRouteLoaderData } from "react-router"

import { toast } from "~/components/ui/toast"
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

  function showToast() {
    let title = "Saved to wishlist"
    if (isSaved) {
      title = "Removed from wishlist"
    }
    toast.add({ title, description: productName, type: "success" })
  }

  return (
    <fetcher.Form
      method="post"
      action="/wishlist"
      onSubmit={showToast}
      className={className}
    >
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        aria-label={label}
        aria-pressed={isSaved}
        className="group/wish flex size-11 cursor-pointer items-center justify-center rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-card text-card-foreground ring-1 ring-border transition-colors pointer-fine:group-hover/wish:ring-foreground/30">
          <HeartIcon
            aria-hidden="true"
            className={cn("size-4", isSaved && "fill-primary text-primary")}
          />
        </span>
      </button>
    </fetcher.Form>
  )
}
