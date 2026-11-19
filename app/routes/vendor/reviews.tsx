import { MessageSquareTextIcon, StarIcon } from "lucide-react"
import { Link, useNavigation, useSearchParams } from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { buttonVariants } from "~/components/ui/button"
import { productList } from "~/lib/mock-data/products"
import { reviewList } from "~/lib/mock-data/reviews"
import { requireVendor } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/reviews"

const ratingOptions = [
  { label: "All ratings", value: "all" },
  { label: "5 stars", value: "5" },
  { label: "4 stars", value: "4" },
  { label: "3 stars", value: "3" },
  { label: "2 stars", value: "2" },
  { label: "1 star", value: "1" },
]

type ReviewRow = {
  id: string
  productName: string
  productSlug: string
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
    allReviews.push({
      id: review.id,
      productName: product.name,
      productSlug: product.slug,
      customerName: review.customerName,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      createdOn: review.createdOn,
    })
  }

  let ratingTotal = 0
  const ratingCounts: RatingCount[] = []
  for (let stars = 5; stars >= 1; stars--) {
    const count = allReviews.filter((review) => review.rating === stars).length
    ratingCounts.push({ stars, count })
    ratingTotal += stars * count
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
      return true
    })
    .sort((first, second) => second.createdOn.localeCompare(first.createdOn))

  let averageRating = 0
  if (allReviews.length > 0) {
    averageRating = ratingTotal / allReviews.length
  }

  return {
    reviewRows,
    totalReviewCount: allReviews.length,
    averageRating,
    ratingCounts,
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

type RatingSummaryProps = {
  averageRating: number
  totalReviewCount: number
  ratingCounts: RatingCount[]
}

function RatingSummary({
  averageRating,
  totalReviewCount,
  ratingCounts,
}: RatingSummaryProps) {
  const reviewWord = totalReviewCount === 1 ? "review" : "reviews"

  return (
    <section
      aria-labelledby="summary-heading"
      className="flex flex-col gap-6 rounded-xl border bg-card p-5 text-card-foreground sm:flex-row sm:items-center md:p-6"
    >
      <div className="sm:w-48 sm:shrink-0">
        <h2 id="summary-heading" className="sr-only">
          Rating summary
        </h2>
        <p className="text-4xl font-semibold tracking-tight tabular-nums">
          {averageRating.toFixed(1)}
        </p>
        <div className="mt-1">
          <Stars rating={Math.round(averageRating)} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          From {totalReviewCount} {reviewWord}
        </p>
      </div>
      <ul className="flex-1 space-y-2">
        {ratingCounts.map((ratingCount) => {
          let percent = 0
          if (totalReviewCount > 0) {
            percent = Math.round((ratingCount.count / totalReviewCount) * 100)
          }
          return (
            <li
              key={ratingCount.stars}
              className="flex items-center gap-3 text-sm"
            >
              <span className="w-12 shrink-0 tabular-nums">
                {ratingCount.stars} star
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
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ReviewCard({ review }: { review: ReviewRow }) {
  return (
    <li className="rounded-xl border bg-card p-5 text-card-foreground">
      <article>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Stars rating={review.rating} />
          <time
            dateTime={review.createdOn}
            className="text-sm text-muted-foreground"
          >
            {formatDate(review.createdOn)}
          </time>
        </div>
        <h3 className="mt-2 text-base font-semibold">{review.title}</h3>
        <p className="mt-1 text-sm">{review.comment}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          {review.customerName} on{" "}
          <Link
            to={`/product/${review.productSlug}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {review.productName}
          </Link>
        </p>
      </article>
    </li>
  )
}

export default function VendorReviews({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/vendor/reviews"

  const hasActiveFilters =
    searchParams.has("rating") || searchParams.has("product")
  const reviewCount = loaderData.reviewRows.length
  const reviewWord = reviewCount === 1 ? "review" : "reviews"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Reviews
      </h1>
      <p className="mt-1 text-muted-foreground">
        What shoppers say about your products.
      </p>

      {loaderData.totalReviewCount === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
          <MessageSquareTextIcon
            aria-hidden="true"
            className="mx-auto size-8 text-muted-foreground"
          />
          <h2 className="mt-3 text-lg font-medium">No reviews yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Reviews show up here after shoppers rate your products.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6">
            <RatingSummary
              averageRating={loaderData.averageRating}
              totalReviewCount={loaderData.totalReviewCount}
              ratingCounts={loaderData.ratingCounts}
            />
          </div>

          <div className="mt-6 mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-h-11 items-center gap-4">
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
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <FilterSelect
                label="Filter by rating"
                paramName="rating"
                options={ratingOptions}
              />
              <FilterSelect
                label="Filter by product"
                paramName="product"
                options={loaderData.productOptions}
              />
            </div>
          </div>

          <div
            aria-busy={isUpdating}
            className={cn("transition-opacity", isUpdating && "opacity-60")}
          >
            {reviewCount === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center">
                <h2 className="text-lg font-medium">
                  No reviews match these filters
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different rating or product.
                </p>
                <Link
                  to="/vendor/reviews"
                  className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
                >
                  Show all reviews
                </Link>
              </div>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {loaderData.reviewRows.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </ul>
            )}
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
