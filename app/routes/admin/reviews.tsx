import {
  CircleCheckIcon,
  MessageSquareTextIcon,
  SearchIcon,
  StarIcon,
  Trash2Icon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react"
import {
  data,
  Form,
  Link,
  redirect,
  useNavigation,
  useSearchParams,
} from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { PageHeader } from "~/components/shared/page-header"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { productList } from "~/lib/mock-data/products"
import { reviewList } from "~/lib/mock-data/reviews"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Review } from "~/lib/types"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/reviews"

const lowRatingLimit = 2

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
  productImageUrl: string
  shopId: string
  shopName: string
  customerName: string
  rating: number
  title: string
  comment: string
  createdOn: string
}

function toReviewRow(review: Review) {
  const product = productList.find((product) => product.id === review.productId)
  const shop = vendorList.find((vendor) => vendor.id === product?.vendorId)
  const row: ReviewRow = {
    id: review.id,
    productName: product ? product.name : "Removed product",
    productSlug: product ? product.slug : "",
    productImageUrl: product ? product.imageUrl : "",
    shopId: shop ? shop.id : "",
    shopName: shop ? shop.name : "Unknown shop",
    customerName: review.customerName,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    createdOn: review.createdOn,
  }
  return row
}

function matchesFilters(
  review: ReviewRow,
  searchText: string,
  rating: string,
  shop: string
) {
  if (rating !== "all" && String(review.rating) !== rating) {
    return false
  }
  if (shop !== "all" && review.shopId !== shop) {
    return false
  }
  const searchableText =
    `${review.productName} ${review.customerName} ${review.title} ${review.comment}`.toLowerCase()
  if (searchText !== "" && !searchableText.includes(searchText)) {
    return false
  }
  return true
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  const url = new URL(request.url)
  const ratingFilter = url.searchParams.get("rating") ?? "all"
  const shopFilter = url.searchParams.get("shop") ?? "all"
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()

  const allReviews = reviewList.map(toReviewRow)

  const reviewRows = allReviews
    .filter((review) =>
      matchesFilters(review, searchText, ratingFilter, shopFilter)
    )
    .sort((first, second) => second.createdOn.localeCompare(first.createdOn))

  let ratingTotal = 0
  let lowRatingCount = 0
  for (const review of allReviews) {
    ratingTotal += review.rating
    if (review.rating <= lowRatingLimit) {
      lowRatingCount += 1
    }
  }

  let averageRating = 0
  if (allReviews.length > 0) {
    averageRating = ratingTotal / allReviews.length
  }

  const shopOptions = [{ label: "All shops", value: "all" }]
  for (const vendor of vendorList) {
    const hasReviews = allReviews.some((review) => review.shopId === vendor.id)
    if (hasReviews) {
      shopOptions.push({ label: vendor.name, value: vendor.id })
    }
  }

  const selectedId = url.searchParams.get("remove")
  const reviewToRemove = allReviews.find((review) => review.id === selectedId)

  return {
    reviewRows,
    reviewToRemove: reviewToRemove ?? null,
    totalReviewCount: allReviews.length,
    averageRating,
    lowRatingCount,
    shopOptions,
    isRemoved: url.searchParams.get("saved") === "removed",
  }
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const reviewId = String(formData.get("reviewId") ?? "")

  const review = reviewList.find((review) => review.id === reviewId)
  if (!review) {
    throw data("Review not found", { status: 404 })
  }

  reviewList.splice(reviewList.indexOf(review), 1)

  const url = new URL(request.url)
  url.searchParams.delete("remove")
  url.searchParams.set("saved", "removed")
  return redirect(`/admin/reviews?${url.searchParams.toString()}`)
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

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const rating = searchParams.get("rating")
  const shop = searchParams.get("shop")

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
      {shop && <input type="hidden" name="shop" value={shop} />}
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

function ReviewCard({ review }: { review: ReviewRow }) {
  const [searchParams] = useSearchParams()
  const isLowRating = review.rating <= lowRatingLimit

  const removeParams = new URLSearchParams(searchParams)
  removeParams.delete("saved")
  removeParams.set("remove", review.id)

  return (
    <li className="rounded-lg border bg-card p-5 text-card-foreground">
      <article className="flex h-full flex-col">
        <div className="flex items-start gap-3">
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
                Low rating
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-4 text-base font-semibold">{review.title}</h3>
        <p className="mt-1 mb-4 text-sm leading-relaxed">{review.comment}</p>

        <div className="mt-auto flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-md bg-muted p-2 text-sm">
            {review.productImageUrl && (
              <img
                src={review.productImageUrl}
                alt=""
                width={40}
                height={40}
                loading="lazy"
                className="size-10 shrink-0 rounded-sm bg-card object-cover"
              />
            )}
            <span className="min-w-0">
              <span className="block truncate font-medium">
                {review.productName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {review.shopName}
              </span>
            </span>
          </div>
          <Link
            to={`?${removeParams.toString()}`}
            preventScrollReset
            aria-label={`Remove review by ${review.customerName}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "size-11 shrink-0 p-0 text-destructive md:size-9"
            )}
          >
            <Trash2Icon aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  )
}

function RemoveReviewDialog({ review }: { review: ReviewRow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const isRemoving = navigation.state === "submitting"

  function closeDialog() {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete("remove")
    nextParams.delete("saved")
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Remove this review?
          </DialogTitle>
          <DialogDescription className="text-sm">
            "{review.title}" by {review.customerName} on {review.productName} is
            removed for good. Shoppers and the vendor will no longer see it.
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="reviewId" value={review.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Keep review
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={isRemoving}
              className={buttonSizeStyle}
            >
              {isRemoving ? "Removing..." : "Remove review"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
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
        Reviews show up here after shoppers rate products.
      </p>
    </div>
  )
}

function NoMatchingReviews() {
  return (
    <div className="rounded-lg border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No reviews match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try different words, or a different rating or shop.
      </p>
      <Link
        to="/admin/reviews"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Show all reviews
      </Link>
    </div>
  )
}

export default function AdminReviews({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/reviews"

  const hasActiveFilters =
    searchParams.has("rating") ||
    searchParams.has("shop") ||
    searchParams.has("q")
  const reviewCount = loaderData.reviewRows.length
  const reviewWord = reviewCount === 1 ? "review" : "reviews"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <PageHeader
        title="Reviews"
        description="See what shoppers say across all shops and remove reviews that break the rules. Sample data."
      />

      {loaderData.isRemoved && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Review removed.
        </p>
      )}

      {loaderData.totalReviewCount === 0 ? (
        <NoReviewsYet />
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
            <StatCard
              label="Total reviews"
              value={String(loaderData.totalReviewCount)}
              note="Across all shops"
              icon={MessageSquareTextIcon}
              iconStyle="bg-primary text-primary-foreground"
            />
            <StatCard
              label="Average rating"
              value={loaderData.averageRating.toFixed(1)}
              note="Out of 5 stars"
              icon={StarIcon}
              iconStyle="bg-accent text-accent-foreground"
            />
            <StatCard
              label="Low ratings"
              value={String(loaderData.lowRatingCount)}
              note={`Rated ${lowRatingLimit} stars or fewer`}
              icon={TriangleAlertIcon}
              iconStyle="bg-destructive text-destructive-foreground"
            />
          </dl>

          <div className="mt-6 flex flex-col gap-3 md:flex-row">
            <SearchForm />
            <FilterSelect
              label="Filter by rating"
              paramName="rating"
              options={ratingOptions}
            />
            <FilterSelect
              label="Filter by shop"
              paramName="shop"
              options={loaderData.shopOptions}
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
                to="/admin/reviews"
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
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {loaderData.reviewRows.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {loaderData.reviewToRemove && (
        <RemoveReviewDialog review={loaderData.reviewToRemove} />
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load reviews
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link
        to="/admin/dashboard"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to dashboard
      </Link>
    </div>
  )
}
