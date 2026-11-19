import { ProductListingView } from "~/components/shared/product-listing"
import { getProductListing } from "~/lib/products.server"
import type { Route } from "./+types/products"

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
      <h1 className="text-3xl font-semibold tracking-tight">All products</h1>
      <p className="mt-1 text-muted-foreground">
        Every product from every shop on Iqraa Mart.
      </p>
      <div className="mt-6 md:mt-8">
        <ProductListingView listing={loaderData} showCategoryFilter />
      </div>
    </div>
  )
}
