import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { HeartIcon } from "lucide-react"
import { useLocation, useNavigate } from "react-router"

import { toast } from "~/components/ui/toast"
import { getErrorMessage } from "~/lib/api/client"
import {
  addToWishlist,
  removeFromWishlist,
  wishlistQuery,
} from "~/lib/api/wishlist"
import { cn } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

type WishlistButtonProps = {
  productId: string
  productName: string
  className?: string
}

export function useWishlist() {
  const user = useAppSelector((state) => state.auth.user)
  const wishlistResult = useQuery({ ...wishlistQuery, enabled: user !== null })
  const itemList = user && wishlistResult.data ? wishlistResult.data : []
  return { user, itemList }
}

export function WishlistButton({
  productId,
  productName,
  className,
}: WishlistButtonProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { user, itemList } = useWishlist()

  const savedMutation = useMutation({
    mutationFn: (shouldSave: boolean) =>
      shouldSave ? addToWishlist(productId) : removeFromWishlist(productId),
    onSuccess(_response, shouldSave) {
      toast.add({
        title: shouldSave ? "Saved to wishlist" : "Removed from wishlist",
        description: productName,
        type: "success",
      })
    },
    onError(error) {
      toast.add({ title: getErrorMessage(error), type: "error" })
    },
    onSettled() {
      return queryClient.invalidateQueries({ queryKey: ["wishlist"] })
    },
  })

  let isSaved = itemList.some((item) => item.product_id === productId)
  if (savedMutation.isPending) {
    isSaved = savedMutation.variables
  }

  const label = isSaved
    ? `Remove ${productName} from wishlist`
    : `Save ${productName} to wishlist`

  function handleClick() {
    if (!user) {
      const redirectTo = encodeURIComponent(location.pathname + location.search)
      navigate(`/login?redirectTo=${redirectTo}`)
      return
    }
    savedMutation.mutate(!isSaved)
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        disabled={savedMutation.isPending}
        aria-label={label}
        aria-pressed={isSaved}
        className="group/wish flex size-11 cursor-pointer items-center justify-center rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-card text-card-foreground transition-colors pointer-fine:group-hover/wish:bg-secondary">
          <HeartIcon
            aria-hidden="true"
            className={cn("size-4", isSaved && "fill-primary text-primary")}
          />
        </span>
      </button>
    </div>
  )
}
