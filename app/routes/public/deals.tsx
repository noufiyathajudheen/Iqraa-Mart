import { useQuery } from "@tanstack/react-query"

import { PageHeader } from "~/components/shared/page-header"
import { PageLoadError } from "~/components/shared/page-states"
import { ProductListingView } from "~/components/shared/product-listing"
import {
  brandListQuery,
  getBrands,
  getProducts,
  productListQuery,
  readProductFilters,
  toBrandChoices,
} from "~/lib/api/catalog"
import type { Route } from "./+types/deals"

export async function loader({ request }: Route.LoaderArgs) {
  const filters = readProductFilters(new URL(request.url).searchParams)
  filters.onSale = true
  if (!new URL(request.url).searchParams.has("sort")) {
    filters.ordering = "-discount_percent"
  }
  const [productPage, brandList] = await Promise.all([
    getProducts(filters),
    getBrands(),
  ])
  return { filters, productPage, brandList }
}

export function meta() {
  return [
    { title: "Deals | Iqraa Mart" },
    {
      name: "description",
      content: "Products on sale from shops on Iqraa Mart.",
    },
  ]
}

export default function Deals({ loaderData }: Route.ComponentProps) {
  const { filters } = loaderData
  const productResult = useQuery({
    ...productListQuery(filters),
    initialData: loaderData.productPage,
  })
  const brandResult = useQuery({
    ...brandListQuery,
    initialData: loaderData.brandList,
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader
        isLarge
        title="Deals"
        description="Products selling below their usual price right now."
      />
      <div className="mt-8 md:mt-12">
        <ProductListingView
          productPage={productResult.data}
          page={filters.page}
          brandChoices={toBrandChoices(brandResult.data)}
        />
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return <PageLoadError title="We couldn't load the deals" />
}
