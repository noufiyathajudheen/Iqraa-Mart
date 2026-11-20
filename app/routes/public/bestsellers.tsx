import { Link, useNavigation } from "react-router"

import { CategoryFilter } from "~/components/shared/category-filter"
import { ProductCard } from "~/components/shared/product-card"
import { buttonVariants } from "~/components/ui/button"
import { categoryList } from "~/lib/mock-data/categories"
import { getApprovedProducts, toProductCardData } from "~/lib/products.server"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/bestsellers"
import { PageHeader } from "~/components/shared/page-header"

const bestsellerCount = 12

const soldCountFormat = new Intl.NumberFormat("en-IN")

function getCategoriesWithSales() {
  const soldProducts = getApprovedProducts().filter(
    (product) => product.soldCount > 0
  )
  return categoryList.filter((category) =>
    soldProducts.some((product) => product.categorySlug === category.slug)
  )
}

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url)
  const categorySlug = url.searchParams.get("category")
  const selectedCategory =
    categoryList.find((category) => category.slug === categorySlug) ?? null

  const topProducts = getApprovedProducts()
    .filter((product) => {
      if (product.soldCount === 0) {
        return false
      }
      if (selectedCategory && product.categorySlug !== selectedCategory.slug) {
        return false
      }
      return true
    })
    .sort((first, second) => second.soldCount - first.soldCount)
    .slice(0, bestsellerCount)

  const bestsellers = topProducts.map((product, index) => ({
    rank: index + 1,
    soldCount: product.soldCount,
    product: toProductCardData(product),
  }))

  return {
    bestsellers,
    categories: getCategoriesWithSales(),
    selectedCategory,
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  let title = "Bestsellers | Iqraa Mart"
  if (loaderData && loaderData.selectedCategory) {
    title = `Bestsellers in ${loaderData.selectedCategory.name} | Iqraa Mart`
  }
  return [
    { title },
    {
      name: "description",
      content: "The products shoppers buy most, from every shop on Iqraa Mart",
    },
  ]
}

function EmptyBestsellers() {
  return (
    <div className="border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No bestsellers yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Once shoppers start buying, the most popular products will show here.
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
  const { bestsellers, categories, selectedCategory } = loaderData
  const navigation = useNavigation()
  const isLoading =
    navigation.state === "loading" &&
    navigation.location.pathname === "/bestsellers"

  let description = "The products shoppers buy most, ranked by units sold."
  if (selectedCategory) {
    description = `The ${selectedCategory.name.toLowerCase()} products shoppers buy most, ranked by units sold.`
  }

  let allProductsUrl = "/shop?sort=best-selling"
  if (selectedCategory) {
    allProductsUrl = `/category/${selectedCategory.slug}?sort=best-selling`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <PageHeader title="Bestsellers" description={description} />

      {categories.length > 0 && (
        <div className="mt-6">
          <CategoryFilter
            label="Bestseller categories"
            pagePath="/bestsellers"
            categories={categories}
            selectedSlug={selectedCategory ? selectedCategory.slug : null}
          />
        </div>
      )}

      <div className="mt-6 md:mt-8">
        {bestsellers.length === 0 ? (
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
            {bestsellers.map((item) => (
              <li key={item.product.id} className="flex flex-col">
                <p className="flex items-baseline justify-between gap-2 pb-2 text-xs tabular-nums">
                  <span className="text-base font-semibold">#{item.rank}</span>
                  <span className="text-muted-foreground">
                    {soldCountFormat.format(item.soldCount)} sold
                  </span>
                </p>
                <ProductCard
                  product={item.product}
                  className="flex-1 border-0"
                />
              </li>
            ))}
          </ol>
        )}
      </div>

      {bestsellers.length > 0 && (
        <div className="mt-10 text-center">
          <Link
            to={allProductsUrl}
            className={cn(
              buttonVariants({ variant: "outline" }),
              buttonSizeStyle
            )}
          >
            See all products by best selling
          </Link>
        </div>
      )}
    </div>
  )
}
