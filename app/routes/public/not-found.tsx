import { ArrowRightIcon } from "lucide-react"
import { data, Link } from "react-router"

import { AccentDot, categories } from "~/components/shared/header"
import { buttonVariants } from "~/components/ui/button"
import { cn } from "~/lib/utils"

const categoryLinks = categories.filter((category) => category.to !== "/shop")

export function loader() {
  return data(null, { status: 404 })
}

export function meta() {
  return [{ title: "Page not found | Iqraa Mart" }]
}

function LostParcel() {
  return (
    <div className="animate-in duration-700 ease-out fade-in slide-in-from-top-8 motion-reduce:animate-none">
      <div className="relative size-24 -rotate-6 overflow-hidden rounded-lg bg-accent shadow-xl sm:size-32 lg:size-44">
        <div className="absolute inset-y-0 left-1/2 w-1/5 -translate-x-1/2 bg-card/30" />
        <div className="absolute inset-x-2 bottom-2 rounded-sm bg-card px-1.5 py-1 text-center text-xs leading-tight font-medium text-card-foreground sm:inset-x-3 sm:bottom-3 sm:py-1.5 lg:text-sm">
          Lost package
        </div>
      </div>
    </div>
  )
}

function ErrorArt() {
  return (
    <div
      role="img"
      aria-label="Error 404, shown with a lost package in place of the zero"
      className="relative flex h-72 items-center justify-center gap-2 sm:h-96 sm:gap-3 lg:h-112"
    >
      <div className="absolute top-0 left-1/2 aspect-square h-full -translate-x-1/2 rounded-full bg-muted" />
      <div className="absolute top-[12%] left-[20%] size-5 rounded-full bg-accent/30" />
      <div className="absolute right-[20%] bottom-[12%] size-7 rounded-full bg-accent/20" />
      <span className="relative text-8xl leading-none font-bold tracking-tight text-secondary-foreground select-none sm:text-9xl lg:text-[11rem]">
        4
      </span>
      <div className="relative">
        <LostParcel />
      </div>
      <span className="relative text-8xl leading-none font-bold tracking-tight text-secondary-foreground select-none sm:text-9xl lg:text-[11rem]">
        4
      </span>
    </div>
  )
}

function CategoryLinks() {
  return (
    <nav aria-labelledby="not-found-categories" className="mt-10 border-t pt-6">
      <h2 id="not-found-categories" className="text-sm font-medium">
        Or pick a category
      </h2>
      <ul className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
        {categoryLinks.map((category) => (
          <li key={category.to}>
            <Link
              to={category.to}
              className="flex h-11 items-center rounded-lg border bg-card px-3 text-sm text-card-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-secondary pointer-fine:hover:bg-secondary"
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
        <ErrorArt />
      </div>

      <div className="mx-auto w-full max-w-xl text-center lg:mx-0 lg:text-left">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
          Page not
          <br />
          <span className="text-secondary-foreground">found</span>
          <AccentDot className="ml-1 inline-block size-2.5 lg:size-3" />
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
