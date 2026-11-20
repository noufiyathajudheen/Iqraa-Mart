import { ProductListingView } from "~/components/shared/product-listing"
import { getProductListing } from "~/lib/products.server"
import type { Route } from "./+types/products"
import { PageHeader } from "~/components/shared/page-header"

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  return getProductListing(url.searchParams)
}

export function meta() {
  return [{ title: "All products | Iqraa Mart" }]
}

export default function Products({ loaderData }: Route.ComponentProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <PageHeader
        title="All products"
        description="Every product from every shop on Iqraa Mart."
      />
      <div className="mt-6 md:mt-8">
        <ProductListingView listing={loaderData} showCategoryFilter />
      </div>
    </div>
  )
}
