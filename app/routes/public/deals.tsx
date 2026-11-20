import { Link, useNavigation } from "react-router"

import { CategoryFilter } from "~/components/shared/category-filter"
import { ProductCard } from "~/components/shared/product-card"
import { buttonVariants } from "~/components/ui/button"
import { categoryList } from "~/lib/mock-data/categories"
import type { ProductCardData } from "~/lib/product-listing"
import { getApprovedProducts, toProductCardData } from "~/lib/products.server"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/deals"
import { PageHeader } from "~/components/shared/page-header"

function getSaving(product: ProductCardData) {
  if (!product.oldPrice) {
    return 0
  }
  return product.oldPrice - product.price
}

function compareDeals(first: ProductCardData, second: ProductCardData) {
  if (first.percentOff !== second.percentOff) {
    return second.percentOff - first.percentOff
  }
  return getSaving(second) - getSaving(first)
}

function getCategoriesWithDeals() {
  const dealProducts = getApprovedProducts().filter(
    (product) => product.oldPrice !== null
  )
  return categoryList.filter((category) =>
    dealProducts.some((product) => product.categorySlug === category.slug)
  )
}

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const categorySlug = url.searchParams.get("category")
  const selectedCategory =
    categoryList.find((category) => category.slug === categorySlug) ?? null

  const deals = getApprovedProducts()
    .filter((product) => {
      if (product.oldPrice === null) {
        return false
      }
      if (selectedCategory && product.categorySlug !== selectedCategory.slug) {
        return false
      }
      return true
    })
    .map(toProductCardData)
    .sort(compareDeals)

  return {
    deals,
    categories: getCategoriesWithDeals(),
    selectedCategory,
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  let title = "Deals | Iqraa Mart"
  if (loaderData && loaderData.selectedCategory) {
    title = `Deals in ${loaderData.selectedCategory.name} | Iqraa Mart`
  }
  return [
    { title },
    {
      name: "description",
      content: "Discounted products from independent shops on Iqraa Mart.",
    },
  ]
}

function EmptyDeals() {
  return (
    <div className="border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No deals right now</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Shops add new discounts often. Check back soon.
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

export default function Deals({ loaderData }: Route.ComponentProps) {
  const { deals, categories, selectedCategory } = loaderData
  const navigation = useNavigation()
  const isLoading =
    navigation.state === "loading" && navigation.location.pathname === "/deals"

  let description = "Discounts from our shops, biggest savings first."
  if (selectedCategory) {
    description = `${selectedCategory.name} discounts from our shops, biggest savings first.`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <PageHeader title="Deals" description={description} />

      {categories.length > 0 && (
        <div className="mt-6">
          <CategoryFilter
            label="Deal categories"
            pagePath="/deals"
            categories={categories}
            selectedSlug={selectedCategory ? selectedCategory.slug : null}
          />
        </div>
      )}

      <div className="mt-6 md:mt-8">
        {deals.length === 0 ? (
          <EmptyDeals />
        ) : (
          <ul
            aria-busy={isLoading}
            className={cn(
              productGridStyle,
              "transition-opacity md:grid-cols-3 lg:grid-cols-4",
              isLoading && "opacity-60"
            )}
          >
            {deals.map((deal) => (
              <li key={deal.id} className="flex flex-col">
                <p className="pb-2 text-xs text-muted-foreground tabular-nums">
                  You save{" "}
                  <span className="font-semibold text-primary">
                    {formatPrice(getSaving(deal))}
                  </span>
                </p>
                <ProductCard product={deal} className="flex-1 border-0" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
