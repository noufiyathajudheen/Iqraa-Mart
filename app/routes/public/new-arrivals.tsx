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
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/new-arrivals"

const newArrivalCount = 12

export async function loader({ request }: Route.LoaderArgs) {
  const searchParams = new URL(request.url).searchParams
  const filters = readProductFilters(searchParams)
  filters.ordering = "-created_at"
  filters.page = 1
  filters.pageSize = newArrivalCount
  const productPage = await getProducts(filters)
  return { filters, productPage }
}

export function meta() {
  return [
    { title: "New arrivals | Iqraa Mart" },
    {
      name: "description",
      content: "The latest products added by shops on Iqraa Mart.",
    },
  ]
}

function EmptyNewArrivals() {
  return (
    <div className="rounded-xl bg-muted px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No new arrivals yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        When shops add new products, they will show up here first.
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

export default function NewArrivals({ loaderData }: Route.ComponentProps) {
  const { filters } = loaderData
  const navigation = useNavigation()
  const isLoading =
    navigation.state === "loading" &&
    navigation.location.pathname === "/new-arrivals"

  const productResult = useQuery({
    ...productListQuery(filters),
    initialData: loaderData.productPage,
  })
  const categoryResult = useQuery(categoryListQuery)
  const categoryList = (categoryResult.data ?? []).filter(
    (category) => category.product_count > 0
  )
  const productList = productResult.data.results

  let allProductsUrl = "/shop?sort=-created_at"
  if (filters.categoryList.length > 0) {
    allProductsUrl = `/category/${filters.categoryList[0]}?sort=-created_at`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader
        isLarge
        title="New arrivals"
        description="The latest products from our shops, newest first."
      />

      {categoryList.length > 0 && (
        <div className="mt-6">
          <CategoryFilter
            label="New arrival categories"
            pagePath="/new-arrivals"
            categories={categoryList}
            selectedSlug={filters.categoryList[0] ?? null}
          />
        </div>
      )}

      <div className="mt-8 md:mt-12">
        {productList.length === 0 ? (
          <EmptyNewArrivals />
        ) : (
          <ul
            aria-busy={isLoading}
            className={cn(
              productGridStyle,
              "transition-opacity md:grid-cols-3 lg:grid-cols-4",
              isLoading && "opacity-60"
            )}
          >
            {productList.map((product) => (
              <li key={product.id} className="flex flex-col">
                {product.created_at && (
                  <p className="order-last mt-1 text-xs text-muted-foreground">
                    Added{" "}
                    <time dateTime={product.created_at}>
                      {formatDate(product.created_at)}
                    </time>
                  </p>
                )}
                <ProductCard
                  product={toProductCardData(product)}
                  className="flex-1"
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {productResult.data.next !== null && (
        <div className="mt-10 text-center">
          <Link
            to={allProductsUrl}
            className={cn(
              buttonVariants({ variant: "outline" }),
              buttonSizeStyle
            )}
          >
            See all products by newest
          </Link>
        </div>
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return <PageLoadError title="We couldn't load the new arrivals" />
}
