import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CheckIcon, CircleAlertIcon, StarIcon } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { ErrorState, LoadingState } from "~/components/shared/page-states"
import { Button, buttonVariants } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { createProductReview, productReviewsQuery } from "~/lib/api/catalog"
import { getErrorMessage, getFieldErrors } from "~/lib/api/client"
import type { ApiReview } from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate, toDisplayName } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

const starValueList = [1, 2, 3, 4, 5]
const ratingWords = ["", "Poor", "Fair", "Good", "Very good", "Excellent"]
const maxCommentLength = 1000

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {starValueList.map((value) => (
        <StarIcon
          key={value}
          className={cn(
            "size-4",
            value <= Math.round(rating)
              ? "fill-accent text-accent"
              : "text-input"
          )}
        />
      ))}
    </span>
  )
}

function ReviewItem({ review }: { review: ApiReview }) {
  return (
    <li className="flex gap-4 py-6 first:pt-0">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
      >
        {review.customer_name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p className="text-sm font-semibold">{review.customer_name}</p>
          <time
            dateTime={review.created_at}
            className="text-xs text-muted-foreground"
          >
            {formatDate(review.created_at)}
          </time>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars rating={review.rating} />
          <span className="sr-only">Rated {review.rating} out of 5</span>
          {review.is_verified_purchase && (
            <span className="flex items-center gap-1 text-xs font-medium text-primary">
              <CheckIcon aria-hidden="true" className="size-3.5" />
              Verified purchase
            </span>
          )}
        </div>
        <p className="mt-3 text-base font-medium wrap-break-word">
          {toDisplayName(review.title)}
        </p>
        <p className="mt-1 max-w-prose text-base leading-relaxed wrap-break-word whitespace-pre-line text-muted-foreground">
          {toDisplayName(review.comment)}
        </p>
      </div>
    </li>
  )
}

type RatingPickerProps = {
  rating: number
  onChange: (rating: number) => void
}

function RatingPicker({ rating, onChange }: RatingPickerProps) {
  const [hoveredRating, setHoveredRating] = useState(0)
  const shownRating = hoveredRating || rating

  function previewRating(event: React.PointerEvent, value: number) {
    if (event.pointerType === "mouse") {
      setHoveredRating(value)
    }
  }

  return (
    <fieldset>
      <legend className="text-sm font-medium">Your rating</legend>
      <div className="mt-1 flex flex-wrap items-center gap-x-3">
        <div className="-ml-2 flex" onPointerLeave={() => setHoveredRating(0)}>
          {starValueList.map((value) => (
            <label
              key={value}
              onPointerEnter={(event) => previewRating(event, value)}
              className="flex size-11 cursor-pointer items-center justify-center rounded-md has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => onChange(value)}
                className="sr-only"
              />
              <span className="sr-only">
                {value} {value === 1 ? "star" : "stars"}, {ratingWords[value]}
              </span>
              <StarIcon
                aria-hidden="true"
                className={cn(
                  "size-7 transition-colors",
                  value <= shownRating
                    ? "fill-accent text-accent"
                    : "text-input"
                )}
              />
            </label>
          ))}
        </div>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          {shownRating === 0 ? "Choose a rating" : ratingWords[shownRating]}
        </span>
      </div>
    </fieldset>
  )
}

type ReviewFormProps = {
  productSlug: string
  onClose: () => void
}

function ReviewForm({ productSlug, onClose }: ReviewFormProps) {
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState("")
  const [comment, setComment] = useState("")

  const reviewMutation = useMutation({
    mutationFn: () =>
      createProductReview(productSlug, {
        rating,
        title: title.trim(),
        comment: comment.trim(),
      }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ["product", productSlug] })
    },
  })

  if (reviewMutation.isSuccess) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary px-5 py-4 text-sm text-secondary-foreground"
      >
        <p className="flex items-center gap-3 font-medium">
          <CheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {reviewMutation.data.message || "Thanks, your review was sent."}
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className={buttonSizeStyle}
        >
          Close
        </Button>
      </div>
    )
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    reviewMutation.mutate()
  }

  const fieldErrors = getFieldErrors(reviewMutation.error)
  const hasFieldError = Boolean(fieldErrors.title || fieldErrors.comment)
  const isIncomplete =
    rating === 0 || title.trim() === "" || comment.trim() === ""

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-xl bg-muted p-5 md:p-8"
    >
      <h3 className="text-lg font-semibold">Write a review</h3>

      {reviewMutation.isError && !hasFieldError && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          {getErrorMessage(reviewMutation.error)}
        </p>
      )}

      <RatingPicker rating={rating} onChange={setRating} />

      <div>
        <label htmlFor="review-title" className="text-sm font-medium">
          Title
        </label>
        <Input
          id="review-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={120}
          placeholder="Sum it up in a few words"
          aria-invalid={fieldErrors.title ? true : undefined}
          aria-describedby={
            fieldErrors.title ? "review-title-error" : undefined
          }
          className="mt-1.5 h-11 bg-card px-3 text-base md:text-sm"
        />
        {fieldErrors.title && (
          <p
            id="review-title-error"
            role="alert"
            className="mt-1 text-sm text-destructive"
          >
            {fieldErrors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="review-comment" className="text-sm font-medium">
          Your review
        </label>
        <Textarea
          id="review-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          required
          maxLength={maxCommentLength}
          placeholder="What did you like or dislike?"
          aria-invalid={fieldErrors.comment ? true : undefined}
          aria-describedby={
            fieldErrors.comment ? "review-comment-error" : undefined
          }
          className="mt-1.5 min-h-32 bg-card px-3 text-base md:text-sm"
        />
        <div className="mt-1 flex justify-between gap-4 text-sm">
          <p
            id="review-comment-error"
            role="alert"
            className="text-destructive"
          >
            {fieldErrors.comment}
          </p>
          <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {comment.length}/{maxCommentLength}
          </p>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className={buttonSizeStyle}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={reviewMutation.isPending || isIncomplete}
          className={buttonSizeStyle}
        >
          {reviewMutation.isPending ? "Sending..." : "Submit review"}
        </Button>
      </div>
    </form>
  )
}

function RatingBreakdown({ reviewList }: { reviewList: ApiReview[] }) {
  return (
    <ul className="mt-5 flex flex-col gap-2">
      {[5, 4, 3, 2, 1].map((value) => {
        const count = reviewList.filter(
          (review) => review.rating === value
        ).length
        const percent = Math.round((count / reviewList.length) * 100)

        return (
          <li
            key={value}
            className="flex items-center gap-3 text-sm tabular-nums"
          >
            <span className="flex w-8 shrink-0 items-center gap-1">
              {value}
              <StarIcon
                aria-hidden="true"
                className="size-3.5 fill-accent text-accent"
              />
              <span className="sr-only">stars</span>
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
            <span className="w-6 shrink-0 text-right text-muted-foreground">
              {count}
              <span className="sr-only">
                {count === 1 ? " review" : " reviews"}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

type ReviewPromptProps = {
  productSlug: string
  hasReviews: boolean
  isWriting: boolean
  onWrite: () => void
}

function ReviewPrompt({
  productSlug,
  hasReviews,
  isWriting,
  onWrite,
}: ReviewPromptProps) {
  const user = useAppSelector((state) => state.auth.user)

  return (
    <div className={cn(hasReviews && "mt-6 border-t pt-6")}>
      <h3 className="text-base font-semibold">Bought this product?</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Only shoppers who bought it can leave a review.
      </p>
      {!user && (
        <Link
          to={`/login?redirectTo=/product/${productSlug}`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle,
            "mt-4 w-full"
          )}
        >
          Sign in to review
        </Link>
      )}
      {user && !isWriting && (
        <Button
          type="button"
          variant="outline"
          onClick={onWrite}
          className={cn(buttonSizeStyle, "mt-4 w-full")}
        >
          Write a review
        </Button>
      )}
    </div>
  )
}

function ReviewList({ productSlug }: { productSlug: string }) {
  const [page, setPage] = useState(1)
  const reviewResult = useQuery(productReviewsQuery(productSlug, page))

  if (reviewResult.isPending) {
    return <LoadingState label="Loading reviews" />
  }

  if (reviewResult.isError) {
    return (
      <ErrorState
        title="We couldn't load the reviews"
        error={reviewResult.error}
        onRetry={() => reviewResult.refetch()}
      />
    )
  }

  const reviewPage = reviewResult.data
  const hasMorePages = reviewPage.previous !== null || reviewPage.next !== null

  if (reviewPage.results.length === 0) {
    return (
      <div className="rounded-xl bg-muted px-6 py-16 text-center">
        <div className="flex justify-center">
          <Stars rating={0} />
        </div>
        <h3 className="mt-4 text-lg font-semibold">No reviews yet</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Be the first to tell other shoppers what it's like.
        </p>
      </div>
    )
  }

  return (
    <div>
      <ul className="divide-y">
        {reviewPage.results.map((review) => (
          <ReviewItem key={review.id} review={review} />
        ))}
      </ul>
      {hasMorePages && (
        <div className="flex items-center gap-3 border-t pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={reviewPage.previous === null}
            onClick={() => setPage(page - 1)}
            className={buttonSizeStyle}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            Page {page}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={reviewPage.next === null}
            onClick={() => setPage(page + 1)}
            className={buttonSizeStyle}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}

type ProductReviewsProps = {
  productSlug: string
  averageRating: number
}

export function ProductReviews({
  productSlug,
  averageRating,
}: ProductReviewsProps) {
  const [isWriting, setIsWriting] = useState(false)
  const reviewResult = useQuery(productReviewsQuery(productSlug))
  const firstPage = reviewResult.data
  const reviewCount = firstPage ? firstPage.count : 0

  return (
    <section
      aria-labelledby="reviews-heading"
      className="mt-16 border-t pt-12 md:mt-28 md:pt-20"
    >
      <h2
        id="reviews-heading"
        className="scroll-mt-28 text-3xl font-semibold tracking-tight md:text-4xl"
      >
        Customer reviews
      </h2>
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[18rem_1fr] lg:gap-20">
        <div className="lg:sticky lg:top-24">
          {firstPage && reviewCount > 0 && (
            <>
              <div className="flex items-center gap-4">
                <p className="text-5xl font-semibold tracking-tight tabular-nums">
                  {averageRating.toFixed(1)}
                  <span className="sr-only"> out of 5</span>
                </p>
                <div>
                  <Stars rating={averageRating} />
                  <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                    {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
              {firstPage.next === null && (
                <RatingBreakdown reviewList={firstPage.results} />
              )}
            </>
          )}
          <ReviewPrompt
            productSlug={productSlug}
            hasReviews={reviewCount > 0}
            isWriting={isWriting}
            onWrite={() => setIsWriting(true)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          {isWriting && (
            <ReviewForm
              productSlug={productSlug}
              onClose={() => setIsWriting(false)}
            />
          )}
          {(!isWriting || reviewCount > 0) && (
            <ReviewList productSlug={productSlug} />
          )}
        </div>
      </div>
    </section>
  )
}
