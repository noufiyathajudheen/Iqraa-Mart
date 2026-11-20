import { MapPinIcon, PackageIcon, StarIcon } from "lucide-react"
import { Link } from "react-router"

import { buttonVariants } from "~/components/ui/button"
import { vendorList } from "~/lib/mock-data/vendors"
import { getApprovedProducts } from "~/lib/products.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/shops"
import { PageHeader } from "~/components/shared/page-header"

type ShopSummary = {
  id: string
  slug: string
  name: string
  description: string
  location: string
  rating: number
  productCount: number
  imageUrls: string[]
}

const previewImageCount = 3

export function loader() {
  const approvedProducts = getApprovedProducts()
  const activeVendors = vendorList.filter(
    (vendor) => vendor.status === "active"
  )

  const shops: ShopSummary[] = activeVendors.map((vendor) => {
    const shopProducts = approvedProducts.filter(
      (product) => product.vendorId === vendor.id
    )
    return {
      id: vendor.id,
      slug: vendor.slug,
      name: vendor.name,
      description: vendor.description,
      location: vendor.location,
      rating: vendor.rating,
      productCount: shopProducts.length,
      imageUrls: shopProducts
        .slice(0, previewImageCount)
        .map((product) => product.imageUrl),
    }
  })

  shops.sort((first, second) => second.rating - first.rating)

  return { shops }
}

export function meta() {
  return [
    { title: "Shops | Iqraa Mart" },
    {
      name: "description",
      content: "Browse the independent shops selling on Iqraa Mart.",
    },
  ]
}

function ShopCard({ shop }: { shop: ShopSummary }) {
  const productWord = shop.productCount === 1 ? "product" : "products"

  const emptySlots: number[] = []
  for (let slot = shop.imageUrls.length; slot < previewImageCount; slot++) {
    emptySlots.push(slot)
  }

  return (
    <article className="group relative flex w-full flex-col p-4 outline-offset-[-2px] outline-ring has-[a:focus-visible]:outline-2">
      <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-sm">
        {shop.imageUrls.map((imageUrl) => (
          <img
            key={imageUrl}
            src={imageUrl}
            alt=""
            loading="lazy"
            className="aspect-square w-full bg-muted object-cover"
          />
        ))}
        {emptySlots.map((slot) => (
          <div
            key={slot}
            aria-hidden="true"
            className="aspect-square bg-muted"
          />
        ))}
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <h2 className="text-lg font-semibold tracking-tight">
          <Link
            to={`/store/${shop.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {shop.name}
          </Link>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{shop.description}</p>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 tabular-nums">
            <StarIcon
              aria-hidden="true"
              className="size-4 fill-accent text-accent"
            />
            <span className="sr-only">Rated</span>
            {shop.rating.toFixed(1)}
            <span className="sr-only">out of 5</span>
          </span>
          <span className="flex items-center gap-1">
            <MapPinIcon aria-hidden="true" className="size-4" />
            {shop.location}
          </span>
          <span className="flex items-center gap-1 tabular-nums">
            <PackageIcon aria-hidden="true" className="size-4" />
            {shop.productCount} {productWord}
          </span>
        </p>
      </div>
    </article>
  )
}

function EmptyShops() {
  return (
    <div className="border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No shops are open yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Be one of the first sellers on Iqraa Mart.
      </p>
      <Link
        to="/sell"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Open a shop
      </Link>
    </div>
  )
}

export default function Shops({ loaderData }: Route.ComponentProps) {
  const { shops } = loaderData

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <PageHeader
        title="Shops"
        description="Independent shops selling on Iqraa Mart, highest rated first."
      />

      <div className="mt-6 md:mt-8">
        {shops.length === 0 ? (
          <EmptyShops />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <li
                key={shop.id}
                className="flex overflow-hidden rounded-lg border bg-card"
              >
                <ShopCard shop={shop} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
