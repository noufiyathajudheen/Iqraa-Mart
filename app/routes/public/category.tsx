import { data, isRouteErrorResponse, Link } from "react-router"

import { ProductListingView } from "~/components/shared/product-listing"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { buttonVariants } from "~/components/ui/button"
import { categoryList } from "~/lib/mock-data/categories"
import { getProductListing } from "~/lib/products.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/category"
import { PageHeader } from "~/components/shared/page-header"

export function loader({ request, params }: Route.LoaderArgs) {
  const category = categoryList.find((item) => item.slug === params.slug)
  if (!category) {
    throw data("Category not found", { status: 404 })
  }

  const url = new URL(request.url)
  const listing = getProductListing(url.searchParams, {
    categorySlug: category.slug,
  })

  return { category, listing }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Category not found | Iqraa Mart" }]
  }
  return [{ title: `${loaderData.category.name} | Iqraa Mart` }]
}

export default function Category({ loaderData }: Route.ComponentProps) {
  const { category, listing } = loaderData

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/shop" />}>
              Products
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{category.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageHeader
        title={category.name}
        description={category.description}
        className="mt-4"
      />
      <div className="mt-6 md:mt-8">
        <ProductListingView listing={listing} showCategoryFilter={false} />
      </div>
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Category not found" : "We couldn't load this category"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "This category doesn't exist. Pick one of ours instead."
          : "Please refresh the page or try again later."}
      </p>
      <ul className="mt-6 flex flex-wrap gap-2">
        {categoryList.map((category) => (
          <li key={category.slug}>
            <Link
              to={`/category/${category.slug}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                buttonSizeStyle
              )}
            >
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
