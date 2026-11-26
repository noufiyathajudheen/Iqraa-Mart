import {
  MessageSquareTextIcon,
  SearchIcon,
  StarIcon,
  ThumbsUpIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react"
import { Form, Link, useNavigation, useSearchParams } from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { PageHeader } from "~/components/shared/page-header"
import { Button, buttonVariants } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { productList } from "~/lib/mock-data/products"
import { reviewList } from "~/lib/mock-data/reviews"
import { requireVendor } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/reviews"

const lowRatingLimit = 2

type ReviewRow = {
  id: string
  productName: string
  productSlug: string
  productLink: string
  productImageUrl: string
  customerName: string
  rating: number
  title: string
  comment: string
  createdOn: string
}

type RatingCount = {
  stars: number
  count: number
}

export async function loader({ request }: Route.LoaderArgs) {
  const vendor = await requireVendor(request)
  const url = new URL(request.url)
  const ratingFilter = url.searchParams.get("rating") ?? "all"
  const productFilter = url.searchParams.get("product") ?? "all"
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()

  const vendorProducts = productList.filter(
    (product) => product.vendorId === vendor.id
  )

  const allReviews: ReviewRow[] = []
  for (const review of reviewList) {
    const product = vendorProducts.find(
      (product) => product.id === review.productId
    )
    if (!product) {
      continue
    }
    let productLink = `/product/${product.slug}`
    if (product.status !== "approved") {
      productLink = `/vendor/products/${product.id}/edit`
    }
    allReviews.push({
      id: review.id,
      productName: product.name,
      productSlug: product.slug,
      productLink,
      productImageUrl: product.imageUrl,
      customerName: review.customerName,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      createdOn: review.createdOn,
    })
  }

  let ratingTotal = 0
  let positiveCount = 0
  let lowRatingCount = 0
  const ratingCounts: RatingCount[] = []
  for (let stars = 5; stars >= 1; stars--) {
    const count = allReviews.filter((review) => review.rating === stars).length
    ratingCounts.push({ stars, count })
    ratingTotal += stars * count
    if (stars >= 4) {
      positiveCount += count
    }
    if (stars <= lowRatingLimit) {
      lowRatingCount += count
    }
  }

  const productOptions = [{ label: "All products", value: "all" }]
  for (const product of vendorProducts) {
    const hasReviews = allReviews.some(
      (review) => review.productSlug === product.slug
    )
    if (hasReviews) {
      productOptions.push({ label: product.name, value: product.slug })
    }
  }

  const reviewRows = allReviews
    .filter((review) => {
      if (ratingFilter !== "all" && String(review.rating) !== ratingFilter) {
        return false
      }
      if (productFilter !== "all" && review.productSlug !== productFilter) {
        return false
      }
      const searchableText =
        `${review.productName} ${review.customerName} ${review.title} ${review.comment}`.toLowerCase()
      if (searchText !== "" && !searchableText.includes(searchText)) {
        return false
      }
      return true
    })
    .sort((first, second) => second.createdOn.localeCompare(first.createdOn))

  let averageRating = 0
  let positivePercent = 0
  if (allReviews.length > 0) {
    averageRating = ratingTotal / allReviews.length
    positivePercent = Math.round((positiveCount / allReviews.length) * 100)
  }

  return {
    reviewRows,
    totalReviewCount: allReviews.length,
    averageRating,
    positivePercent,
    lowRatingCount,
    ratingCounts,
    ratingFilter,
    productOptions,
  }
}

export function meta() {
  return [{ title: "Reviews | Iqraa Mart" }]
}

function Stars({ rating }: { rating: number }) {
  const starNumbers = [1, 2, 3, 4, 5]

  return (
    <span className="flex items-center gap-0.5">
      {starNumbers.map((number) => (
        <StarIcon
          key={number}
          aria-hidden="true"
          className={cn(
            "size-4",
            number <= rating ? "fill-accent text-accent" : "text-border"
          )}
        />
      ))}
      <span className="sr-only">Rated {rating} out of 5</span>
    </span>
  )
}

type StatCardProps = {
  label: string
  value: string
  note: string
  icon: LucideIcon
  iconStyle: string
}

function StatCard({ label, value, note, icon, iconStyle }: StatCardProps) {
  const Icon = icon

  return (
    <div className="flex h-full flex-col rounded-lg border bg-card p-4 text-card-foreground shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </dt>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-md",
            iconStyle
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <dd className="mt-2 text-2xl font-semibold tracking-tight tabular-nums md:text-3xl">
        {value}
      </dd>
      <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>
    </div>
  )
}

function getRatingUrl(searchParams: URLSearchParams, rating: string) {
  const params = new URLSearchParams(searchParams)
  if (rating === "all") {
    params.delete("rating")
  } else {
    params.set("rating", rating)
  }
  const queryString = params.toString()
  if (queryString === "") {
    return "/vendor/reviews"
  }
  return `/vendor/reviews?${queryString}`
}

const breakdownLinkStyle =
  "flex min-h-11 items-center gap-3 rounded-md px-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring pointer-fine:hover:bg-muted"

type RatingBreakdownProps = {
  ratingCounts: RatingCount[]
  totalReviewCount: number
  averageRating: number
  activeRating: string
}

function RatingBreakdown({
  ratingCounts,
  totalReviewCount,
  averageRating,
  activeRating,
}: RatingBreakdownProps) {
  const [searchParams] = useSearchParams()
  const isAllActive = activeRating === "all"

  return (
    <section
      aria-labelledby="breakdown-heading"
      className="rounded-lg border bg-card p-5 text-card-foreground lg:sticky lg:top-6"
    >
      <h2 id="breakdown-heading" className="text-base font-semibold">
        Rating breakdown
      </h2>
      <div className="mt-3 flex items-center gap-3">
        <p className="text-4xl font-semibold tracking-tight tabular-nums">
          {averageRating.toFixed(1)}
        </p>
        <div>
          <Stars rating={Math.round(averageRating)} />
          <p className="mt-0.5 text-sm text-muted-foreground">out of 5</p>
        </div>
      </div>

      <nav aria-label="Filter by rating" className="mt-4">
        <ul className="space-y-1">
          <li>
            <Link
              to={getRatingUrl(searchParams, "all")}
              preventScrollReset
              aria-current={isAllActive ? "page" : undefined}
              className={cn(
                breakdownLinkStyle,
                isAllActive && "bg-secondary text-secondary-foreground"
              )}
            >
              <span className="flex-1 font-medium">All ratings</span>
              <span className="text-muted-foreground tabular-nums">
                {totalReviewCount}
              </span>
            </Link>
          </li>
          {ratingCounts.map((ratingCount) => {
            const value = String(ratingCount.stars)
            const isActive = activeRating === value
            let percent = 0
            if (totalReviewCount > 0) {
              percent = Math.round((ratingCount.count / totalReviewCount) * 100)
            }
            return (
              <li key={ratingCount.stars}>
                <Link
                  to={getRatingUrl(searchParams, value)}
                  preventScrollReset
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    breakdownLinkStyle,
                    isActive && "bg-secondary text-secondary-foreground"
                  )}
                >
                  <span className="flex w-10 shrink-0 items-center gap-1 tabular-nums">
                    {ratingCount.stars}
                    <StarIcon
                      aria-hidden="true"
                      className="size-3.5 fill-accent text-accent"
                    />
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                  >
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums">
                    {ratingCount.count}
                    <span className="sr-only"> reviews</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </section>
  )
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const rating = searchParams.get("rating")
  const product = searchParams.get("product")

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="review-search" className="sr-only">
        Search reviews
      </label>
      <Input
        key={searchText}
        id="review-search"
        name="q"
        type="search"
        defaultValue={searchText}
        placeholder="Search by product, customer or review text"
        className="h-11 min-w-0 flex-1 px-3 text-base md:text-sm"
      />
      {rating && <input type="hidden" name="rating" value={rating} />}
      {product && <input type="hidden" name="product" value={product} />}
      <Button
        type="submit"
        variant="secondary"
        aria-label="Search"
        className={buttonSizeStyle}
      >
        <SearchIcon aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
      </Button>
    </Form>
  )
}

function getInitials(name: string) {
  const nameParts = name.split(" ")
  let initials = ""
  for (const part of nameParts) {
    if (part !== "" && initials.length < 2) {
      initials += part[0].toUpperCase()
    }
  }
  return initials
}

function ReviewCard({ review }: { review: ReviewRow }) {
  const isLowRating = review.rating <= lowRatingLimit

  return (
    <li className="rounded-lg border bg-card p-5 text-card-foreground">
      <article className="flex h-full flex-col">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
          >
            {getInitials(review.customerName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{review.customerName}</p>
            <time
              dateTime={review.createdOn}
              className="text-sm text-muted-foreground"
            >
              {formatDate(review.createdOn)}
            </time>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Stars rating={review.rating} />
            {isLowRating && (
              <span className="rounded-sm bg-destructive/10 px-1.5 py-0.5 text-xs font-medium text-destructive">
                Needs attention
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-4 text-base font-semibold">{review.title}</h3>
        <p className="mt-1 mb-4 text-sm leading-relaxed">{review.comment}</p>

        <Link
          to={review.productLink}
          className="mt-auto flex items-center gap-3 rounded-md bg-muted p-2 text-sm focus-visible:outline-2 focus-visible:outline-ring pointer-fine:hover:bg-secondary"
        >
          <img
            src={review.productImageUrl}
            alt=""
            width={40}
            height={40}
            loading="lazy"
            className="size-10 shrink-0 rounded-sm bg-card object-cover"
          />
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">
              Reviewed product
            </span>
            <span className="block font-medium text-primary">
              {review.productName}
            </span>
          </span>
        </Link>
      </article>
    </li>
  )
}

function NoReviewsYet() {
  return (
    <div className="mt-6 rounded-lg border border-dashed px-6 py-12 text-center">
      <MessageSquareTextIcon
        aria-hidden="true"
        className="mx-auto size-8 text-muted-foreground"
      />
      <h2 className="mt-3 text-lg font-medium">No reviews yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Reviews show up here after shoppers rate your products.
      </p>
    </div>
  )
}

function NoMatchingReviews() {
  return (
    <div className="rounded-lg border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No reviews match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try different words, or a different rating or product.
      </p>
      <Link
        to="/vendor/reviews"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Show all reviews
      </Link>
    </div>
  )
}

export default function VendorReviews({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/vendor/reviews"

  const hasActiveFilters =
    searchParams.has("rating") ||
    searchParams.has("product") ||
    searchParams.has("q")
  const reviewCount = loaderData.reviewRows.length
  const reviewWord = reviewCount === 1 ? "review" : "reviews"
  const totalWord = loaderData.totalReviewCount === 1 ? "review" : "reviews"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <PageHeader
        title="Reviews"
        description="What shoppers say about your products."
      />

      {loaderData.totalReviewCount === 0 ? (
        <NoReviewsYet />
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            <StatCard
              label="Average rating"
              value={loaderData.averageRating.toFixed(1)}
              note="Out of 5 stars"
              icon={StarIcon}
              iconStyle="bg-accent text-accent-foreground"
            />
            <StatCard
              label="Total reviews"
              value={String(loaderData.totalReviewCount)}
              note={`All ${totalWord} on your products`}
              icon={MessageSquareTextIcon}
              iconStyle="bg-primary text-primary-foreground"
            />
            <StatCard
              label="Positive"
              value={`${loaderData.positivePercent}%`}
              note="Rated 4 or 5 stars"
              icon={ThumbsUpIcon}
              iconStyle="bg-secondary text-secondary-foreground"
            />
            <StatCard
              label="Needs attention"
              value={String(loaderData.lowRatingCount)}
              note={`Rated ${lowRatingLimit} stars or fewer`}
              icon={TriangleAlertIcon}
              iconStyle="bg-destructive text-destructive-foreground"
            />
          </dl>

          <div className="mt-6 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
            <RatingBreakdown
              ratingCounts={loaderData.ratingCounts}
              totalReviewCount={loaderData.totalReviewCount}
              averageRating={loaderData.averageRating}
              activeRating={loaderData.ratingFilter}
            />

            <div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <SearchForm />
                <FilterSelect
                  label="Filter by product"
                  paramName="product"
                  options={loaderData.productOptions}
                />
              </div>

              <div className="mt-3 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
                <p
                  role="status"
                  className="text-sm text-muted-foreground tabular-nums"
                >
                  {reviewCount} {reviewWord}, newest first
                </p>
                {hasActiveFilters && (
                  <Link
                    to="/vendor/reviews"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Clear all
                  </Link>
                )}
              </div>

              <div
                aria-busy={isUpdating}
                className={cn("transition-opacity", isUpdating && "opacity-60")}
              >
                {reviewCount === 0 ? (
                  <NoMatchingReviews />
                ) : (
                  <ul className="grid gap-3 xl:grid-cols-2">
                    {loaderData.reviewRows.map((review) => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your reviews
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link
        to="/vendor/dashboard"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to dashboard
      </Link>
    </div>
  )
}
