import {
  ArrowRightIcon,
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  HeartIcon,
  PackageIcon,
  ShoppingBagIcon,
} from "lucide-react"
import { useState } from "react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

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
import { customerList } from "~/lib/mock-data/customers"
import { platformUserList } from "~/lib/mock-data/users"
import { commitShopperSession, getShopperSession } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/register"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const minPasswordLength = 8

type RegisterValues = {
  name: string
  email: string
  phone: string
}

type FieldErrors = Record<string, string>

const emptyValues: RegisterValues = {
  name: "",
  email: "",
  phone: "",
}

const benefitList = [
  {
    icon: ShoppingBagIcon,
    title: "Check out faster",
    description: "Your details and saved addresses fill in for you.",
  },
  {
    icon: PackageIcon,
    title: "Track every order",
    description: "Orders from every shop sit together in one list.",
  },
  {
    icon: HeartIcon,
    title: "Keep a wishlist",
    description: "Save products now and come back to them later.",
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

function getPhoneError(phone: string) {
  const phoneDigits = phone.replace(/\D/g, "")
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return "Enter a phone number with 7 to 15 digits."
  }
  if (/[^\d\s()+-]/.test(phone)) {
    return "Use only digits, spaces, brackets, + and -."
  }
  return null
}

function isEmailTaken(email: string) {
  const isCustomerEmail = customerList.some(
    (customer) => customer.email === email
  )
  const isUserEmail = platformUserList.some((user) => user.email === email)
  return isCustomerEmail || isUserEmail
}

function getRegisterErrors(
  values: RegisterValues,
  password: string,
  hasAgreed: boolean
) {
  const fieldErrors: FieldErrors = {}

  if (values.name.length < 2 || values.name.length > 60) {
    fieldErrors.name = "Enter your full name, from 2 to 60 characters."
  }

  if (!emailPattern.test(values.email)) {
    fieldErrors.email = "Enter a valid email, like name@example.com."
  } else if (isEmailTaken(values.email)) {
    fieldErrors.email = "This email already has an account. Try signing in."
  }

  const phoneError = getPhoneError(values.phone)
  if (phoneError) {
    fieldErrors.phone = phoneError
  }

  if (password.length < minPasswordLength) {
    fieldErrors.password = `Use at least ${minPasswordLength} characters.`
  }

  if (!hasAgreed) {
    fieldErrors.agreeToTerms = "Please agree to the terms to continue."
  }

  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData()
  const values: RegisterValues = {
    name: readText(formData, "name"),
    email: readText(formData, "email").toLowerCase(),
    phone: readText(formData, "phone"),
  }
  const password = String(formData.get("password") ?? "")
  const hasAgreed = formData.get("agreeToTerms") === "on"

  const fieldErrors = getRegisterErrors(values, password, hasAgreed)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  platformUserList.push({
    id: crypto.randomUUID(),
    name: values.name,
    email: values.email,
    phone: values.phone,
    role: "customer",
    status: "active",
    vendorId: null,
    joinedOn: new Date().toISOString().slice(0, 10),
  })

  const session = await getShopperSession(request)
  session.set("demoRole", "customer")
  session.set("profileDetails", values)
  session.set("savedAddresses", [])

  return redirect("/account?saved=registered", {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

type TextFieldProps = {
  name: string
  label: string
  defaultValue: string
  error?: string
  type?: string
  inputMode?: "text" | "email" | "tel"
  autoComplete: string
}

function TextField({
  name,
  label,
  defaultValue,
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
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-11 px-3 text-base md:text-sm"
      />
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

function PasswordField({ error }: { error?: string }) {
  const [isVisible, setIsVisible] = useState(false)
  const errorId = "register-password-error"
  const hintId = "register-password-hint"

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor="register-password" className="text-sm">
        Password
      </FieldLabel>
      <div className="relative">
        <Input
          id="register-password"
          name="password"
          type={isVisible ? "text" : "password"}
          autoComplete="new-password"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hintId}
          className="h-11 pr-12 pl-3 text-base md:text-sm"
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
      {!error && (
        <FieldDescription id={hintId} className="text-sm">
          At least {minPasswordLength} characters.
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

function RegisterForm({
  values,
  fieldErrors,
}: {
  values: RegisterValues
  fieldErrors: FieldErrors
}) {
  const navigation = useNavigation()
  const isCreating = navigation.state === "submitting"
  const hasErrors = Object.keys(fieldErrors).length > 0

  return (
    <Form
      method="post"
      noValidate
      className="rounded-lg border bg-card p-5 text-card-foreground md:p-8"
    >
      {hasErrors && (
        <p
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and try again.
        </p>
      )}

      <FieldGroup className="gap-5">
        <TextField
          name="name"
          label="Full name"
          defaultValue={values.name}
          error={fieldErrors.name}
          autoComplete="name"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="email"
            label="Email"
            type="email"
            inputMode="email"
            defaultValue={values.email}
            error={fieldErrors.email}
            autoComplete="email"
          />
          <TextField
            name="phone"
            label="Phone"
            type="tel"
            inputMode="tel"
            defaultValue={values.phone}
            error={fieldErrors.phone}
            autoComplete="tel"
          />
        </div>
        <PasswordField error={fieldErrors.password} />
        <TermsCheckbox error={fieldErrors.agreeToTerms} />
        <Button
          type="submit"
          disabled={isCreating}
          className={cn(buttonSizeStyle, "w-full")}
        >
          {isCreating ? "Creating account..." : "Create account"}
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
    </Form>
  )
}

function AccountBenefits() {
  return (
    <aside
      aria-labelledby="benefits-heading"
      className="flex flex-col rounded-lg bg-secondary p-5 text-secondary-foreground md:p-8"
    >
      <h2
        id="benefits-heading"
        className="text-xs font-semibold tracking-wide uppercase"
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

export default function Register({ actionData }: Route.ComponentProps) {
  let values = emptyValues
  let fieldErrors: FieldErrors = {}
  if (actionData) {
    values = actionData.values
    fieldErrors = actionData.fieldErrors
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 md:py-14">
      <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
        Create your account
      </h1>
      <p className="mt-1.5 text-base text-muted-foreground">
        It's free and takes under a minute.
      </p>

      <div className="mt-6 grid gap-4 md:mt-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        <RegisterForm values={values} fieldErrors={fieldErrors} />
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
