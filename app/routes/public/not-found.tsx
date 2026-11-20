import { ArrowRightIcon } from "lucide-react"
import { data, Link } from "react-router"

import { categories } from "~/components/shared/header"
import {
  Receipt,
  ReceiptRow,
  ReceiptTotal,
  VoidStamp,
} from "~/components/shared/receipt"
import { buttonVariants } from "~/components/ui/button"
import { cn } from "~/lib/utils"

const categoryLinks = categories.filter((category) => category.to !== "/shop")

export function loader() {
  return data(null, { status: 404 })
}

export function meta() {
  return [{ title: "Page not found | Iqraa Mart" }]
}

function VoidReceipt() {
  return (
    <Receipt
      title="Iqraa Mart receipt"
      className="mx-auto w-full max-w-sm -rotate-2 animate-in duration-700 ease-out fade-in slide-in-from-top-6 motion-reduce:animate-none"
    >
      <dl>
        <ReceiptRow label="Page requested" value="1" />
        <ReceiptRow
          label={
            <>
              Page delivered
              <VoidStamp label="Missing" />
            </>
          }
          value="0"
          isStruck
        />
        <ReceiptRow label="Shops still open" value="All" />
        <ReceiptTotal label="Error code" value="404" />
      </dl>
    </Receipt>
  )
}

function CategoryLinks() {
  return (
    <nav aria-labelledby="not-found-categories" className="mt-10">
      <h2 id="not-found-categories" className="text-sm font-medium">
        Or pick a category
      </h2>
      <ul className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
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
    <section className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 md:py-14 lg:grid-cols-2 lg:gap-12 lg:py-20">
      <div className="lg:order-2">
        <VoidReceipt />
      </div>

      <div className="mx-auto w-full max-w-xl text-center lg:mx-0 lg:text-left">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
          Page not found
        </h1>

        <p className="mx-auto mt-4 max-w-md text-base text-pretty text-muted-foreground lg:mx-0">
          This page may have moved, or the link may be wrong. The shops are
          still open, so let's get you back to them.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
          <Link
            to="/"
            className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
          >
            Back to home
          </Link>
          <Link
            to="/shop"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 bg-card px-5 text-sm"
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
