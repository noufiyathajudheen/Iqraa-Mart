import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { Link } from "react-router"

import { CategoryPhoto } from "~/components/shared/category-photo"
import { ProductCard } from "~/components/shared/product-card"
import { ShopCard } from "~/components/shared/shop-card"
import { Button, buttonVariants } from "~/components/ui/button"
import { toast } from "~/components/ui/toast"
import {
  categoryListQuery,
  describeCouponLimit,
  getCoupons,
  getProducts,
  getSellers,
  readProductFilters,
  toProductCardData,
} from "~/lib/api/catalog"
import type {
  ApiCategory,
  ApiCoupon,
  ApiProductSummary,
  ApiSeller,
} from "~/lib/api/types"
import type { ProductCardData } from "~/lib/product-listing"
import {
  buttonSizeStyle,
  productGridStyle,
  productPhotoStyle,
} from "~/lib/styles"
import { cn, formatPrice, getSavingPercent } from "~/lib/utils"
import type { Route } from "./+types/home"

const loadedProductCount = 12
const sectionProductCount = 4
const heroProductCount = 8
const shopCount = 3

const sectionStyle = "mx-auto max-w-7xl px-4 pt-20 md:px-6 md:pt-32"

const sectionLinkStyle =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm text-sm whitespace-nowrap font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"

async function loadOrEmpty<Item>(request: Promise<Item[]>) {
  try {
    return await request
  } catch {
    const emptyList: Item[] = []
    return emptyList
  }
}

async function loadProducts(ordering: string) {
  const filters = readProductFilters(new URLSearchParams())
  filters.ordering = ordering
  filters.pageSize = loadedProductCount
  const productPage = await getProducts(filters)
  return productPage.results
}

function pickHeroProducts(productList: ApiProductSummary[]) {
  const inStockList = productList.filter((product) => product.has_stock)
  inStockList.sort(
    (first, second) => second.discount_percent - first.discount_percent
  )
  return inStockList.slice(0, heroProductCount)
}

function pickSections(
  heroList: ApiProductSummary[],
  newestList: ApiProductSummary[],
  popularList: ApiProductSummary[]
) {
  const shownIds = heroList.map((product) => product.id)

  function takeRow(productList: ApiProductSummary[]) {
    const unseenList = productList
      .filter((product) => !shownIds.includes(product.id))
      .slice(0, sectionProductCount)
    if (unseenList.length < sectionProductCount) {
      return []
    }
    for (const product of unseenList) {
      shownIds.push(product.id)
    }
    return unseenList
  }

  return {
    bestSellers: takeRow(
      popularList.filter((product) => product.sold_count > 0)
    ),
    newArrivals: takeRow(newestList),
  }
}

function getCategoryFallbacks(productList: ApiProductSummary[]) {
  const fallbackBySlug: Record<string, string> = {}
  for (const product of productList) {
    const slug = product.category ? product.category.slug : ""
    if (product.primary_image && !fallbackBySlug[slug]) {
      fallbackBySlug[slug] = product.primary_image
    }
  }
  return fallbackBySlug
}

export async function loader() {
  const [newestList, popularList, couponList, sellerList] = await Promise.all([
    loadOrEmpty(loadProducts("-created_at")),
    loadOrEmpty(loadProducts("-sold_count")),
    loadOrEmpty(getCoupons()),
    loadOrEmpty(getSellers()),
  ])
  const heroList = pickHeroProducts(newestList)
  const { bestSellers, newArrivals } = pickSections(
    heroList,
    newestList,
    popularList
  )

  return {
    heroProducts: heroList.map(toProductCardData),
    bestSellers: bestSellers.map(toProductCardData),
    newArrivals: newArrivals.map(toProductCardData),
    categoryFallbacks: getCategoryFallbacks(newestList),
    couponList,
    sellerList,
  }
}

export function meta() {
  return [
    { title: "Iqraa Mart | Independent shops, one cart" },
    {
      name: "description",
      content: "Shop products from independent shops and check out once.",
    },
  ]
}

type HeroTileProps = {
  product: ProductCardData
  isLead: boolean
}

function HeroTile({ product, isLead }: HeroTileProps) {
  const savingPercent = getSavingPercent(product.price, product.compareAtPrice)

  return (
    <li
      className={cn(
        "w-[82vw] shrink-0 snap-start sm:w-[30rem]",
        isLead && "sm:w-[34rem] lg:w-[42rem]"
      )}
    >
      <Link
        to={`/product/${product.slug}`}
        className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <span className="relative isolate block h-[24rem] overflow-hidden rounded-xl bg-muted md:h-[30rem]">
          {product.imageUrl && (
            <img
              src={product.imageUrl}
              alt=""
              fetchPriority={isLead ? "high" : "auto"}
              className={cn(
                productPhotoStyle,
                "transition-transform duration-700 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-[1.03]"
              )}
            />
          )}
          {savingPercent > 0 && (
            <span className="absolute top-4 left-4 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground tabular-nums">
              {savingPercent}% off
            </span>
          )}
        </span>
        <span className="flex items-baseline justify-between gap-4 px-1 pt-4">
          <span className="truncate text-lg font-medium underline-offset-4 pointer-fine:group-hover:underline">
            {product.name}
          </span>
          <span className="flex items-baseline gap-2 whitespace-nowrap tabular-nums">
            <span className="text-lg font-medium">
              {formatPrice(product.price)}
            </span>
            {savingPercent > 0 && (
              <s className="text-sm text-muted-foreground">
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

const arrowStyle =
  "inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-input transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:border-foreground"

function Hero({ productList }: { productList: ProductCardData[] }) {
  const stripRef = useRef<HTMLUListElement>(null)

  function scrollStrip(direction: number) {
    const strip = stripRef.current
    if (strip) {
      strip.scrollBy({ left: direction * strip.clientWidth * 0.6 })
    }
  }

  return (
    <section aria-labelledby="hero-heading" className="pt-10 md:pt-16">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:px-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h1
          id="hero-heading"
          className="max-w-3xl text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl"
        >
          Independent shops, one cart
        </h1>
        <div className="lg:max-w-sm lg:pb-2">
          <p className="text-base text-muted-foreground md:text-lg">
            Fill one cart from different shops and check out once. Pay online or
            when it arrives.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className={cn(buttonVariants(), buttonSizeStyle, "h-12 px-6")}
            >
              Shop all products
            </Link>
            <Link
              to="/deals"
              className={cn(
                buttonVariants({ variant: "outline" }),
                buttonSizeStyle,
                "h-12 px-6"
              )}
            >
              See deals
            </Link>
          </div>
        </div>
      </div>

      {productList.length > 0 && (
        <div className="mt-10 md:mt-14">
          <ul
            ref={stripRef}
            aria-label="Products picked for you"
            className="relative flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto scroll-smooth px-4 py-1 motion-reduce:scroll-auto md:scroll-px-6 md:gap-6 md:px-6 xl:scroll-px-[max(1.5rem,calc((100vw-80rem)/2+1rem))] xl:px-[max(1.5rem,calc((100vw-80rem)/2+1rem))]"
          >
            {productList.map((product, index) => (
              <HeroTile
                key={product.id}
                product={product}
                isLead={index === 0}
              />
            ))}
          </ul>
          {productList.length > 2 && (
            <div className="mx-auto mt-6 hidden max-w-7xl justify-end gap-3 px-6 md:flex">
              <button
                type="button"
                onClick={() => scrollStrip(-1)}
                aria-label="Show previous products"
                className={arrowStyle}
              >
                <ArrowLeftIcon aria-hidden="true" className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollStrip(1)}
                aria-label="Show more products"
                className={arrowStyle}
              >
                <ArrowRightIcon aria-hidden="true" className="size-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

type SectionHeaderProps = {
  id: string
  title: string
  linkLabel: string
  linkTo: string
}

function SectionHeader({ id, title, linkLabel, linkTo }: SectionHeaderProps) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 md:mb-10">
      <h2
        id={id}
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        {title}
      </h2>
      <Link to={linkTo} className={sectionLinkStyle}>
        {linkLabel}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

type CategoryGridProps = {
  categoryList: ApiCategory[]
  categoryFallbacks: Record<string, string>
}

function CategoryGrid({ categoryList, categoryFallbacks }: CategoryGridProps) {
  const stockedList = categoryList.filter(
    (category) => category.product_count > 0
  )
  if (stockedList.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="categories-heading" className={sectionStyle}>
      <SectionHeader
        id="categories-heading"
        title="Shop by category"
        linkLabel="All products"
        linkTo="/shop"
      />
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] md:gap-6 md:overflow-visible md:px-0">
        {stockedList.map((category) => (
          <li
            key={category.slug}
            className="group relative w-64 shrink-0 snap-start rounded-xl outline-offset-4 outline-ring has-[a:focus-visible]:outline-2 md:w-auto"
          >
            <div className="isolate aspect-4/5 overflow-hidden rounded-xl bg-muted">
              <CategoryPhoto
                imageUrl={category.image ?? null}
                fallbackUrl={categoryFallbacks[category.slug] ?? null}
              />
            </div>
            <div className="flex items-baseline justify-between gap-3 px-1 pt-4">
              <h3 className="text-lg font-medium">
                <Link
                  to={`/category/${category.slug}`}
                  className="underline-offset-4 outline-none after:absolute after:inset-0 pointer-fine:group-hover:underline"
                >
                  {category.name}
                </Link>
              </h3>
              <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {category.product_count}{" "}
                {category.product_count === 1 ? "product" : "products"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

type ProductSectionProps = {
  id: string
  title: string
  linkTo: string
  productList: ProductCardData[]
}

function ProductSection({
  id,
  title,
  linkTo,
  productList,
}: ProductSectionProps) {
  if (productList.length === 0) {
    return null
  }

  return (
    <section aria-labelledby={id} className={sectionStyle}>
      <SectionHeader
        id={id}
        title={title}
        linkLabel="See all"
        linkTo={linkTo}
      />
      <div className={cn(productGridStyle, "md:grid-cols-3 lg:grid-cols-4")}>
        {productList.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}

function CouponRow({ coupon }: { coupon: ApiCoupon }) {
  const limitText = describeCouponLimit(coupon)
  const [isCopied, setIsCopied] = useState(false)

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(coupon.code)
      setIsCopied(true)
    } catch {
      toast.add({ title: `Use code ${coupon.code} in your cart` })
    }
  }

  return (
    <li className="flex items-center justify-between gap-4 border-b py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold tracking-wide">{coupon.code}</p>
        <p className="text-sm text-muted-foreground">{coupon.description}</p>
        {limitText && (
          <p className="text-xs text-muted-foreground">{limitText}</p>
        )}
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={copyCode}
        aria-label={
          isCopied ? `${coupon.code} copied` : `Copy code ${coupon.code}`
        }
        className={buttonSizeStyle}
      >
        {isCopied ? (
          <CheckIcon aria-hidden="true" className="text-primary" />
        ) : (
          <CopyIcon aria-hidden="true" />
        )}
        {isCopied ? "Copied" : "Copy"}
      </Button>
    </li>
  )
}

function CouponOffers({ couponList }: { couponList: ApiCoupon[] }) {
  if (couponList.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="offers-heading" className={sectionStyle}>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <h2
            id="offers-heading"
            className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
          >
            Coupons you can use today
          </h2>
          <p className="mt-3 max-w-sm text-muted-foreground">
            Copy a code and enter it in your cart. One coupon works per order.
          </p>
        </div>
        <ul className="grid border-t md:grid-cols-2 md:gap-x-10">
          {couponList.map((coupon) => (
            <CouponRow key={coupon.code} coupon={coupon} />
          ))}
        </ul>
      </div>
    </section>
  )
}

function ShopList({ sellerList }: { sellerList: ApiSeller[] }) {
  if (sellerList.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="shops-heading" className={sectionStyle}>
      <SectionHeader
        id="shops-heading"
        title="Meet the shops"
        linkLabel="All shops"
        linkTo="/shops"
      />
      <ul
        className={cn(
          "grid gap-4 md:gap-6",
          sellerList.length > 1 && "sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {sellerList.slice(0, shopCount).map((seller) => (
          <li key={seller.store_slug}>
            <ShopCard
              seller={seller}
              headingLevel="h3"
              isWide={sellerList.length === 1}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function SellPrompt() {
  return (
    <section
      aria-labelledby="sell-heading"
      className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-32"
    >
      <div className="flex flex-col items-start gap-8 rounded-xl bg-secondary p-8 text-secondary-foreground md:flex-row md:items-end md:justify-between md:p-16">
        <div>
          <h2
            id="sell-heading"
            className="max-w-xl text-4xl font-semibold tracking-tight text-balance text-foreground md:text-5xl"
          >
            Have something to sell?
          </h2>
          <p className="mt-4 max-w-lg text-base md:text-lg">
            Open a shop, list your products and manage your orders from your own
            vendor dashboard.
          </p>
        </div>
        <Link
          to="/sell"
          className={cn(
            buttonVariants(),
            buttonSizeStyle,
            "h-12 shrink-0 px-6"
          )}
        >
          Open a shop
        </Link>
      </div>
    </section>
  )
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const categoryResult = useQuery(categoryListQuery)
  const { heroProducts, bestSellers, newArrivals } = loaderData
  const hasProducts = heroProducts.length > 0

  return (
    <>
      <Hero productList={heroProducts} />
      <CategoryGrid
        categoryList={categoryResult.data ?? []}
        categoryFallbacks={loaderData.categoryFallbacks}
      />
      <ProductSection
        id="bestsellers-heading"
        title="Best sellers"
        linkTo="/bestsellers"
        productList={bestSellers}
      />
      <ProductSection
        id="new-arrivals-heading"
        title="New arrivals"
        linkTo="/new-arrivals"
        productList={newArrivals}
      />
      {!hasProducts && (
        <div className={sectionStyle}>
          <p className="rounded-xl bg-muted px-6 py-12 text-center text-muted-foreground">
            We couldn't load any products right now. Please check back soon.
          </p>
        </div>
      )}
      <CouponOffers couponList={loaderData.couponList} />
      <ShopList sellerList={loaderData.sellerList} />
      <SellPrompt />
    </>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load the homepage
      </h1>
      <p className="mt-2 text-muted-foreground">
        The store may be waking up. Please refresh the page in a moment.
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
