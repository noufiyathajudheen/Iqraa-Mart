import { CalendarIcon, MapPinIcon, PackageIcon, StarIcon } from "lucide-react"
import { data, isRouteErrorResponse, Link } from "react-router"

import { ProductListingView } from "~/components/shared/product-listing"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { buttonVariants } from "~/components/ui/button"
import { vendorList } from "~/lib/mock-data/vendors"
import { getApprovedProducts, getProductListing } from "~/lib/products.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/shop-details"

export function loader({ request, params }: Route.LoaderArgs) {
  const vendor = vendorList.find(
    (item) => item.slug === params.slug && item.status === "active"
  )
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }

  const vendorProducts = getApprovedProducts().filter(
    (product) => product.vendorId === vendor.id
  )

  const url = new URL(request.url)
  const listing = getProductListing(url.searchParams, { vendorId: vendor.id })

  return {
    shop: {
      name: vendor.name,
      slug: vendor.slug,
      description: vendor.description,
      location: vendor.location,
      rating: vendor.rating,
      joinedOn: vendor.joinedOn,
      productCount: vendorProducts.length,
    },
    listing,
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Shop not found | Iqraa Mart" }]
  }
  return [
    { title: `${loaderData.shop.name} | Iqraa Mart` },
    { name: "description", content: loaderData.shop.description },
  ]
}

const metaItemStyle = "flex items-center gap-1.5 text-muted-foreground"

type ShopHeaderProps = {
  shop: {
    name: string
    description: string
    location: string
    rating: number
    joinedOn: string
    productCount: number
  }
}

function ShopHeader({ shop }: ShopHeaderProps) {
  const productWord = shop.productCount === 1 ? "product" : "products"
  const initial = shop.name.charAt(0).toUpperCase()

  return (
    <section className="dark mt-4 flex flex-col gap-4 rounded-lg border bg-background p-5 text-foreground sm:flex-row sm:items-center sm:gap-6 md:p-8">
      <div
        aria-hidden="true"
        className="flex size-16 shrink-0 items-center justify-center rounded-md bg-primary text-2xl font-semibold text-primary-foreground md:size-20 md:text-3xl"
      >
        {initial}
      </div>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-4xl">
          {shop.name}
        </h1>
        <p className="mt-1.5 max-w-2xl text-muted-foreground">
          {shop.description}
        </p>
        <dl className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <div>
            <dt className="sr-only">Rating</dt>
            <dd className="flex items-center gap-1.5 font-medium tabular-nums">
              <StarIcon
                aria-hidden="true"
                className="size-4 fill-accent text-accent"
              />
              {shop.rating.toFixed(1)}
              <span className="sr-only"> out of 5</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Location</dt>
            <dd className={metaItemStyle}>
              <MapPinIcon aria-hidden="true" className="size-4" />
              {shop.location}
            </dd>
          </div>
          <div>
            <dt className="sr-only">Products</dt>
            <dd className={cn(metaItemStyle, "tabular-nums")}>
              <PackageIcon aria-hidden="true" className="size-4" />
              {shop.productCount} {productWord}
            </dd>
          </div>
          <div>
            <dt className="sr-only">Selling since</dt>
            <dd className={metaItemStyle}>
              <CalendarIcon aria-hidden="true" className="size-4" />
              Since {formatDate(shop.joinedOn)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

function EmptyShop() {
  return (
    <div className="border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No products yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        This shop hasn't listed anything. Check back soon.
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Browse all products
      </Link>
    </div>
  )
}

export default function ShopDetails({ loaderData }: Route.ComponentProps) {
  const { shop, listing } = loaderData

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/shops" />}>Shops</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{shop.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <ShopHeader shop={shop} />

      <h2 className="mt-10 mb-6 text-xl font-semibold tracking-tight md:mt-14">
        Products from {shop.name}
      </h2>
      {shop.productCount === 0 ? (
        <EmptyShop />
      ) : (
        <ProductListingView listing={listing} showCategoryFilter />
      )}
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Shop not found" : "We couldn't load this shop"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "This shop doesn't exist or isn't open right now."
          : "Please refresh the page or try again later."}
      </p>
      <Link
        to="/shops"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        See all shops
      </Link>
    </div>
  )
}
