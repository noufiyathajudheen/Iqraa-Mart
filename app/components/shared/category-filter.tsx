import { Link } from "react-router"

import { buttonVariants } from "~/components/ui/button"
import { buttonSizeStyle } from "~/lib/styles"
import type { Category } from "~/lib/types"
import { cn } from "~/lib/utils"

const chipStyle = cn(
  buttonVariants({ variant: "outline" }),
  buttonSizeStyle,
  "h-10 rounded-md aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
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
      <ul className="flex flex-wrap gap-2">
        <li>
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
          <li key={category.slug}>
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
