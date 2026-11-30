import { useQuery } from "@tanstack/react-query"
import { data, isRouteErrorResponse, Link } from "react-router"

import { PageHeader } from "~/components/shared/page-header"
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
import {
  brandListQuery,
  getBrands,
  getCategory,
  getProducts,
  productListQuery,
  readProductFilters,
  toBrandChoices,
} from "~/lib/api/catalog"
import { isNotFoundError } from "~/lib/api/client"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/category"

export async function loader({ request, params }: Route.LoaderArgs) {
  let category
  try {
    category = await getCategory(params.slug)
  } catch (error) {
    if (isNotFoundError(error)) {
      throw data("Category not found", { status: 404 })
    }
    throw error
  }

  const filters = readProductFilters(new URL(request.url).searchParams)
  filters.categoryList = [category.slug]

  const [productPage, brandList] = await Promise.all([
    getProducts(filters),
    getBrands(),
  ])

  return {
    category: { name: category.name, description: category.description },
    filters,
    productPage,
    brandList,
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Category not found | Iqraa Mart" }]
  }
  return [{ title: `${loaderData.category.name} | Iqraa Mart` }]
}

export default function Category({ loaderData }: Route.ComponentProps) {
  const { category, filters } = loaderData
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
        isLarge
        title={category.name}
        description={category.description || undefined}
        className="mt-4"
      />
      <div className="mt-8 md:mt-12">
        <ProductListingView
          productPage={productResult.data}
          page={filters.page}
          hideCategoryFilter
          brandChoices={toBrandChoices(brandResult.data)}
        />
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
          ? "This category doesn't exist. Browse all products instead."
          : "Please refresh the page or try again later."}
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Browse all products
      </Link>
    </div>
  )
}
