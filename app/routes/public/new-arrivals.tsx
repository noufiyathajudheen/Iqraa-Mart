import { Link, useNavigation } from "react-router"

import { CategoryFilter } from "~/components/shared/category-filter"
import { ProductCard } from "~/components/shared/product-card"
import { buttonVariants } from "~/components/ui/button"
import { categoryList } from "~/lib/mock-data/categories"
import { getApprovedProducts, toProductCardData } from "~/lib/products.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/new-arrivals"

const newArrivalCount = 12

function getCategoriesWithProducts() {
  const approvedProducts = getApprovedProducts()
  return categoryList.filter((category) =>
    approvedProducts.some((product) => product.categorySlug === category.slug)
  )
}

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const categorySlug = url.searchParams.get("category")
  const selectedCategory =
    categoryList.find((category) => category.slug === categorySlug) ?? null

  const newestProducts = getApprovedProducts()
    .filter((product) => {
      if (selectedCategory && product.categorySlug !== selectedCategory.slug) {
        return false
      }
      return true
    })
    .sort((first, second) => second.addedOn.localeCompare(first.addedOn))
    .slice(0, newArrivalCount)

  const newArrivals = newestProducts.map((product) => ({
    addedOn: product.addedOn,
    product: toProductCardData(product),
  }))

  return {
    newArrivals,
    categories: getCategoriesWithProducts(),
    selectedCategory,
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  let title = "New arrivals | Iqraa Mart"
  if (loaderData && loaderData.selectedCategory) {
    title = `New arrivals in ${loaderData.selectedCategory.name} | Iqraa Mart`
  }
  return [
    { title },
    {
      name: "description",
      content: "The latest products added by shops on Iqraa Mart.",
    },
  ]
}

function EmptyNewArrivals() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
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
  const { newArrivals, categories, selectedCategory } = loaderData
  const navigation = useNavigation()
  const isLoading =
    navigation.state === "loading" &&
    navigation.location.pathname === "/new-arrivals"

  let description = "The latest products from our shops, newest first."
  if (selectedCategory) {
    description = `The latest ${selectedCategory.name.toLowerCase()} products from our shops, newest first.`
  }

  let allProductsUrl = "/shop?sort=newest"
  if (selectedCategory) {
    allProductsUrl = `/category/${selectedCategory.slug}?sort=newest`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">New arrivals</h1>
      <p className="mt-1 text-muted-foreground">{description}</p>

      {categories.length > 0 && (
        <div className="mt-6">
          <CategoryFilter
            label="New arrival categories"
            pagePath="/new-arrivals"
            categories={categories}
            selectedSlug={selectedCategory ? selectedCategory.slug : null}
          />
        </div>
      )}

      <div className="mt-6 md:mt-8">
        {newArrivals.length === 0 ? (
          <EmptyNewArrivals />
        ) : (
          <ul
            aria-busy={isLoading}
            className={cn(
              "grid grid-cols-2 gap-3 transition-opacity sm:gap-4 md:grid-cols-3 lg:grid-cols-4",
              isLoading && "opacity-60"
            )}
          >
            {newArrivals.map((item) => (
              <li key={item.product.id} className="flex flex-col gap-2">
                <p className="px-1 text-sm text-muted-foreground">
                  Added{" "}
                  <time dateTime={item.addedOn}>
                    {formatDate(item.addedOn)}
                  </time>
                </p>
                <ProductCard product={item.product} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {newArrivals.length > 0 && (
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
