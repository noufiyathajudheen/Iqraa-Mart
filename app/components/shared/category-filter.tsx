import { Link } from "react-router"

import { buttonVariants } from "~/components/ui/button"
import { buttonSizeStyle } from "~/lib/styles"
import type { Category } from "~/lib/types"
import { cn } from "~/lib/utils"

const chipStyle = cn(
  buttonVariants({ variant: "outline" }),
  buttonSizeStyle,
  "aria-[current=page]:border-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background"
)

type CategoryFilterProps = {
  label: string
  pagePath: string
  categories: Category[]
  selectedSlug: string | null
}

export function CategoryFilter({
  label,
  pagePath,
  categories,
  selectedSlug,
}: CategoryFilterProps) {
  return (
    <nav aria-label={label}>
      <ul className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        <li className="shrink-0">
          <Link
            to={pagePath}
            preventScrollReset
            aria-current={selectedSlug === null ? "page" : undefined}
            className={chipStyle}
          >
            All
          </Link>
        </li>
        {categories.map((category) => (
          <li key={category.slug} className="shrink-0">
            <Link
              to={`${pagePath}?category=${category.slug}`}
              preventScrollReset
              aria-current={selectedSlug === category.slug ? "page" : undefined}
              className={chipStyle}
            >
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
