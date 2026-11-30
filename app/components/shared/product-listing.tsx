import { SlidersHorizontalIcon, XIcon } from "lucide-react"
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
  defaultOrdering,
  defaultPageSize,
  toFacetChoices,
  toProductCardData,
} from "~/lib/api/catalog"
import type { ApiProductPage } from "~/lib/api/types"
import { sortOptions, type FilterChoice } from "~/lib/product-listing"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

const choiceRowStyle =
  "clear-both flex min-h-11 cursor-pointer items-center gap-3 text-sm md:min-h-9"

type ChoiceGroupProps = {
  legend: string
  name: string
  choices: FilterChoice[]
  selectedValueList: string[]
  isMultiple: boolean
}

function ChoiceGroup({
  legend,
  name,
  choices,
  selectedValueList,
  isMultiple,
}: ChoiceGroupProps) {
  if (choices.length === 0) {
    return null
  }

  let shownChoices = choices
  if (!isMultiple) {
    shownChoices = [{ value: "", label: "All" }, ...choices]
  }

  return (
    <fieldset>
      <legend className="float-left mb-1 w-full text-sm font-semibold text-foreground">
        {legend}
      </legend>
      {shownChoices.map((choice) => (
        <label key={choice.value} className={choiceRowStyle}>
          <input
            type={isMultiple ? "checkbox" : "radio"}
            name={name}
            value={choice.value}
            defaultChecked={
              choice.value === ""
                ? selectedValueList.length === 0
                : selectedValueList.includes(choice.value)
            }
            className="size-4 accent-primary"
          />
          <span className="flex-1">{choice.label}</span>
          {choice.count !== undefined && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {choice.count}
            </span>
          )}
        </label>
      ))}
    </fieldset>
  )
}

type ToggleFieldProps = {
  name: string
  label: string
}

function ToggleField({ name, label }: ToggleFieldProps) {
  const [searchParams] = useSearchParams()

  return (
    <label className={choiceRowStyle}>
      <input
        type="checkbox"
        name={name}
        defaultChecked={searchParams.get(name) === "on"}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  )
}

type FilterFieldsProps = {
  categoryChoices: FilterChoice[]
  shopChoices: FilterChoice[]
  brandChoices: FilterChoice[]
}

function FilterFields({
  categoryChoices,
  shopChoices,
  brandChoices,
}: FilterFieldsProps) {
  const [searchParams] = useSearchParams()

  return (
    <div className="flex flex-col divide-y *:py-5 *:first:pt-0">
      {searchParams.has("q") && (
        <input type="hidden" name="q" value={searchParams.get("q") ?? ""} />
      )}
      <input
        type="hidden"
        name="sort"
        value={searchParams.get("sort") ?? defaultOrdering}
      />
      <ChoiceGroup
        legend="Category"
        name="category"
        choices={categoryChoices}
        selectedValueList={searchParams.getAll("category")}
        isMultiple
      />
      <ChoiceGroup
        legend="Shop"
        name="seller"
        choices={shopChoices}
        selectedValueList={searchParams.getAll("seller")}
        isMultiple
      />
      <ChoiceGroup
        legend="Brand"
        name="brand"
        choices={brandChoices}
        selectedValueList={searchParams.getAll("brand")}
        isMultiple={false}
      />
      <fieldset>
        <legend className="float-left mb-1 w-full text-sm font-semibold text-foreground">
          Show only
        </legend>
        <ToggleField name="onSale" label="On sale" />
        <ToggleField name="inStock" label="In stock" />
      </fieldset>
      <fieldset>
        <legend className="float-left mb-2 w-full text-sm font-semibold text-foreground">
          Price
        </legend>
        <div className="clear-both flex items-center gap-2">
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
    </div>
  )
}

function getClearFiltersUrl(pathname: string, searchParams: URLSearchParams) {
  const params = new URLSearchParams()
  const searchText = searchParams.get("q")
  const sort = searchParams.get("sort")
  if (searchText) {
    params.set("q", searchText)
  }
  if (sort) {
    params.set("sort", sort)
  }
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

function DesktopFilters({
  categoryChoices,
  shopChoices,
  brandChoices,
}: FilterFieldsProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const submit = useSubmit()

  function handleChange(event: React.FormEvent<HTMLFormElement>) {
    const target = event.target as HTMLInputElement
    if (target.type === "radio" || target.type === "checkbox") {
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
      className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100svh-7rem)] lg:[scrollbar-width:none] lg:overflow-y-auto lg:pr-2 lg:pb-4"
    >
      <FilterFields
        categoryChoices={categoryChoices}
        shopChoices={shopChoices}
        brandChoices={brandChoices}
      />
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

function MobileFilters({
  categoryChoices,
  shopChoices,
  brandChoices,
}: FilterFieldsProps) {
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
              categoryChoices={categoryChoices}
              shopChoices={shopChoices}
              brandChoices={brandChoices}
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

type ActiveFiltersProps = {
  choiceList: FilterChoice[]
}

function ActiveFilters({ choiceList }: ActiveFiltersProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()

  const activeList: { name: string; value: string; label: string }[] = []
  for (const name of ["category", "seller", "brand"]) {
    for (const value of searchParams.getAll(name)) {
      const choice = choiceList.find((item) => item.value === value)
      if (choice) {
        activeList.push({ name, value, label: choice.label })
      }
    }
  }
  if (searchParams.get("onSale") === "on") {
    activeList.push({ name: "onSale", value: "on", label: "On sale" })
  }
  if (searchParams.get("inStock") === "on") {
    activeList.push({ name: "inStock", value: "on", label: "In stock" })
  }
  const minPrice = searchParams.get("minPrice")
  if (minPrice) {
    activeList.push({
      name: "minPrice",
      value: minPrice,
      label: `From ₹${minPrice}`,
    })
  }
  const maxPrice = searchParams.get("maxPrice")
  if (maxPrice) {
    activeList.push({
      name: "maxPrice",
      value: maxPrice,
      label: `Up to ₹${maxPrice}`,
    })
  }

  if (activeList.length === 0) {
    return null
  }

  function getUrlWithout(name: string, value: string) {
    const params = new URLSearchParams(searchParams)
    params.delete(name, value)
    params.delete("page")
    return `${location.pathname}?${params.toString()}`
  }

  return (
    <ul aria-label="Active filters" className="mb-5 flex flex-wrap gap-2">
      {activeList.map((filter) => (
        <li key={`${filter.name}-${filter.value}`}>
          <Link
            to={getUrlWithout(filter.name, filter.value)}
            preventScrollReset
            aria-label={`Remove filter ${filter.label}`}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-9 pointer-fine:hover:underline"
          >
            {filter.label}
            <XIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function SortSelect() {
  const [searchParams, setSearchParams] = useSearchParams()
  const sort = searchParams.get("sort") ?? defaultOrdering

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
        className="h-11 w-48 rounded-full px-5 text-sm data-[size=default]:h-11"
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
    "h-11 min-w-11 rounded-(--control-radius) px-3 text-sm"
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
  productPage: ApiProductPage
  page: number
  brandChoices: FilterChoice[]
  hideCategoryFilter?: boolean
  hideShopFilter?: boolean
}

export function ProductListingView({
  productPage,
  page,
  brandChoices,
  hideCategoryFilter = false,
  hideShopFilter = false,
}: ProductListingViewProps) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === location.pathname

  const productList = productPage.results.map(toProductCardData)
  const productWord = productPage.count === 1 ? "product" : "products"
  const pageCount = Math.max(1, Math.ceil(productPage.count / defaultPageSize))

  let categoryChoices: FilterChoice[] = []
  if (!hideCategoryFilter) {
    categoryChoices = toFacetChoices(productPage.facets?.categories)
  }
  let shopChoices: FilterChoice[] = []
  if (!hideShopFilter) {
    shopChoices = toFacetChoices(productPage.facets?.sellers)
  }

  return (
    <div className="lg:grid lg:grid-cols-[13rem_1fr] lg:gap-16">
      <aside>
        <DesktopFilters
          categoryChoices={categoryChoices}
          shopChoices={shopChoices}
          brandChoices={brandChoices}
        />
      </aside>

      <section aria-label="Products" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p
            role="status"
            className="text-sm text-muted-foreground tabular-nums"
          >
            {productPage.count} {productWord}
          </p>
          <div className="flex items-center gap-2">
            <MobileFilters
              categoryChoices={categoryChoices}
              shopChoices={shopChoices}
              brandChoices={brandChoices}
            />
            <SortSelect />
          </div>
        </div>

        <ActiveFilters
          choiceList={[...categoryChoices, ...shopChoices, ...brandChoices]}
        />

        {productList.length === 0 ? (
          <div className="rounded-xl bg-muted px-6 py-12 text-center">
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
            {productList.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <ListingPagination page={page} pageCount={pageCount} />
      </section>
    </div>
  )
}
