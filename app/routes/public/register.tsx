import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  ArrowRightIcon,
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  PackageIcon,
  ReceiptTextIcon,
  ShoppingBagIcon,
} from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import { Checkbox } from "~/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { toast } from "~/components/ui/toast"
import { register, type RegisterInput } from "~/lib/api/auth"
import { getErrorMessage, getFieldErrors } from "~/lib/api/client"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { signedIn, toAuthUser } from "~/store/auth-slice"
import { useAppDispatch } from "~/store/store"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const minPasswordLength = 8

type FieldErrors = Record<string, string>

const benefitList = [
  {
    icon: ShoppingBagIcon,
    title: "Check out faster",
    description: "Your saved addresses fill in for you.",
  },
  {
    icon: PackageIcon,
    title: "Track every order",
    description: "Orders from every shop sit together in one list.",
  },
  {
    icon: ReceiptTextIcon,
    title: "Download invoices",
    description: "Get a tax invoice for every order you place.",
  },
]

export function meta() {
  return [
    { title: "Create account | Iqraa Mart" },
    {
      name: "description",
      content:
        "Create an Iqraa Mart account to check out faster and track orders.",
    },
  ]
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function getRegisterErrors(input: RegisterInput, agreedToTerms: boolean) {
  const fieldErrors: FieldErrors = {}
  if (input.full_name === "") {
    fieldErrors.full_name = "Enter your full name."
  }
  if (!emailPattern.test(input.email)) {
    fieldErrors.email = "Enter a valid email address."
  }
  if (input.phone_number.replace(/\D/g, "").length < 10) {
    fieldErrors.phone_number = "Enter a phone number with at least 10 digits."
  }
  if (input.password.length < minPasswordLength) {
    fieldErrors.password = `Use at least ${minPasswordLength} characters.`
  }
  if (input.password_confirm !== input.password) {
    fieldErrors.password_confirm = "The passwords don't match."
  }
  if (!agreedToTerms) {
    fieldErrors.agreeToTerms = "Please agree to the terms to continue."
  }
  return fieldErrors
}

function getSafeRedirect(searchParams: URLSearchParams) {
  const redirectTo = searchParams.get("redirectTo") ?? "/"
  if (!redirectTo.startsWith("/") || redirectTo.startsWith("//")) {
    return "/"
  }
  return redirectTo
}

type TextFieldProps = {
  name: string
  label: string
  error?: string
  type?: string
  inputMode?: "text" | "email" | "tel"
  autoComplete: string
}

function TextField({
  name,
  label,
  error,
  type = "text",
  inputMode = "text",
  autoComplete,
}: TextFieldProps) {
  const inputId = `register-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-12 bg-card px-4 text-base md:text-sm"
      />
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

type PasswordFieldProps = {
  name: string
  label: string
  hint?: string
  error?: string
}

function PasswordField({ name, label, hint, error }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false)
  const inputId = `register-${name}`
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  let describedBy: string | undefined
  if (error) {
    describedBy = errorId
  } else if (hint) {
    describedBy = hintId
  }

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <div className="relative">
        <Input
          id={inputId}
          name={name}
          type={isVisible ? "text" : "password"}
          autoComplete="new-password"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-12 bg-card pr-12 pl-4 text-base md:text-sm"
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          aria-label={isVisible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {isVisible ? (
            <EyeOffIcon aria-hidden="true" className="size-4" />
          ) : (
            <EyeIcon aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
      {!error && hint && (
        <FieldDescription id={hintId} className="text-sm">
          {hint}
        </FieldDescription>
      )}
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

function TermsCheckbox({ error }: { error?: string }) {
  return (
    <Field
      orientation="horizontal"
      data-invalid={error ? true : undefined}
      className="items-start"
    >
      <Checkbox
        id="register-agreeToTerms"
        name="agreeToTerms"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "register-agreeToTerms-error" : undefined}
        className="mt-0.5"
      />
      <div className="flex flex-col gap-1">
        <FieldLabel
          htmlFor="register-agreeToTerms"
          className="text-sm font-normal"
        >
          I agree to the terms of use and privacy policy.
        </FieldLabel>
        <FieldError id="register-agreeToTerms-error" className="text-sm">
          {error}
        </FieldError>
      </div>
    </Field>
  )
}

function RegisterForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [formErrors, setFormErrors] = useState<FieldErrors>({})

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess(response) {
      dispatch(signedIn(toAuthUser(response.user)))
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      queryClient.invalidateQueries({ queryKey: ["wishlist"] })
      toast.add({ title: "Welcome to Iqraa Mart", type: "success" })
      navigate(getSafeRedirect(searchParams))
    },
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: RegisterInput = {
      full_name: readText(formData, "full_name"),
      email: readText(formData, "email").toLowerCase(),
      phone_number: readText(formData, "phone_number"),
      password: String(formData.get("password") ?? ""),
      password_confirm: String(formData.get("password_confirm") ?? ""),
    }
    const agreedToTerms = formData.get("agreeToTerms") !== null

    const fieldErrors = getRegisterErrors(input, agreedToTerms)
    setFormErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) {
      return
    }
    registerMutation.mutate(input)
  }

  const fieldErrors = {
    ...getFieldErrors(registerMutation.error),
    ...formErrors,
  }
  const hasErrors =
    Object.keys(fieldErrors).length > 0 || registerMutation.isError

  let alertMessage = "Please fix the highlighted fields and try again."
  if (registerMutation.isError && Object.keys(fieldErrors).length === 0) {
    alertMessage = getErrorMessage(registerMutation.error)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl bg-muted p-6 md:p-10"
    >
      {hasErrors && (
        <p
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {alertMessage}
        </p>
      )}

      <FieldGroup className="gap-5">
        <TextField
          name="full_name"
          label="Full name"
          error={fieldErrors.full_name}
          autoComplete="name"
        />
        <TextField
          name="email"
          label="Email"
          type="email"
          inputMode="email"
          error={fieldErrors.email}
          autoComplete="email"
        />
        <TextField
          name="phone_number"
          label="Phone number"
          type="tel"
          inputMode="tel"
          error={fieldErrors.phone_number}
          autoComplete="tel"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordField
            name="password"
            label="Password"
            hint={`At least ${minPasswordLength} characters.`}
            error={fieldErrors.password}
          />
          <PasswordField
            name="password_confirm"
            label="Confirm password"
            error={fieldErrors.password_confirm}
          />
        </div>
        <TermsCheckbox error={fieldErrors.agreeToTerms} />
        <Button
          type="submit"
          disabled={registerMutation.isPending}
          className={cn(buttonSizeStyle, "h-12 w-full")}
        >
          {registerMutation.isPending
            ? "Creating account..."
            : "Create account"}
        </Button>
      </FieldGroup>

      <p className="mt-6 border-t pt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          to="/login"
          className="rounded-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  )
}

function AccountBenefits() {
  return (
    <aside
      aria-labelledby="benefits-heading"
      className="flex flex-col rounded-xl bg-secondary p-6 text-secondary-foreground md:p-8"
    >
      <h2
        id="benefits-heading"
        className="text-lg font-semibold text-foreground"
      >
        With an account
      </h2>
      <ul className="mt-5 flex flex-col gap-5">
        {benefitList.map((benefit) => (
          <li key={benefit.title} className="flex gap-3">
            <benefit.icon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0"
            />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {benefit.title}
              </p>
              <p className="mt-0.5 text-sm">{benefit.description}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-8 border-t border-secondary-foreground/15 pt-5 lg:mt-auto">
        <p className="text-sm">Selling instead of shopping?</p>
        <Link
          to="/sell"
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-xs text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Open a shop on Iqraa Mart
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </aside>
  )
}

export default function Register() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:py-20">
      <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Create your account
      </h1>
      <p className="mt-3 text-base text-muted-foreground md:text-lg">
        It's free and takes under a minute.
      </p>

      <div className="mt-6 grid gap-4 md:mt-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        <RegisterForm />
        <AccountBenefits />
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't open this page
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link to="/" className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}>
        Back to home
      </Link>
    </div>
  )
}
