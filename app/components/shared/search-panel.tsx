import { keepPreviousData, useQuery } from "@tanstack/react-query"
import {
  ArrowRightIcon,
  ClockIcon,
  ImageIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Form, Link, useNavigate } from "react-router"

import { SellerAvatar } from "~/components/shared/seller-avatar"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet"
import { Skeleton } from "~/components/ui/skeleton"
import {
  productListQuery,
  readProductFilters,
  sellerListQuery,
  toProductCardData,
} from "~/lib/api/catalog"
import type { ApiCategory, ApiSeller } from "~/lib/api/types"
import type { ProductCardData } from "~/lib/product-listing"
import { productPhotoStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"

const previewCount = 4
const shopCount = 3
const maxRecentCount = 4
const minSearchLength = 2
const typingDelay = 250
const recentStorageKey = "recent-searches"

const headingStyle = "text-sm text-muted-foreground"

const linkStyle =
  "flex min-h-11 items-center justify-between gap-4 rounded-sm text-lg font-medium tracking-tight underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"

function loadRecentSearches() {
  try {
    const savedText = localStorage.getItem(recentStorageKey)
    const saved = savedText ? JSON.parse(savedText) : []
    if (!Array.isArray(saved)) {
      return []
    }
    return saved.filter((item) => typeof item === "string")
  } catch {
    return []
  }
}

function saveRecentSearches(recentList: string[]) {
  try {
    localStorage.setItem(recentStorageKey, JSON.stringify(recentList))
  } catch {
    return
  }
}

function getSearchUrl(searchText: string, scope: string) {
  const params = new URLSearchParams({ q: searchText })
  if (scope !== "") {
    params.set("category", scope)
  }
  return `/search?${params.toString()}`
}

function makePreviewFilters(searchText: string) {
  const filters = readProductFilters(new URLSearchParams({ q: searchText }))
  filters.pageSize = previewCount
  if (searchText === "") {
    filters.ordering = "-created_at"
  }
  return filters
}

type ProductPreviewProps = {
  product: ProductCardData
  onOpen: () => void
}

function ProductPreview({ product, onOpen }: ProductPreviewProps) {
  const isOnSale = product.compareAtPrice > product.price

  return (
    <li>
      <Link
        to={`/product/${product.slug}`}
        onClick={onOpen}
        className="group flex items-center gap-4 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:flex-col sm:items-stretch sm:gap-3"
      >
        <span className="isolate flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted sm:aspect-square sm:size-auto sm:rounded-xl">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt=""
              className={cn(
                productPhotoStyle,
                "transition-transform duration-700 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-[1.04]"
              )}
            />
          ) : (
            <ImageIcon
              aria-hidden="true"
              className="size-6 text-muted-foreground"
            />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-base font-medium underline-offset-4 pointer-fine:group-hover:underline">
            {product.name}
          </span>
          <span className="mt-0.5 flex items-baseline gap-2 text-sm tabular-nums">
            {formatPrice(product.price)}
            {isOnSale && (
              <s className="text-muted-foreground">
                <span className="sr-only">Was </span>
                {formatPrice(product.compareAtPrice)}
              </s>
            )}
          </span>
        </span>
      </Link>
    </li>
  )
}

function PreviewSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
      {[1, 2, 3, 4].map((number) => (
        <Skeleton
          key={number}
          className="h-20 rounded-xl sm:aspect-square sm:h-auto"
        />
      ))}
    </div>
  )
}

type ShopMatchesProps = {
  sellerList: ApiSeller[]
  onOpen: () => void
}

function ShopMatches({ sellerList, onOpen }: ShopMatchesProps) {
  return (
    <section aria-labelledby="search-shops-heading" className="mt-10">
      <h2 id="search-shops-heading" className={headingStyle}>
        Shops
      </h2>
      <ul className="mt-3 flex flex-wrap gap-3">
        {sellerList.slice(0, shopCount).map((seller) => (
          <li key={seller.store_slug}>
            <Link
              to={`/shops/${seller.store_slug}`}
              onClick={onOpen}
              className="flex h-14 items-center gap-3 rounded-full bg-muted pr-6 pl-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:bg-secondary"
            >
              <SellerAvatar
                storeName={seller.store_name}
                logo={seller.logo ?? null}
                className="size-10 bg-card text-base"
              />
              {seller.store_name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

type SearchContentProps = {
  categoryList: ApiCategory[]
  onClose: () => void
}

function SearchContent({ categoryList, onClose }: SearchContentProps) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [typedText, setTypedText] = useState("")
  const [searchText, setSearchText] = useState("")
  const [recentList, setRecentList] = useState<string[]>(loadRecentSearches)

  const cleanText = typedText.trim()
  const hasSearch = cleanText.length >= minSearchLength

  useEffect(() => {
    const timer = setTimeout(
      () => setSearchText(hasSearch ? cleanText : ""),
      typingDelay
    )
    return () => clearTimeout(timer)
  }, [cleanText, hasSearch])

  const productResult = useQuery({
    ...productListQuery(makePreviewFilters(searchText)),
    placeholderData: keepPreviousData,
  })
  const sellerResult = useQuery({
    ...sellerListQuery(searchText),
    enabled: searchText !== "",
  })

  const stockedList = categoryList.filter(
    (category) => category.product_count > 0
  )
  const isSearching =
    productResult.isPlaceholderData || (hasSearch && searchText !== cleanText)
  const productList = productResult.data
    ? productResult.data.results.map(toProductCardData)
    : []
  const productCount = productResult.data ? productResult.data.count : 0
  const productWord = productCount === 1 ? "product" : "products"
  const sellerList = searchText !== "" ? (sellerResult.data ?? []) : []

  function rememberSearch(text: string) {
    const otherList = recentList.filter(
      (item) => item.toLowerCase() !== text.toLowerCase()
    )
    saveRecentSearches([text, ...otherList].slice(0, maxRecentCount))
  }

  function openSearch(text: string, scope: string) {
    rememberSearch(text)
    onClose()
    navigate(getSearchUrl(text, scope))
  }

  function openPage(url: string) {
    onClose()
    navigate(url)
  }

  function rememberAndClose() {
    if (hasSearch) {
      rememberSearch(cleanText)
    }
    onClose()
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (cleanText === "") {
      openPage("/shop")
      return
    }
    openSearch(cleanText, "")
  }

  function openScope(scope: string, pageUrl: string) {
    if (hasSearch) {
      openSearch(cleanText, scope)
    } else {
      openPage(pageUrl)
    }
  }

  function clearText() {
    setTypedText("")
    inputRef.current?.focus()
  }

  function clearRecent() {
    saveRecentSearches([])
    setRecentList([])
  }

  let resultHeading = "Just added"
  if (searchText !== "") {
    resultHeading = `${productCount} ${productWord} for "${searchText}"`
  }
  const hasNoProducts =
    productResult.isSuccess && productList.length === 0 && !isSearching

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-4 pb-10 md:px-6 md:pt-6 md:pb-14">
      <Form
        action="/search"
        role="search"
        onSubmit={handleSubmit}
        className="flex items-center gap-2 md:gap-4"
      >
        <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full bg-muted pr-2 pl-5 focus-within:ring-2 focus-within:ring-ring md:h-16 md:pl-6">
          <SearchIcon aria-hidden="true" className="size-5 shrink-0" />
          <Input
            ref={inputRef}
            type="search"
            name="q"
            value={typedText}
            onChange={(event) => setTypedText(event.target.value)}
            placeholder="Search the store"
            aria-label="Search products and shops"
            autoComplete="off"
            autoFocus
            className="h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-lg font-medium tracking-tight focus-visible:ring-0 md:text-xl [&::-webkit-search-cancel-button]:hidden"
          />
          {typedText !== "" && (
            <button
              type="button"
              onClick={clearText}
              aria-label="Clear search"
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring pointer-fine:hover:text-foreground"
            >
              <XIcon aria-hidden="true" className="size-4.5" />
            </button>
          )}
          {cleanText !== "" && (
            <Button
              type="submit"
              className="hidden h-11 rounded-full px-6 sm:inline-flex"
            >
              Search
            </Button>
          )}
        </div>
        <SheetClose className="inline-flex h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:px-4 pointer-fine:hover:bg-muted">
          Close
        </SheetClose>
      </Form>

      <div className="mt-8 grid gap-10 md:mt-10 lg:min-h-96 lg:grid-cols-[1fr_15rem] lg:gap-20">
        <section
          aria-labelledby="search-results-heading"
          aria-busy={isSearching}
          className="min-w-0"
        >
          <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
            <h2
              id="search-results-heading"
              role="status"
              className={cn(headingStyle, "min-w-0 truncate tabular-nums")}
            >
              {isSearching ? "Searching..." : resultHeading}
            </h2>
            {searchText !== "" && productCount > previewCount && (
              <button
                type="button"
                onClick={() => openSearch(cleanText, "")}
                className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
              >
                See all
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>

          {productResult.isPending && <PreviewSkeleton />}
          {productResult.isError && (
            <p role="alert" className="text-base text-muted-foreground">
              We couldn't load products right now. You can still press Enter to
              search.
            </p>
          )}
          {hasNoProducts && (
            <p className="max-w-md text-2xl font-semibold tracking-tight text-balance">
              No products match. Check the spelling, or try a shorter word.
            </p>
          )}
          {productList.length > 0 && (
            <ul
              className={cn(
                "grid gap-4 transition-opacity sm:grid-cols-2 sm:gap-6 xl:grid-cols-4",
                isSearching && "opacity-50"
              )}
            >
              {productList.map((product) => (
                <ProductPreview
                  key={product.id}
                  product={product}
                  onOpen={rememberAndClose}
                />
              ))}
            </ul>
          )}

          {sellerList.length > 0 && (
            <ShopMatches sellerList={sellerList} onOpen={rememberAndClose} />
          )}
        </section>

        <div className="flex flex-col gap-10">
          <section aria-labelledby="search-scope-heading">
            <h2
              id="search-scope-heading"
              className={cn(headingStyle, "flex min-h-11 items-center")}
            >
              {hasSearch ? `Search "${cleanText}" in` : "Browse"}
            </h2>
            <ul>
              {stockedList.map((category) => (
                <li key={category.slug}>
                  <button
                    type="button"
                    onClick={() =>
                      openScope(category.slug, `/category/${category.slug}`)
                    }
                    className={cn(linkStyle, "w-full cursor-pointer text-left")}
                  >
                    {category.name}
                    {!hasSearch && (
                      <span className="text-sm font-normal text-muted-foreground tabular-nums">
                        {category.product_count}
                      </span>
                    )}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => openScope("shops", "/shops")}
                  className={cn(linkStyle, "w-full cursor-pointer text-left")}
                >
                  Shops
                </button>
              </li>
            </ul>
          </section>

          {recentList.length > 0 && !hasSearch && (
            <section aria-labelledby="search-recent-heading">
              <div className="flex min-h-11 items-center justify-between gap-4">
                <h2 id="search-recent-heading" className={headingStyle}>
                  Recent
                </h2>
                <button
                  type="button"
                  onClick={clearRecent}
                  className="inline-flex h-11 cursor-pointer items-center rounded-sm text-sm text-muted-foreground underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
                >
                  Clear
                </button>
              </div>
              <ul>
                {recentList.map((text) => (
                  <li key={text}>
                    <button
                      type="button"
                      onClick={() => openSearch(text, "")}
                      className={cn(
                        linkStyle,
                        "w-full cursor-pointer justify-start gap-3 text-left text-base font-normal"
                      )}
                    >
                      <ClockIcon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      <span className="min-w-0 truncate">{text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export function SearchPanel({ categoryList }: { categoryList: ApiCategory[] }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        aria-label="Search"
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full text-sm text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:w-auto lg:bg-muted lg:pr-5 lg:pl-4 xl:w-56 xl:justify-start pointer-fine:hover:bg-muted pointer-fine:hover:text-foreground"
      >
        <SearchIcon className="size-5 text-foreground lg:size-4.5" />
        <span className="hidden lg:inline">Search</span>
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="overflow-y-auto data-[side=top]:h-dvh lg:rounded-b-xl lg:data-[side=top]:h-auto lg:data-[side=top]:max-h-[92dvh]"
      >
        <SheetTitle className="sr-only">Search Iqraa Mart</SheetTitle>
        <SearchContent
          categoryList={categoryList}
          onClose={() => setIsOpen(false)}
        />
      </SheetContent>
    </Sheet>
  )
}
