import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"

import { PageHeader } from "~/components/shared/page-header"
import { PageLoadError } from "~/components/shared/page-states"
import { ProductListingView } from "~/components/shared/product-listing"
import { ShopCard } from "~/components/shared/shop-card"
import {
  brandListQuery,
  getBrands,
  getProducts,
  getSellers,
  productListQuery,
  readProductFilters,
  sellerListQuery,
  toBrandChoices,
  type ProductFilters,
} from "~/lib/api/catalog"
import type { ApiBrand, ApiProductPage, ApiSeller } from "~/lib/api/types"
import type { Route } from "./+types/search"

const shopScope = "shops"

export async function loader({ request }: Route.LoaderArgs) {
  const searchParams = new URL(request.url).searchParams
  const isShopSearch = searchParams.get("category") === shopScope
  const filters = readProductFilters(searchParams)

  if (isShopSearch) {
    const sellerList = await getSellers(filters.search)
    return {
      filters,
      isShopSearch,
      sellerList,
      productPage: null,
      brandList: [],
    }
  }

  const [productPage, brandList] = await Promise.all([
    getProducts(filters),
    getBrands(),
  ])
  return { filters, isShopSearch, sellerList: [], productPage, brandList }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (loaderData && loaderData.filters.search) {
    return [{ title: `"${loaderData.filters.search}" | Iqraa Mart search` }]
  }
  return [{ title: "Search | Iqraa Mart" }]
}

function ShopResults({
  search,
  initialSellerList,
}: {
  search: string
  initialSellerList: ApiSeller[]
}) {
  const sellerResult = useQuery({
    ...sellerListQuery(search),
    initialData: initialSellerList,
  })
  const sellerList = sellerResult.data

  if (sellerList.length === 0) {
    return (
      <div className="rounded-xl bg-muted px-6 py-12 text-center">
        <h2 className="text-lg font-medium">No shops match your search</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Try a different shop name, or{" "}
          <Link
            to="/shops"
            className="font-medium text-primary underline-offset-4 pointer-fine:hover:underline"
          >
            browse every shop
          </Link>
          .
        </p>
      </div>
    )
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sellerList.map((seller) => (
        <li key={seller.store_slug}>
          <ShopCard seller={seller} />
        </li>
      ))}
    </ul>
  )
}

type ProductResultsProps = {
  filters: ProductFilters
  initialProductPage: ApiProductPage
  initialBrandList: ApiBrand[]
}

function ProductResults({
  filters,
  initialProductPage,
  initialBrandList,
}: ProductResultsProps) {
  const productResult = useQuery({
    ...productListQuery(filters),
    initialData: initialProductPage,
  })
  const brandResult = useQuery({
    ...brandListQuery,
    initialData: initialBrandList,
  })

  return (
    <ProductListingView
      productPage={productResult.data}
      page={filters.page}
      brandChoices={toBrandChoices(brandResult.data)}
    />
  )
}

export default function Search({ loaderData }: Route.ComponentProps) {
  const { filters, isShopSearch, productPage } = loaderData

  let title = isShopSearch ? "Search shops" : "Search"
  if (filters.search) {
    title = `Results for "${filters.search}"`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader
        isLarge
        title={title}
        description={
          isShopSearch
            ? "Shops on Iqraa Mart that match your search."
            : "Search every product on Iqraa Mart."
        }
      />
      <div className="mt-8 md:mt-12">
        {isShopSearch || !productPage ? (
          <ShopResults
            search={filters.search}
            initialSellerList={loaderData.sellerList}
          />
        ) : (
          <ProductResults
            filters={filters}
            initialProductPage={productPage}
            initialBrandList={loaderData.brandList}
          />
        )}
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return <PageLoadError title="We couldn't load the search results" />
}
