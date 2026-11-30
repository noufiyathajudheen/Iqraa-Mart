import { useMutation } from "@tanstack/react-query"
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { confirmPasswordReset, readResponseMessage } from "~/lib/api/auth"
import { getErrorMessage, getFieldErrors } from "~/lib/api/client"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

export function meta() {
  return [{ title: "Choose a new password | Iqraa Mart" }]
}

const minPasswordLength = 8

type PasswordInputProps = {
  name: "password" | "password_confirm"
  label: string
  error: string | undefined
}

function PasswordInput({ name, label, error }: PasswordInputProps) {
  const inputId = `reset-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type="password"
        autoComplete="new-password"
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-12 bg-card px-4 text-base md:text-sm"
      />
      {error && (
        <FieldError id={errorId} className="text-sm">
          {error}
        </FieldError>
      )}
    </Field>
  )
}

function ResetDone({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="mt-6 rounded-xl bg-muted p-6 md:mt-10 md:p-10"
    >
      <CircleCheckIcon aria-hidden="true" className="size-8 text-primary" />
      <p className="mt-3 text-base font-medium">Password updated</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {message ||
          "Your password has been reset. You can now sign in with it."}
      </p>
      <Link
        to="/login"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Sign in
      </Link>
    </div>
  )
}

function InvalidLink() {
  return (
    <div className="mt-6 rounded-xl bg-muted p-6 md:mt-10 md:p-10">
      <p className="text-base font-medium">This reset link is incomplete</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Open the link from your email again, or ask for a new one.
      </p>
      <Link
        to="/forgot-password"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Get a new link
      </Link>
    </div>
  )
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const uid = searchParams.get("uid") ?? ""
  const token = searchParams.get("token") ?? ""
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const confirmMutation = useMutation({ mutationFn: confirmPasswordReset })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const password = String(formData.get("password") ?? "")
    const passwordConfirm = String(formData.get("password_confirm") ?? "")

    const errors: Record<string, string> = {}
    if (password.length < minPasswordLength) {
      errors.password = `Use at least ${minPasswordLength} characters.`
    }
    if (passwordConfirm !== password) {
      errors.password_confirm = "The passwords don't match."
    }
    setFormErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }
    confirmMutation.mutate({
      uid,
      token,
      password,
      password_confirm: passwordConfirm,
    })
  }

  const fieldErrors = {
    ...getFieldErrors(confirmMutation.error),
    ...formErrors,
  }
  let alertMessage = ""
  if (
    confirmMutation.isError &&
    !fieldErrors.password &&
    !fieldErrors.password_confirm
  ) {
    alertMessage = getErrorMessage(confirmMutation.error)
  }

  let content = (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-6 rounded-xl bg-muted p-6 md:mt-10 md:p-10"
    >
      {alertMessage && (
        <p
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {alertMessage}
        </p>
      )}
      <FieldGroup className="gap-5">
        <PasswordInput
          name="password"
          label="New password"
          error={fieldErrors.password}
        />
        <PasswordInput
          name="password_confirm"
          label="Confirm new password"
          error={fieldErrors.password_confirm}
        />
        <Button
          type="submit"
          disabled={confirmMutation.isPending}
          className={cn(buttonSizeStyle, "h-12 w-full")}
        >
          {confirmMutation.isPending ? "Saving..." : "Save new password"}
        </Button>
      </FieldGroup>
    </form>
  )

  if (uid === "" || token === "") {
    content = <InvalidLink />
  } else if (confirmMutation.isSuccess) {
    content = <ResetDone message={readResponseMessage(confirmMutation.data)} />
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-10 md:py-20">
      <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Choose a new password
      </h1>
      <p className="mt-3 text-base text-muted-foreground md:text-lg">
        Pick something you haven't used here before.
      </p>
      {content}
    </div>
  )
}
