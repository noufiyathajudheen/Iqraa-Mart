import { useMutation } from "@tanstack/react-query"
import { CircleAlertIcon, MailCheckIcon } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { Button } from "~/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { readResponseMessage, requestPasswordReset } from "~/lib/api/auth"
import { getErrorMessage } from "~/lib/api/client"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

export function meta() {
  return [{ title: "Reset your password | Iqraa Mart" }]
}

const linkStyle =
  "rounded-xs font-medium text-primary underline-offset-4 hover:underline"

export default function ForgotPassword() {
  const [formError, setFormError] = useState("")
  const resetMutation = useMutation({ mutationFn: requestPasswordReset })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase()
    if (!email.includes("@")) {
      setFormError("Enter the email address you signed up with.")
      return
    }
    setFormError("")
    resetMutation.mutate(email)
  }

  let error = formError
  if (error === "" && resetMutation.isError) {
    error = getErrorMessage(resetMutation.error)
  }
  const hasError = error !== ""

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-10 md:py-20">
      <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Reset your password
      </h1>
      <p className="mt-3 text-base text-muted-foreground md:text-lg">
        Enter your email and we'll send you a link to choose a new password.
      </p>

      {resetMutation.isSuccess ? (
        <div
          role="status"
          className="mt-6 rounded-xl bg-muted p-6 md:mt-10 md:p-10"
        >
          <MailCheckIcon aria-hidden="true" className="size-8 text-primary" />
          <p className="mt-3 text-base font-medium">Check your inbox</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {readResponseMessage(resetMutation.data) ||
              "If an account with that email exists, a password reset link has been sent."}
          </p>
          <p className="mt-6 border-t pt-6 text-sm text-muted-foreground">
            Remembered it?{" "}
            <Link to="/login" className={linkStyle}>
              Back to sign in
            </Link>
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 rounded-xl bg-muted p-6 md:mt-10 md:p-10"
        >
          {hasError && (
            <p
              id="forgot-error"
              role="alert"
              className="mb-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
              {error}
            </p>
          )}

          <FieldGroup className="gap-5">
            <Field data-invalid={hasError ? true : undefined}>
              <FieldLabel htmlFor="forgot-email" className="text-sm">
                Email
              </FieldLabel>
              <Input
                id="forgot-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                aria-invalid={hasError ? true : undefined}
                aria-describedby={hasError ? "forgot-error" : undefined}
                className="h-12 bg-card px-4 text-base md:text-sm"
              />
            </Field>
            <Button
              type="submit"
              disabled={resetMutation.isPending}
              className={cn(buttonSizeStyle, "h-12 w-full")}
            >
              {resetMutation.isPending ? "Sending link..." : "Send reset link"}
            </Button>
          </FieldGroup>

          <p className="mt-6 border-t pt-6 text-center text-sm text-muted-foreground">
            Remembered it?{" "}
            <Link to="/login" className={linkStyle}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  )
}
