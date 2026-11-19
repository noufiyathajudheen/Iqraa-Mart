import { MapPinIcon, StarIcon } from "lucide-react"
import { Link } from "react-router"

import { ProductListingView } from "~/components/shared/product-listing"
import { categoryList } from "~/lib/mock-data/categories"
import { vendorList } from "~/lib/mock-data/vendors"
import { getProductListing } from "~/lib/products.server"
import type { Route } from "./+types/search"

function findMatchingShops(searchText: string) {
  const activeVendors = vendorList.filter(
    (vendor) => vendor.status === "active"
  )
  if (searchText === "") {
    return activeVendors
  }
  return activeVendors.filter((vendor) => {
    const searchableText = [vendor.name, vendor.description, vendor.location]
      .join(" ")
      .toLowerCase()
    return searchableText.includes(searchText)
  })
}

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim()
  const searchScope = url.searchParams.get("in") ?? "all"

  if (searchScope === "shops") {
    const shops = findMatchingShops(searchText.toLowerCase()).map((vendor) => ({
      id: vendor.id,
      slug: vendor.slug,
      name: vendor.name,
      description: vendor.description,
      location: vendor.location,
      rating: vendor.rating,
    }))
    return { searchText, scopeName: "shops", shops, listing: null }
  }

  const category = categoryList.find((item) => item.slug === searchScope)
  const listing = getProductListing(url.searchParams, {
    categorySlug: category ? category.slug : undefined,
  })

  return {
    searchText,
    scopeName: category ? category.name : null,
    shops: null,
    listing,
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (loaderData && loaderData.searchText) {
    return [{ title: `"${loaderData.searchText}" | Iqraa Mart search` }]
  }
  return [{ title: "Search | Iqraa Mart" }]
}

type ShopResult = {
  id: string
  slug: string
  name: string
  description: string
  location: string
  rating: number
}

function ShopResults({ shops }: { shops: ShopResult[] }) {
  if (shops.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <h2 className="text-lg font-medium">No shops match your search</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check the spelling or search for a product instead.
        </p>
      </div>
    )
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {shops.map((shop) => (
        <li
          key={shop.id}
          className="relative rounded-xl border bg-card p-4 text-card-foreground outline-offset-2 outline-ring has-[a:focus-visible]:outline-2"
        >
          <h2 className="text-base font-medium">
            <Link
              to={`/store/${shop.slug}`}
              className="outline-none after:absolute after:inset-0"
            >
              {shop.name}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {shop.description}
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1 tabular-nums">
              <StarIcon
                aria-hidden="true"
                className="size-4 fill-accent text-accent"
              />
              <span className="sr-only">Rated</span>
              {shop.rating.toFixed(1)}
            </span>
            <span className="flex items-center gap-1">
              <MapPinIcon aria-hidden="true" className="size-4" />
              {shop.location}
            </span>
          </p>
        </li>
      ))}
    </ul>
  )
}

export default function Search({ loaderData }: Route.ComponentProps) {
  const { searchText, scopeName, shops, listing } = loaderData

  let title = "Search"
  if (searchText) {
    title = `Results for "${searchText}"`
  }

  let description = "Search every product on Iqraa Mart."
  if (scopeName === "shops") {
    description = "Showing shops."
  } else if (scopeName) {
    description = `Showing products in ${scopeName}.`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight break-words">
        {title}
      </h1>
      <p className="mt-1 text-muted-foreground">{description}</p>
      <div className="mt-6 md:mt-8">
        {shops && <ShopResults shops={shops} />}
        {listing && (
          <ProductListingView
            listing={listing}
            showCategoryFilter={scopeName === null}
          />
        )}
      </div>
    </div>
  )
}
