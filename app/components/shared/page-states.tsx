import { CircleAlertIcon, LockIcon } from "lucide-react"
import { Link, useLocation } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import { Skeleton } from "~/components/ui/skeleton"
import { getErrorMessage } from "~/lib/api/client"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

type SignInPromptProps = {
  title: string
  description: string
}

export function SignInPrompt({ title, description }: SignInPromptProps) {
  const location = useLocation()
  const redirectTo = encodeURIComponent(location.pathname + location.search)

  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center">
      <LockIcon aria-hidden="true" className="size-10 text-muted-foreground" />
      <h2 className="mt-4 text-xl font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to={`/login?redirectTo=${redirectTo}`}
          className={cn(buttonVariants(), buttonSizeStyle)}
        >
          Sign in
        </Link>
        <Link
          to={`/register?redirectTo=${redirectTo}`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle
          )}
        >
          Create account
        </Link>
      </div>
    </div>
  )
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-12 w-2/3" />
    </div>
  )
}

type PageLoadErrorProps = {
  title: string
}

export function PageLoadError({ title }: PageLoadErrorProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <div
        role="alert"
        className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center"
      >
        <CircleAlertIcon
          aria-hidden="true"
          className="size-10 text-destructive"
        />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          The store is having trouble right now. Please try again in a moment.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className={buttonSizeStyle}
          >
            Try again
          </Button>
          <Link
            to="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              buttonSizeStyle
            )}
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}

type ErrorStateProps = {
  title: string
  error: unknown
  onRetry: () => void
}

export function ErrorState({ title, error, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center"
    >
      <CircleAlertIcon
        aria-hidden="true"
        className="size-10 text-destructive"
      />
      <h2 className="mt-4 text-xl font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        {getErrorMessage(error)}
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className={cn(buttonSizeStyle, "mt-6")}
      >
        Try again
      </Button>
    </div>
  )
}
