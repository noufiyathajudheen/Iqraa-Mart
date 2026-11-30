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
import type { Route } from "./+types/products"

export async function loader({ request }: Route.LoaderArgs) {
  const filters = readProductFilters(new URL(request.url).searchParams)
  const [productPage, brandList] = await Promise.all([
    getProducts(filters),
    getBrands(),
  ])
  return { filters, productPage, brandList }
}

export function meta() {
  return [{ title: "All products | Iqraa Mart" }]
}

export default function Products({ loaderData }: Route.ComponentProps) {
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
        title="All products"
        description="Every product from every shop on Iqraa Mart."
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
  return <PageLoadError title="We couldn't load the products" />
}
