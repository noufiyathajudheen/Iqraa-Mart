import { SlidersHorizontalIcon } from "lucide-react"
import { useState } from "react"
import {
  Form,
  Link,
  useLocation,
  useNavigation,
  useSearchParams,
  useSubmit,
} from "react-router"

import { ProductCard } from "~/components/shared/product-card"
import { Button, buttonVariants } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "~/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet"
import {
  sortOptions,
  type FilterChoice,
  type ProductListing,
} from "~/lib/product-listing"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

const checkboxRowStyle =
  "flex min-h-11 cursor-pointer items-center gap-3 text-sm md:min-h-9"

type ChoiceGroupProps = {
  legend: string
  name: string
  choices: FilterChoice[]
  selectedValues: string[]
}

function ChoiceGroup({
  legend,
  name,
  choices,
  selectedValues,
}: ChoiceGroupProps) {
  if (choices.length === 0) {
    return null
  }

  return (
    <fieldset>
      <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {legend}
      </legend>
      {choices.map((choice) => (
        <label key={choice.value} className={checkboxRowStyle}>
          <input
            type="checkbox"
            name={name}
            value={choice.value}
            defaultChecked={selectedValues.includes(choice.value)}
            className="size-4 accent-primary"
          />
          <span className="flex-1">{choice.label}</span>
          <span className="text-muted-foreground tabular-nums">
            {choice.count}
          </span>
        </label>
      ))}
    </fieldset>
  )
}

type FilterFieldsProps = {
  listing: ProductListing
  showCategoryFilter: boolean
}

function FilterFields({ listing, showCategoryFilter }: FilterFieldsProps) {
  const [searchParams] = useSearchParams()

  return (
    <div className="flex flex-col divide-y *:py-5 *:first:pt-0">
      {searchParams.has("q") && (
        <input type="hidden" name="q" value={searchParams.get("q") ?? ""} />
      )}
      {searchParams.has("in") && (
        <input type="hidden" name="in" value={searchParams.get("in") ?? ""} />
      )}
      <input
        type="hidden"
        name="sort"
        value={searchParams.get("sort") ?? "featured"}
      />
      {showCategoryFilter && (
        <ChoiceGroup
          legend="Category"
          name="category"
          choices={listing.categoryChoices}
          selectedValues={searchParams.getAll("category")}
        />
      )}
      <ChoiceGroup
        legend="Shop"
        name="shop"
        choices={listing.shopChoices}
        selectedValues={searchParams.getAll("shop")}
      />
      <fieldset>
        <legend className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Price
        </legend>
        <div className="flex items-center gap-2">
          <label className="flex-1">
            <span className="sr-only">Minimum price</span>
            <Input
              type="number"
              name="minPrice"
              min={0}
              inputMode="decimal"
              placeholder="₹ Min"
              defaultValue={searchParams.get("minPrice") ?? ""}
              className="h-11 text-base md:h-9 md:text-sm"
            />
          </label>
          <span aria-hidden="true" className="text-muted-foreground">
            to
          </span>
          <label className="flex-1">
            <span className="sr-only">Maximum price</span>
            <Input
              type="number"
              name="maxPrice"
              min={0}
              inputMode="decimal"
              placeholder="₹ Max"
              defaultValue={searchParams.get("maxPrice") ?? ""}
              className="h-11 text-base md:h-9 md:text-sm"
            />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Availability
        </legend>
        <label className={checkboxRowStyle}>
          <input
            type="checkbox"
            name="onSale"
            defaultChecked={searchParams.get("onSale") === "on"}
            className="size-4 accent-primary"
          />
          On sale
        </label>
        <label className={checkboxRowStyle}>
          <input
            type="checkbox"
            name="inStock"
            defaultChecked={searchParams.get("inStock") === "on"}
            className="size-4 accent-primary"
          />
          In stock
        </label>
      </fieldset>
    </div>
  )
}

function getClearFiltersUrl(pathname: string, searchParams: URLSearchParams) {
  const params = new URLSearchParams()
  const searchText = searchParams.get("q")
  const searchScope = searchParams.get("in")
  const sort = searchParams.get("sort")
  if (searchText) {
    params.set("q", searchText)
  }
  if (searchScope) {
    params.set("in", searchScope)
  }
  if (sort) {
    params.set("sort", sort)
  }
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

function DesktopFilters({ listing, showCategoryFilter }: FilterFieldsProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const submit = useSubmit()

  function handleChange(event: React.FormEvent<HTMLFormElement>) {
    const target = event.target as HTMLInputElement
    if (target.type === "checkbox") {
      submit(event.currentTarget, { preventScrollReset: true })
    }
  }

  return (
    <Form
      key={searchParams.toString()}
      method="get"
      preventScrollReset
      onChange={handleChange}
      aria-label="Product filters"
      className="hidden lg:block"
    >
      <FilterFields listing={listing} showCategoryFilter={showCategoryFilter} />
      <div className="flex items-center gap-4 border-t pt-5">
        <Button type="submit" variant="outline" className={buttonSizeStyle}>
          Apply price
        </Button>
        <Link
          to={getClearFiltersUrl(location.pathname, searchParams)}
          className="text-sm font-medium text-primary underline-offset-4 pointer-fine:hover:underline"
        >
          Clear filters
        </Link>
      </div>
    </Form>
  )
}

function MobileFilters({ listing, showCategoryFilter }: FilterFieldsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const location = useLocation()

  function closeSheet() {
    setIsOpen(false)
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        className={cn(
          buttonVariants({ variant: "outline" }),
          buttonSizeStyle,
          "lg:hidden"
        )}
      >
        <SlidersHorizontalIcon aria-hidden="true" />
        Filters
      </SheetTrigger>
      <SheetContent side="left" className="w-full sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle className="text-base font-medium">Filters</SheetTitle>
        </SheetHeader>
        <Form
          key={searchParams.toString()}
          method="get"
          preventScrollReset
          onSubmit={closeSheet}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="flex-1 px-4 py-4">
            <FilterFields
              listing={listing}
              showCategoryFilter={showCategoryFilter}
            />
          </div>
          <div className="flex gap-3 border-t p-4">
            <Link
              to={getClearFiltersUrl(location.pathname, searchParams)}
              onClick={closeSheet}
              className={cn(
                buttonVariants({ variant: "outline" }),
                buttonSizeStyle,
                "flex-1"
              )}
            >
              Clear
            </Link>
            <Button type="submit" className={cn(buttonSizeStyle, "flex-1")}>
              Show results
            </Button>
          </div>
        </Form>
      </SheetContent>
    </Sheet>
  )
}

function SortSelect() {
  const [searchParams, setSearchParams] = useSearchParams()
  const sort = searchParams.get("sort") ?? "featured"

  function changeSort(value: string | null) {
    if (!value) {
      return
    }
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set("sort", value)
    nextParams.delete("page")
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <Select value={sort} onValueChange={changeSort} items={sortOptions}>
      <SelectTrigger
        aria-label="Sort products"
        className="h-11 w-48 text-sm data-[size=default]:h-11"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="end">
        {sortOptions.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="min-h-11 text-sm md:min-h-9"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function getPageUrl(
  pathname: string,
  searchParams: URLSearchParams,
  page: number
) {
  const params = new URLSearchParams(searchParams)
  if (page === 1) {
    params.delete("page")
  } else {
    params.set("page", String(page))
  }
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

type ListingPaginationProps = {
  page: number
  pageCount: number
}

export function ListingPagination({ page, pageCount }: ListingPaginationProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()

  if (pageCount <= 1) {
    return null
  }

  const pageNumbers: number[] = []
  for (let number = 1; number <= pageCount; number++) {
    pageNumbers.push(number)
  }

  const linkStyle = cn(
    buttonVariants({ variant: "ghost" }),
    "h-11 min-w-11 px-3 text-sm"
  )

  return (
    <Pagination className="mt-10">
      <PaginationContent className="gap-1">
        {page > 1 && (
          <PaginationItem>
            <Link
              to={getPageUrl(location.pathname, searchParams, page - 1)}
              className={linkStyle}
            >
              Previous
            </Link>
          </PaginationItem>
        )}
        {pageNumbers.map((number) => (
          <PaginationItem key={number}>
            <Link
              to={getPageUrl(location.pathname, searchParams, number)}
              aria-current={number === page ? "page" : undefined}
              aria-label={`Page ${number}`}
              className={cn(
                linkStyle,
                "tabular-nums aria-[current=page]:bg-foreground aria-[current=page]:text-background"
              )}
            >
              {number}
            </Link>
          </PaginationItem>
        ))}
        {page < pageCount && (
          <PaginationItem>
            <Link
              to={getPageUrl(location.pathname, searchParams, page + 1)}
              className={linkStyle}
            >
              Next
            </Link>
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  )
}

type ProductListingViewProps = {
  listing: ProductListing
  showCategoryFilter: boolean
}

export function ProductListingView({
  listing,
  showCategoryFilter,
}: ProductListingViewProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === location.pathname

  const productWord = listing.totalCount === 1 ? "product" : "products"

  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
      <aside>
        <DesktopFilters
          listing={listing}
          showCategoryFilter={showCategoryFilter}
        />
      </aside>

      <section aria-label="Products" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p
            role="status"
            className="text-sm text-muted-foreground tabular-nums"
          >
            {listing.totalCount} {productWord}
          </p>
          <div className="flex items-center gap-2">
            <MobileFilters
              listing={listing}
              showCategoryFilter={showCategoryFilter}
            />
            <SortSelect />
          </div>
        </div>

        {listing.products.length === 0 ? (
          <div className="border border-dashed px-6 py-12 text-center">
            <h2 className="text-lg font-medium">
              No products match these filters
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Try removing a filter or searching for something else.
            </p>
            <Link
              to={getClearFiltersUrl(location.pathname, searchParams)}
              className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <div
            aria-busy={isUpdating}
            className={cn(
              productGridStyle,
              "transition-opacity md:grid-cols-3",
              isUpdating && "opacity-60"
            )}
          >
            {listing.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <ListingPagination page={listing.page} pageCount={listing.pageCount} />
      </section>
    </div>
  )
}
