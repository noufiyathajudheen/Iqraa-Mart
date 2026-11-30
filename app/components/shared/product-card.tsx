import { ImageIcon } from "lucide-react"
import { Link } from "react-router"

import { Rating } from "~/components/shared/rating"
import { WishlistButton } from "~/components/shared/wishlist-button"
import type { ProductCardData } from "~/lib/product-listing"
import { productPhotoStyle } from "~/lib/styles"
import { cn, formatPrice, getSavingPercent } from "~/lib/utils"

type ProductCardProps = {
  product: ProductCardData
  headingLevel?: "h2" | "h3"
  rank?: number
  className?: string
}

function ProductPrice({ product }: { product: ProductCardData }) {
  const hasRange = product.maxPrice > product.price
  const isOnSale = product.compareAtPrice > product.price

  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium tabular-nums md:text-base">
      <span>
        <span className="sr-only">Price </span>
        {hasRange && (
          <span className="text-sm font-normal text-muted-foreground">
            From{" "}
          </span>
        )}
        {formatPrice(product.price)}
      </span>
      {isOnSale && (
        <s className="text-sm font-normal text-muted-foreground">
          <span className="sr-only">Was </span>
          {formatPrice(product.compareAtPrice)}
        </s>
      )}
    </p>
  )
}

export function ProductCard({
  product,
  headingLevel = "h3",
  rank,
  className,
}: ProductCardProps) {
  const Heading = headingLevel
  const savingPercent = getSavingPercent(product.price, product.compareAtPrice)

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-xl outline-offset-4 outline-ring has-[a.product-link:focus-visible]:outline-2",
        className
      )}
    >
      <div className="relative isolate aspect-square overflow-hidden rounded-xl bg-muted">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            className={cn(
              productPhotoStyle,
              "transition-transform duration-700 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-[1.04]",
              !product.hasStock && "opacity-50"
            )}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon aria-hidden="true" className="size-8" />
          </div>
        )}
        {product.hasStock && savingPercent > 0 && (
          <span className="absolute top-3 left-3 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground tabular-nums">
            {savingPercent}% off
          </span>
        )}
        {!product.hasStock && (
          <span className="absolute top-3 left-3 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-card-foreground">
            Out of stock
          </span>
        )}
        <WishlistButton
          productId={product.id}
          productName={product.name}
          className="absolute top-1.5 right-1.5 z-10"
        />
        {rank !== undefined && (
          <span className="absolute bottom-3 left-3 flex h-9 min-w-9 items-center justify-center rounded-full bg-card px-2 text-lg font-semibold text-card-foreground tabular-nums">
            <span className="sr-only">Rank </span>
            {rank}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pt-4">
        <Heading className="line-clamp-2 text-sm leading-snug font-medium md:text-base">
          <Link
            to={`/product/${product.slug}`}
            className="product-link underline-offset-4 outline-none after:absolute after:inset-0 pointer-fine:group-hover:underline"
          >
            {product.name}
          </Link>
        </Heading>
        {product.vendorName && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <span className="sr-only">Sold by </span>
            {product.vendorName}
          </p>
        )}
        <div className="mt-1.5">
          <ProductPrice product={product} />
        </div>
        {product.reviewCount > 0 && (
          <Rating
            rating={product.rating}
            reviewCount={product.reviewCount}
            className="mt-1"
          />
        )}
      </div>
    </article>
  )
}
