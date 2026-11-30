import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { HeartIcon, ShoppingBagIcon } from "lucide-react"
import { Link } from "react-router"

import { PageHeader } from "~/components/shared/page-header"
import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import { ProductCard } from "~/components/shared/product-card"
import { Button, buttonVariants } from "~/components/ui/button"
import { toast } from "~/components/ui/toast"
import { addCartItem } from "~/lib/api/cart"
import { productQuery } from "~/lib/api/catalog"
import { getErrorMessage } from "~/lib/api/client"
import { toWishlistCardData, wishlistQuery } from "~/lib/api/wishlist"
import type { ProductCardData } from "~/lib/product-listing"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

export function meta() {
  return [{ title: "Wishlist | Iqraa Mart" }]
}

function EmptyWishlist() {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center">
      <HeartIcon aria-hidden="true" className="size-10 text-muted-foreground" />
      <h2 className="mt-4 text-xl font-semibold">Your wishlist is empty</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Tap the heart on any product to save it here for later.
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Browse products
      </Link>
    </div>
  )
}

function WishlistAction({ product }: { product: ProductCardData }) {
  const queryClient = useQueryClient()
  const productResult = useQuery(productQuery(product.slug))
  const variantList = productResult.data ? productResult.data.variants : []

  const addMutation = useMutation({
    mutationFn: (variantId: string) => addCartItem(variantId, 1),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      toast.add({
        title: "Added to cart",
        description: product.name,
        type: "success",
      })
    },
    onError(error) {
      toast.add({ title: getErrorMessage(error), type: "error" })
    },
  })

  if (!product.hasStock) {
    return (
      <Button
        type="button"
        variant="outline"
        disabled
        className={cn(buttonSizeStyle, "w-full")}
      >
        Out of stock
      </Button>
    )
  }

  if (variantList.length === 1) {
    return (
      <Button
        type="button"
        disabled={addMutation.isPending}
        onClick={() => addMutation.mutate(variantList[0].id)}
        aria-label={`Add ${product.name} to cart`}
        className={cn(buttonSizeStyle, "w-full")}
      >
        <ShoppingBagIcon aria-hidden="true" />
        {addMutation.isPending ? "Adding..." : "Add to cart"}
      </Button>
    )
  }

  return (
    <Link
      to={`/product/${product.slug}`}
      aria-label={`Choose options for ${product.name}`}
      className={cn(
        buttonVariants({ variant: "outline" }),
        buttonSizeStyle,
        "w-full"
      )}
    >
      Choose options
    </Link>
  )
}

function WishlistContent() {
  const wishlistResult = useQuery(wishlistQuery)

  if (wishlistResult.isPending) {
    return <LoadingState label="Loading your wishlist" />
  }

  if (wishlistResult.isError) {
    return (
      <ErrorState
        title="We couldn't load your wishlist"
        error={wishlistResult.error}
        onRetry={() => wishlistResult.refetch()}
      />
    )
  }

  const productList = wishlistResult.data.map(toWishlistCardData)

  if (productList.length === 0) {
    return <EmptyWishlist />
  }

  const countText =
    productList.length === 1
      ? "1 saved item"
      : `${productList.length} saved items`

  return (
    <>
      <p role="status" className="mb-4 text-sm text-muted-foreground">
        {countText}
      </p>
      <div className={cn(productGridStyle, "md:grid-cols-3 lg:grid-cols-4")}>
        {productList.map((product) => (
          <div key={product.id} className="flex flex-col gap-3">
            <ProductCard
              product={product}
              headingLevel="h2"
              className="flex-1"
            />
            <WishlistAction product={product} />
          </div>
        ))}
      </div>
    </>
  )
}

export default function Wishlist() {
  const user = useAppSelector((state) => state.auth.user)

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader isLarge title="Wishlist" />
      <div className="mt-6">
        {user ? (
          <WishlistContent />
        ) : (
          <SignInPrompt
            title="Sign in to see your wishlist"
            description="Your wishlist is saved to your account, so it follows you across devices."
          />
        )}
      </div>
    </div>
  )
}
