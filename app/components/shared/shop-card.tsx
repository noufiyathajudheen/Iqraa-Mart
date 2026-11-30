import { MapPinIcon } from "lucide-react"
import { Link } from "react-router"

import { Rating } from "~/components/shared/rating"
import { SellerAvatar } from "~/components/shared/seller-avatar"
import type { ApiSeller } from "~/lib/api/types"
import { productPhotoStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

const previewCount = 3

type ShopCardProps = {
  seller: ApiSeller
  headingLevel?: "h2" | "h3"
  isWide?: boolean
}

export function ShopCard({
  seller,
  headingLevel = "h2",
  isWide = false,
}: ShopCardProps) {
  const Heading = headingLevel
  const previewList = (seller.preview_images ?? []).slice(0, previewCount)
  const productWord = seller.product_count === 1 ? "product" : "products"

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl bg-muted outline-offset-4 outline-ring has-[a:focus-visible]:outline-2",
        isWide && "md:grid md:grid-cols-[1fr_2fr] md:items-center"
      )}
    >
      {previewList.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-3 gap-px bg-background",
            isWide && "md:order-last"
          )}
        >
          {previewList.map((imageUrl) => (
            <div
              key={imageUrl}
              className="isolate aspect-square overflow-hidden bg-muted"
            >
              <img
                src={imageUrl}
                alt=""
                loading="lazy"
                className={cn(
                  productPhotoStyle,
                  "transition-transform duration-700 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-[1.04]"
                )}
              />
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-1 items-center gap-4 p-4 md:p-5">
        <SellerAvatar
          storeName={seller.store_name}
          logo={seller.logo ?? null}
          className="size-12"
        />
        <div className="min-w-0 flex-1">
          <Heading className="truncate text-lg font-semibold tracking-tight">
            <Link
              to={`/shops/${seller.store_slug}`}
              className="underline-offset-4 outline-none after:absolute after:inset-0 pointer-fine:group-hover:underline"
            >
              {seller.store_name}
            </Link>
          </Heading>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {seller.rating !== null && seller.rating > 0 && (
              <Rating rating={seller.rating} />
            )}
            <span className="tabular-nums">
              {seller.product_count} {productWord}
            </span>
            {seller.location && (
              <span className="flex items-center gap-1">
                <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
                {seller.location}
              </span>
            )}
          </div>
        </div>
      </div>
      {!isWide && seller.description && (
        <p className="line-clamp-2 px-4 pb-5 text-sm text-muted-foreground md:px-5">
          {seller.description}
        </p>
      )}
    </article>
  )
}
