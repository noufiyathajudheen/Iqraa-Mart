import { useQuery } from "@tanstack/react-query"
import { MapPinIcon } from "lucide-react"
import { data, isRouteErrorResponse, Link } from "react-router"

import { ProductListingView } from "~/components/shared/product-listing"
import { Rating } from "~/components/shared/rating"
import { SellerAvatar } from "~/components/shared/seller-avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { buttonVariants } from "~/components/ui/button"
import {
  getProducts,
  getSeller,
  productListQuery,
  readProductFilters,
  sellerQuery,
} from "~/lib/api/catalog"
import { isNotFoundError } from "~/lib/api/client"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/shop-details"

async function loadSeller(storeSlug: string) {
  try {
    return await getSeller(storeSlug)
  } catch (error) {
    if (isNotFoundError(error)) {
      throw data("Shop not found", { status: 404 })
    }
    throw error
  }
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const seller = await loadSeller(params.slug)
  const filters = readProductFilters(new URL(request.url).searchParams)
  filters.sellerList = [seller.store_slug]
  const productPage = await getProducts(filters)
  return { seller, filters, productPage }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Shop not found | Iqraa Mart" }]
  }
  return [
    { title: `${loaderData.seller.store_name} | Iqraa Mart` },
    { name: "description", content: loaderData.seller.description },
  ]
}

export default function ShopDetails({ loaderData }: Route.ComponentProps) {
  const { filters } = loaderData
  const sellerResult = useQuery({
    ...sellerQuery(loaderData.seller.store_slug),
    initialData: loaderData.seller,
  })
  const productResult = useQuery({
    ...productListQuery(filters),
    initialData: loaderData.productPage,
  })
  const seller = sellerResult.data

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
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
            <BreadcrumbPage>{seller.store_name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <section className="mt-6 overflow-hidden rounded-xl bg-muted">
        {seller.banner && (
          <img
            src={seller.banner}
            alt=""
            className="h-40 w-full object-cover md:h-72"
          />
        )}
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center md:p-10">
          <SellerAvatar
            storeName={seller.store_name}
            logo={seller.logo ?? null}
            className="size-20 bg-card"
          />
          <div className="min-w-0">
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
              {seller.store_name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              {seller.rating !== null && seller.rating > 0 && (
                <Rating rating={seller.rating} className="text-sm" />
              )}
              {seller.location && (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
                  {seller.location}
                </p>
              )}
              <p className="text-sm text-muted-foreground tabular-nums">
                {seller.product_count}{" "}
                {seller.product_count === 1 ? "product" : "products"}
              </p>
              {seller.joined_at && (
                <p className="text-sm text-muted-foreground">
                  Selling since {formatDate(seller.joined_at)}
                </p>
              )}
            </div>
            {seller.description && (
              <p className="mt-3 max-w-prose text-sm text-muted-foreground">
                {seller.description}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mt-12 md:mt-16">
        <h2 className="sr-only">Products from {seller.store_name}</h2>
        <ProductListingView
          productPage={productResult.data}
          page={filters.page}
          brandChoices={[]}
          hideShopFilter
        />
      </div>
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
          ? "This shop may have closed, or the link is wrong."
          : "Please refresh the page or try again later."}
      </p>
      <Link
        to="/shops"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Browse all shops
      </Link>
    </div>
  )
}
