import { ShoppingBagIcon, StarIcon } from "lucide-react"
import { Link } from "react-router"

import { AddToCartButton } from "~/components/shared/add-to-cart-button"
import { Price } from "~/components/shared/price"
import { WishlistButton } from "~/components/shared/wishlist-button"
import { buttonVariants } from "~/components/ui/button"
import type { ProductCardData } from "~/lib/product-listing"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

type ProductCardProps = {
  product: ProductCardData
  headingLevel?: "h2" | "h3"
}

export function ProductCard({
  product,
  headingLevel = "h3",
}: ProductCardProps) {
  const Heading = headingLevel
  const productUrl = `/product/${product.slug}`

  return (
    <article className="group relative flex flex-col rounded-xl border bg-card p-2 text-card-foreground outline-offset-2 outline-ring has-[a.product-link:focus-visible]:outline-2 sm:p-3">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
        <img
          src={product.imageUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-105"
        />
        {product.percentOff > 0 && (
          <span className="absolute top-2 left-2 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">
            {product.percentOff}% off
          </span>
        )}
        <WishlistButton
          productId={product.id}
          productName={product.name}
          className="absolute top-1 right-1 z-10"
        />
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3">
        <Heading className="text-sm font-medium sm:text-base">
          <Link
            to={productUrl}
            className="product-link outline-none after:absolute after:inset-0"
          >
            {product.name}
          </Link>
        </Heading>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <span className="sr-only">Sold by </span>
          {product.vendorName}
        </p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground tabular-nums">
          <StarIcon
            aria-hidden="true"
            className="size-4 fill-accent text-accent"
          />
          <span className="sr-only">Rated</span>
          {product.rating.toFixed(1)}
          <span className="sr-only">out of 5,</span>
          <span>({product.reviewCount})</span>
          <span className="sr-only">reviews</span>
        </p>
        <div className="mt-1 mb-3">
          <Price
            price={product.price}
            oldPrice={product.oldPrice}
            size="medium"
          />
        </div>
        <div className="mt-auto">
          {product.hasOptions ? (
            <Link
              to={productUrl}
              tabIndex={-1}
              aria-hidden="true"
              className={cn(
                buttonVariants(),
                buttonSizeStyle,
                "relative z-10 w-full"
              )}
            >
              <ShoppingBagIcon aria-hidden="true" />
              Add to cart
            </Link>
          ) : (
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              isInStock={product.stock > 0}
            />
          )}
        </div>
      </div>
    </article>
  )
}
