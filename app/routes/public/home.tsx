import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  MapPinIcon,
  ShoppingBagIcon,
  StarIcon,
} from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { AddToCartButton } from "~/components/shared/add-to-cart-button"
import { Price } from "~/components/shared/price"
import { ProductCard } from "~/components/shared/product-card"
import { Button, buttonVariants } from "~/components/ui/button"
import { categoryList } from "~/lib/mock-data/categories"
import { couponList } from "~/lib/mock-data/coupons"
import { vendorList } from "~/lib/mock-data/vendors"
import type { ProductCardData } from "~/lib/product-listing"
import { getApprovedProducts, toProductCardData } from "~/lib/products.server"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import type { Coupon } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/home"

type CategorySummary = {
  slug: string
  name: string
  imageUrl: string
  productCount: number
}

type ShopSummary = {
  id: string
  slug: string
  name: string
  location: string
  rating: number
  imageUrls: string[]
}

const sectionProductCount = 4
const shopPreviewImageCount = 2

const sectionLinkStyle =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm text-sm whitespace-nowrap font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"

function getSaving(product: ProductCardData) {
  if (!product.oldPrice) {
    return 0
  }
  return product.oldPrice - product.price
}

function compareDeals(first: ProductCardData, second: ProductCardData) {
  if (first.percentOff !== second.percentOff) {
    return second.percentOff - first.percentOff
  }
  return getSaving(second) - getSaving(first)
}

function getCategorySummaries(): CategorySummary[] {
  const summaries: CategorySummary[] = []
  for (const category of categoryList) {
    const categoryProducts = getApprovedProducts()
      .filter((product) => product.categorySlug === category.slug)
      .sort((first, second) => second.soldCount - first.soldCount)
    if (categoryProducts.length > 0) {
      summaries.push({
        slug: category.slug,
        name: category.name,
        imageUrl: categoryProducts[0].imageUrl,
        productCount: categoryProducts.length,
      })
    }
  }
  return summaries
}

function getShopSummaries(): ShopSummary[] {
  const activeVendors = vendorList.filter(
    (vendor) => vendor.status === "active"
  )
  return activeVendors.map((vendor) => {
    const shopProducts = getApprovedProducts().filter(
      (product) => product.vendorId === vendor.id
    )
    return {
      id: vendor.id,
      slug: vendor.slug,
      name: vendor.name,
      location: vendor.location,
      rating: vendor.rating,
      imageUrls: shopProducts
        .slice(0, shopPreviewImageCount)
        .map((product) => product.imageUrl),
    }
  })
}

export function loader() {
  const deals = getApprovedProducts()
    .filter((product) => product.oldPrice !== null)
    .map(toProductCardData)
    .sort(compareDeals)

  const featuredProducts = getApprovedProducts()
    .filter((product) => product.isFeatured)
    .slice(0, sectionProductCount)

  const bestSellers = getApprovedProducts()
    .sort((first, second) => second.soldCount - first.soldCount)
    .slice(0, sectionProductCount)

  const newestProducts = getApprovedProducts()
    .sort((first, second) => second.addedOn.localeCompare(first.addedOn))
    .slice(0, sectionProductCount)

  const offers = couponList.filter((coupon) => coupon.isActive)

  return {
    deals,
    categories: getCategorySummaries(),
    featured: featuredProducts.map(toProductCardData),
    bestSellers: bestSellers.map(toProductCardData),
    newArrivals: newestProducts.map(toProductCardData),
    offers,
    shops: getShopSummaries(),
  }
}

export function meta() {
  return [
    { title: "Iqraa Mart | Deals from independent shops" },
    {
      name: "description",
      content:
        "Shop this week's deals from independent shops, all in one cart.",
    },
  ]
}

function DealIntro({ shopCount }: { shopCount: number }) {
  return (
    <div className="flex flex-col gap-5 pb-5 md:flex-row md:items-end md:justify-between md:gap-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          This week's best deals from {shopCount} independent shops
        </h1>
        <p className="mt-3 max-w-xl text-base text-muted-foreground">
          Every deal comes from a different shop. Add any of them to your cart
          and check out once.
        </p>
      </div>
      <Link
        to="/deals"
        className={cn(
          buttonVariants(),
          buttonSizeStyle,
          "self-start md:self-auto"
        )}
      >
        See all deals
        <ArrowRightIcon aria-hidden="true" />
      </Link>
    </div>
  )
}

type DealCartActionProps = {
  deal: ProductCardData
  isCompact: boolean
}

function DealCartAction({ deal, isCompact }: DealCartActionProps) {
  if (!deal.hasOptions) {
    return (
      <AddToCartButton
        productId={deal.id}
        productName={deal.name}
        isInStock={deal.stock > 0}
        isCompact={isCompact}
      />
    )
  }

  if (isCompact) {
    return (
      <Link
        to={`/product/${deal.slug}`}
        aria-label={`Add to cart: ${deal.name}`}
        className={cn(buttonVariants(), "size-11")}
      >
        <ShoppingBagIcon aria-hidden="true" className="size-5" />
      </Link>
    )
  }

  return (
    <Link
      to={`/product/${deal.slug}`}
      className={cn(buttonVariants(), buttonSizeStyle, "relative z-10")}
    >
      <ShoppingBagIcon aria-hidden="true" />
      Add to cart
    </Link>
  )
}

type DealCellProps = {
  deal: ProductCardData
  isFeatured: boolean
}

function DealCell({ deal, isFeatured }: DealCellProps) {
  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-md outline-offset-4 outline-ring has-[a:focus-visible]:outline-2",
        isFeatured &&
          "col-span-2 rounded-lg bg-muted p-4 lg:row-span-2 lg:flex-row lg:gap-6 lg:p-6"
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-md bg-muted",
          isFeatured ? "aspect-4/3 lg:aspect-auto lg:flex-1" : "aspect-16/10"
        )}
      >
        <img
          src={deal.imageUrl}
          alt=""
          loading={isFeatured ? "eager" : "lazy"}
          fetchPriority={isFeatured ? "high" : "auto"}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-[1.03]"
        />
        <span className="absolute top-2 left-2 rounded-sm bg-accent px-1.5 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">
          {deal.percentOff}% off
        </span>
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-col",
          isFeatured && "lg:w-2/5 lg:shrink-0 lg:justify-center"
        )}
      >
        <h2
          className={cn(
            "mt-3 font-semibold tracking-tight",
            isFeatured
              ? "text-xl md:text-2xl lg:mt-0"
              : "line-clamp-1 text-sm sm:text-base"
          )}
        >
          <Link
            to={`/product/${deal.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {deal.name}
          </Link>
        </h2>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          <span className="sr-only">Sold by </span>
          {deal.vendorName}
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, in </span>
          {deal.categoryName}
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <Price
            price={deal.price}
            oldPrice={deal.oldPrice}
            size={isFeatured ? "large" : "medium"}
          />
          {!isFeatured && (
            <div className="relative z-10 shrink-0">
              <DealCartAction deal={deal} isCompact />
            </div>
          )}
        </div>
        {isFeatured && (
          <div className="relative z-10 mt-4 self-start">
            <DealCartAction deal={deal} isCompact={false} />
          </div>
        )}
      </div>
    </article>
  )
}

function DealMosaic({ deals }: { deals: ProductCardData[] }) {
  const shopNames = deals.map((deal) => deal.vendorName)
  const shopCount = new Set(shopNames).size

  if (deals.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-6 md:pt-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            No deals running right now
          </h1>
          <p className="mt-3 text-muted-foreground">
            New deals are added every week. Browse every product in the
            meantime.
          </p>
          <Link
            to="/shop"
            className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
          >
            Browse all products
          </Link>
        </div>
      </section>
    )
  }

  const featuredDeal = deals[0]
  const otherDeals = deals.slice(1, 5)

  return (
    <section
      aria-label="This week's deals"
      className="mx-auto max-w-7xl px-4 pt-6 md:pt-8"
    >
      <DealIntro shopCount={shopCount} />
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-6 lg:grid-cols-4">
        <DealCell deal={featuredDeal} isFeatured />
        {otherDeals.map((deal) => (
          <DealCell key={deal.id} deal={deal} isFeatured={false} />
        ))}
      </div>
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
    <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
      <h2 id={id} className="text-2xl font-semibold tracking-tight">
        {title}
      </h2>
      <Link to={linkTo} className={sectionLinkStyle}>
        {linkLabel}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

type ProductSectionProps = {
  id: string
  title: string
  linkLabel: string
  linkTo: string
  products: ProductCardData[]
}

function ProductSection({
  id,
  title,
  linkLabel,
  linkTo,
  products,
}: ProductSectionProps) {
  if (products.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby={id}
      className="mx-auto max-w-7xl px-4 pt-14 md:pt-20"
    >
      <SectionHeader
        id={id}
        title={title}
        linkLabel={linkLabel}
        linkTo={linkTo}
      />
      <div className={cn(productGridStyle, "lg:grid-cols-4")}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}

function CategoryGrid({ categories }: { categories: CategorySummary[] }) {
  if (categories.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="categories-heading"
      className="mx-auto max-w-7xl px-4 pt-14 md:pt-20"
    >
      <SectionHeader
        id="categories-heading"
        title="Shop by category"
        linkLabel="All products"
        linkTo="/shop"
      />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-5">
        {categories.map((category) => (
          <li
            key={category.slug}
            className="group relative rounded-md outline-offset-4 outline-ring last:odd:col-span-2 has-[a:focus-visible]:outline-2 sm:last:odd:col-span-1"
          >
            <div className="aspect-4/3 overflow-hidden rounded-md bg-muted">
              <img
                src={category.imageUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-105"
              />
            </div>
            <div className="pt-3">
              <h3 className="text-base font-medium">
                <Link
                  to={`/category/${category.slug}`}
                  className="outline-none after:absolute after:inset-0"
                >
                  {category.name}
                </Link>
              </h3>
              <p className="text-xs text-muted-foreground tabular-nums">
                {category.productCount}{" "}
                {category.productCount === 1 ? "product" : "products"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CopyCodeButton({ code }: { code: string }) {
  const [wasCopied, setWasCopied] = useState(false)

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setWasCopied(true)
    } catch {
      setWasCopied(false)
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={copyCode}
      className={buttonSizeStyle}
    >
      {wasCopied ? (
        <CheckIcon aria-hidden="true" />
      ) : (
        <CopyIcon aria-hidden="true" />
      )}
      {wasCopied ? "Copied" : "Copy code"}
      <span className="sr-only"> {code}</span>
    </Button>
  )
}

function OfferCard({ offer }: { offer: Coupon }) {
  let discountText = `${formatPrice(offer.value)} off`
  if (offer.type === "percent") {
    discountText = `${offer.value}% off`
  }

  return (
    <li className="flex flex-col gap-4 rounded-md border-2 border-dashed border-accent bg-card p-5 text-card-foreground sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-2xl font-semibold tracking-tight">{discountText}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          On orders over {formatPrice(offer.minOrderTotal)}. Ends{" "}
          {formatDate(offer.expiresOn)}.
        </p>
        <p className="mt-3 text-sm">
          Use code{" "}
          <code className="rounded-md bg-secondary px-2 py-1 font-mono text-base font-semibold tracking-wider text-secondary-foreground">
            {offer.code}
          </code>{" "}
          at checkout
        </p>
      </div>
      <CopyCodeButton code={offer.code} />
    </li>
  )
}

function OffersSection({ offers }: { offers: Coupon[] }) {
  if (offers.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="offers-heading"
      className="mx-auto max-w-7xl px-4 pt-14 md:pt-20"
    >
      <h2
        id="offers-heading"
        className="mb-5 text-2xl font-semibold tracking-tight md:mb-6"
      >
        Offers
      </h2>
      <ul className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        {offers.map((offer) => (
          <OfferCard key={offer.code} offer={offer} />
        ))}
      </ul>
    </section>
  )
}

function ShopCard({ shop }: { shop: ShopSummary }) {
  return (
    <article className="relative flex items-center gap-3 rounded-lg border bg-card p-3 text-card-foreground outline-offset-4 outline-ring has-[a:focus-visible]:outline-2 sm:flex-col sm:items-stretch">
      <div className="grid w-32 shrink-0 grid-cols-2 gap-1.5 sm:w-auto">
        {shop.imageUrls.map((imageUrl) => (
          <img
            key={imageUrl}
            src={imageUrl}
            alt=""
            loading="lazy"
            className="aspect-square w-full rounded-sm bg-muted object-cover"
          />
        ))}
      </div>
      <div className="px-1 pb-1">
        <h3 className="text-base font-medium">
          <Link
            to={`/store/${shop.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {shop.name}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 tabular-nums">
            <StarIcon
              aria-hidden="true"
              className="size-4 fill-accent text-accent"
            />
            <span className="sr-only">Rated</span>
            {shop.rating.toFixed(1)}
          </span>
          <span className="flex items-center gap-1">
            <MapPinIcon aria-hidden="true" className="size-4" />
            {shop.location}
          </span>
        </p>
      </div>
    </article>
  )
}

function ShopList({ shops }: { shops: ShopSummary[] }) {
  return (
    <section
      aria-labelledby="shops-heading"
      className="mx-auto max-w-7xl px-4 pt-14 md:pt-20"
    >
      <SectionHeader
        id="shops-heading"
        title="Shops on Iqraa Mart"
        linkLabel="See all shops"
        linkTo="/shops"
      />
      {shops.length === 0 ? (
        <p className="text-muted-foreground">No shops are open yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shops.map((shop) => (
            <ShopCard key={shop.id} shop={shop} />
          ))}
        </div>
      )}
    </section>
  )
}

function SellPrompt() {
  return (
    <section
      aria-labelledby="sell-heading"
      className="mx-auto max-w-7xl px-4 pt-14 pb-14 md:pt-20 md:pb-20"
    >
      <div className="dark flex flex-col gap-6 rounded-lg border bg-background p-6 text-foreground md:flex-row md:items-center md:justify-between md:p-10">
        <div>
          <h2
            id="sell-heading"
            className="text-2xl font-semibold tracking-tight"
          >
            Have something to sell?
          </h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Open a shop, list your products and manage your orders from your own
            vendor dashboard.
          </p>
        </div>
        <Link
          to="/sell"
          className={cn(buttonVariants(), buttonSizeStyle, "self-start")}
        >
          Open a shop
        </Link>
      </div>
    </section>
  )
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <DealMosaic deals={loaderData.deals} />
      <CategoryGrid categories={loaderData.categories} />
      <ProductSection
        id="featured-heading"
        title="Featured products"
        linkLabel="See all"
        linkTo="/shop"
        products={loaderData.featured}
      />
      <OffersSection offers={loaderData.offers} />
      <ProductSection
        id="best-sellers-heading"
        title="Best sellers"
        linkLabel="See all"
        linkTo="/bestsellers"
        products={loaderData.bestSellers}
      />
      <ProductSection
        id="new-arrivals-heading"
        title="New arrivals"
        linkLabel="See all"
        linkTo="/new-arrivals"
        products={loaderData.newArrivals}
      />
      <ShopList shops={loaderData.shops} />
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
        Please refresh the page. If it keeps happening, browse all products
        instead.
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
