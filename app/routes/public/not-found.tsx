import { ArrowRightIcon } from "lucide-react"
import { data, Link, useRouteLoaderData } from "react-router"

import { toCategoryLinks } from "~/components/shared/header"
import { buttonVariants } from "~/components/ui/button"
import { cn } from "~/lib/utils"
import type { loader as storeLayoutLoader } from "~/routes/layouts/store-layout"

export function loader() {
  return data(null, { status: 404 })
}

export function meta() {
  return [{ title: "Page not found | Iqraa Mart" }]
}

function CategoryLinks() {
  const layoutData = useRouteLoaderData<typeof storeLayoutLoader>(
    "routes/layouts/store-layout"
  )
  const categoryList = layoutData ? layoutData.categoryList : []
  const categoryLinks = toCategoryLinks(categoryList).filter(
    (category) => category.to !== "/shop"
  )

  return (
    <nav aria-labelledby="not-found-categories" className="mt-10">
      <h2 id="not-found-categories" className="text-sm font-medium">
        Or pick a category
      </h2>
      <ul className="mt-3 flex flex-wrap justify-start gap-2 lg:justify-start">
        {categoryLinks.map((category) => (
          <li key={category.to}>
            <Link
              to={category.to}
              className="flex h-11 items-center rounded-md border border-input bg-card px-3 text-sm text-card-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-muted pointer-fine:hover:bg-muted"
            >
              {category.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function NotFound() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 md:px-6 md:py-28">
      <div className="max-w-2xl">
        <h1 className="text-5xl font-semibold tracking-tight text-balance md:text-7xl">
          Page not found
        </h1>

        <p className="mt-5 max-w-md text-lg text-pretty text-muted-foreground">
          This page may have moved, or the link may be wrong. The shops are
          still open, so let's get you back to them.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 rounded-full px-6 text-sm"
            )}
          >
            Back to home
          </Link>
          <Link
            to="/shop"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-12 rounded-full bg-card px-6 text-sm"
            )}
          >
            Browse all products
            <ArrowRightIcon />
          </Link>
        </div>

        <CategoryLinks />
      </div>
    </section>
  )
}
