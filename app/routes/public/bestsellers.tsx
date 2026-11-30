import { useQuery } from "@tanstack/react-query"
import { Link, useNavigation } from "react-router"

import { CategoryFilter } from "~/components/shared/category-filter"
import { PageHeader } from "~/components/shared/page-header"
import { PageLoadError } from "~/components/shared/page-states"
import { ProductCard } from "~/components/shared/product-card"
import { buttonVariants } from "~/components/ui/button"
import {
  categoryListQuery,
  getProducts,
  productListQuery,
  readProductFilters,
  toProductCardData,
} from "~/lib/api/catalog"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/bestsellers"

const bestsellerCount = 12

export async function loader({ request }: Route.LoaderArgs) {
  const searchParams = new URL(request.url).searchParams
  const filters = readProductFilters(searchParams)
  filters.ordering = "-sold_count"
  filters.page = 1
  filters.pageSize = bestsellerCount
  const productPage = await getProducts(filters)
  return { filters, productPage }
}

export function meta() {
  return [
    { title: "Bestsellers | Iqraa Mart" },
    {
      name: "description",
      content: "The products shoppers buy most on Iqraa Mart.",
    },
  ]
}

function EmptyBestsellers() {
  return (
    <div className="rounded-xl bg-muted px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No bestsellers yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Once shoppers start buying, the most popular products will show up here.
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

export default function Bestsellers({ loaderData }: Route.ComponentProps) {
  const { filters } = loaderData
  const navigation = useNavigation()
  const isLoading =
    navigation.state === "loading" &&
    navigation.location.pathname === "/bestsellers"

  const productResult = useQuery({
    ...productListQuery(filters),
    initialData: loaderData.productPage,
  })
  const categoryResult = useQuery(categoryListQuery)
  const categoryList = (categoryResult.data ?? []).filter(
    (category) => category.product_count > 0
  )
  const productList = productResult.data.results.filter(
    (product) => product.sold_count > 0
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader
        isLarge
        title="Bestsellers"
        description="Ranked by how many units shoppers have bought."
      />

      {categoryList.length > 0 && (
        <div className="mt-6">
          <CategoryFilter
            label="Bestseller categories"
            pagePath="/bestsellers"
            categories={categoryList}
            selectedSlug={filters.categoryList[0] ?? null}
          />
        </div>
      )}

      <div className="mt-8 md:mt-12">
        {productList.length === 0 ? (
          <EmptyBestsellers />
        ) : (
          <ol
            aria-busy={isLoading}
            className={cn(
              productGridStyle,
              "transition-opacity md:grid-cols-3 lg:grid-cols-4",
              isLoading && "opacity-60"
            )}
          >
            {productList.map((product, index) => (
              <li key={product.id} className="flex flex-col">
                <ProductCard
                  product={toProductCardData(product)}
                  rank={index + 1}
                  className="flex-1"
                />
                {product.sold_count > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {product.sold_count} sold
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return <PageLoadError title="We couldn't load the bestsellers" />
}
