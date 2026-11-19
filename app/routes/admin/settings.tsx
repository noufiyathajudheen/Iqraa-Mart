import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from "lucide-react"
import type { ReactNode } from "react"
import { data, Form, Link, useNavigation } from "react-router"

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
import { platformSettings } from "~/lib/mock-data/platform-settings"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { PlatformSettings } from "~/lib/types"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/settings"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const cardStyle = "rounded-xl border bg-card p-5 text-card-foreground md:p-6"

type SettingsValues = {
  marketplaceName: string
  supportEmail: string
  supportPhone: string
  freeShippingMinimum: string
  standardShippingFee: string
  returnWindowDays: string
  reviewNewProducts: boolean
  reviewNewShops: boolean
  acceptShopApplications: boolean
}

type FieldErrors = Record<string, string>

function toSettingsValues(settings: PlatformSettings) {
  const values: SettingsValues = {
    marketplaceName: settings.marketplaceName,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    freeShippingMinimum: String(settings.freeShippingMinimum),
    standardShippingFee: String(settings.standardShippingFee),
    returnWindowDays: String(settings.returnWindowDays),
    reviewNewProducts: settings.reviewNewProducts,
    reviewNewShops: settings.reviewNewShops,
    acceptShopApplications: settings.acceptShopApplications,
  }
  return values
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  return { values: toSettingsValues(platformSettings) }
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function getWholeNumberError(value: string, max: number, label: string) {
  if (!/^\d+$/.test(value)) {
    return `Enter ${label} as a whole number.`
  }
  if (Number(value) > max) {
    return `Keep ${label} at ${max.toLocaleString("en-IN")} or less.`
  }
  return null
}

function getSettingsErrors(values: SettingsValues) {
  const fieldErrors: FieldErrors = {}

  if (values.marketplaceName.length < 2 || values.marketplaceName.length > 40) {
    fieldErrors.marketplaceName = "Enter a name from 2 to 40 characters."
  }
  if (!emailPattern.test(values.supportEmail)) {
    fieldErrors.supportEmail = "Enter a valid email, like help@example.com."
  }
  const phoneDigits = values.supportPhone.replace(/\D/g, "")
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    fieldErrors.supportPhone = "Enter a phone number with 7 to 15 digits."
  } else if (/[^\d\s()+-]/.test(values.supportPhone)) {
    fieldErrors.supportPhone = "Use only digits, spaces, brackets, + and -."
  }

  const minimumError = getWholeNumberError(
    values.freeShippingMinimum,
    100000,
    "the amount"
  )
  if (minimumError) {
    fieldErrors.freeShippingMinimum = minimumError
  }
  const feeError = getWholeNumberError(
    values.standardShippingFee,
    1000,
    "the fee"
  )
  if (feeError) {
    fieldErrors.standardShippingFee = feeError
  }
  const daysError = getWholeNumberError(values.returnWindowDays, 60, "the days")
  if (daysError) {
    fieldErrors.returnWindowDays = daysError
  }

  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()

  const values: SettingsValues = {
    marketplaceName: readText(formData, "marketplaceName"),
    supportEmail: readText(formData, "supportEmail").toLowerCase(),
    supportPhone: readText(formData, "supportPhone"),
    freeShippingMinimum: readText(formData, "freeShippingMinimum"),
    standardShippingFee: readText(formData, "standardShippingFee"),
    returnWindowDays: readText(formData, "returnWindowDays"),
    reviewNewProducts: formData.get("reviewNewProducts") === "on",
    reviewNewShops: formData.get("reviewNewShops") === "on",
    acceptShopApplications: formData.get("acceptShopApplications") === "on",
  }

  const fieldErrors = getSettingsErrors(values)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ isSaved: false, values, fieldErrors }, { status: 400 })
  }

  platformSettings.marketplaceName = values.marketplaceName
  platformSettings.supportEmail = values.supportEmail
  platformSettings.supportPhone = values.supportPhone
  platformSettings.freeShippingMinimum = Number(values.freeShippingMinimum)
  platformSettings.standardShippingFee = Number(values.standardShippingFee)
  platformSettings.returnWindowDays = Number(values.returnWindowDays)
  platformSettings.reviewNewProducts = values.reviewNewProducts
  platformSettings.reviewNewShops = values.reviewNewShops
  platformSettings.acceptShopApplications = values.acceptShopApplications

  const noErrors: FieldErrors = {}
  return {
    isSaved: true,
    values: toSettingsValues(platformSettings),
    fieldErrors: noErrors,
  }
}

export function meta() {
  return [{ title: "Platform settings | Iqraa Mart" }]
}

type TextSettingProps = {
  name: string
  label: string
  defaultValue: string
  error?: string
  hint?: string
  type?: string
  inputMode?: "numeric" | "email" | "tel" | "text"
  autoComplete?: string
}

function TextSetting({
  name,
  label,
  defaultValue,
  error,
  hint,
  type = "text",
  inputMode = "text",
  autoComplete = "off",
}: TextSettingProps) {
  const inputId = `setting-${name}`
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  let describedBy: string | undefined = undefined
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
      <Input
        id={inputId}
        name={name}
        type={type}
        inputMode={inputMode}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="h-11 px-3 text-base md:text-sm"
      />
      {hint && !error && (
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

function CheckboxSetting({
  name,
  label,
  description,
  defaultChecked,
}: {
  name: string
  label: string
  description: string
  defaultChecked: boolean
}) {
  const inputId = `setting-${name}`

  return (
    <Field orientation="horizontal" className="items-start">
      <Checkbox
        id={inputId}
        name={name}
        defaultChecked={defaultChecked}
        aria-describedby={`${inputId}-hint`}
        className="mt-0.5"
      />
      <div className="flex flex-col gap-0.5">
        <FieldLabel htmlFor={inputId} className="text-sm">
          {label}
        </FieldLabel>
        <FieldDescription id={`${inputId}-hint`} className="text-sm">
          {description}
        </FieldDescription>
      </div>
    </Field>
  )
}

function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className={cardStyle}>
      <h2 id={`${id}-heading`} className="text-base font-semibold">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <FieldGroup className="mt-5 gap-5">{children}</FieldGroup>
    </section>
  )
}

export default function AdminSettings({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const values = actionData ? actionData.values : loaderData.values
  const fieldErrors: FieldErrors = actionData ? actionData.fieldErrors : {}
  const hasErrors = Object.keys(fieldErrors).length > 0
  const formKey = actionData && actionData.isSaved ? "saved" : "editing"

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Platform settings
      </h1>
      <p className="mt-1 text-muted-foreground">
        Store details, shipping and selling rules for the whole marketplace.
      </p>

      <p className="mt-6 flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
        <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Demo settings. Changes are saved to sample data until the server
        restarts, and the storefront keeps using its built-in values for now.
      </p>

      {actionData && actionData.isSaved && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Settings saved.
        </p>
      )}
      {hasErrors && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and save again.
        </p>
      )}

      <Form
        key={formKey}
        method="post"
        noValidate
        className="mt-6 flex flex-col gap-4"
      >
        <SettingsSection
          id="store"
          title="Store details"
          description="Shown to shoppers in emails and on help pages."
        >
          <TextSetting
            name="marketplaceName"
            label="Marketplace name"
            defaultValue={values.marketplaceName}
            error={fieldErrors.marketplaceName}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextSetting
              name="supportEmail"
              label="Support email"
              type="email"
              inputMode="email"
              defaultValue={values.supportEmail}
              error={fieldErrors.supportEmail}
            />
            <TextSetting
              name="supportPhone"
              label="Support phone"
              type="tel"
              inputMode="tel"
              defaultValue={values.supportPhone}
              error={fieldErrors.supportPhone}
            />
          </div>
        </SettingsSection>

        <SettingsSection
          id="shipping"
          title="Shipping and returns"
          description="Prices are in whole rupees."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextSetting
              name="freeShippingMinimum"
              label="Free shipping from (₹)"
              inputMode="numeric"
              defaultValue={values.freeShippingMinimum}
              error={fieldErrors.freeShippingMinimum}
              hint="Orders at or above this total ship free."
            />
            <TextSetting
              name="standardShippingFee"
              label="Standard shipping fee (₹)"
              inputMode="numeric"
              defaultValue={values.standardShippingFee}
              error={fieldErrors.standardShippingFee}
              hint="Charged on smaller orders."
            />
          </div>
          <TextSetting
            name="returnWindowDays"
            label="Return window (days)"
            inputMode="numeric"
            defaultValue={values.returnWindowDays}
            error={fieldErrors.returnWindowDays}
            hint="How long after delivery a shopper can ask for a return. 0 turns returns off."
          />
        </SettingsSection>

        <SettingsSection
          id="selling"
          title="Selling rules"
          description="Control how shops and products join the marketplace."
        >
          <CheckboxSetting
            name="reviewNewProducts"
            label="Review new products"
            description="New products stay hidden until an admin approves them."
            defaultChecked={values.reviewNewProducts}
          />
          <CheckboxSetting
            name="reviewNewShops"
            label="Review new shops"
            description="New shops stay hidden until an admin approves them."
            defaultChecked={values.reviewNewShops}
          />
          <CheckboxSetting
            name="acceptShopApplications"
            label="Accept shop applications"
            description="Turn off to pause new sellers from applying."
            defaultChecked={values.acceptShopApplications}
          />
        </SettingsSection>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to="/admin/settings"
            reloadDocument
            className={cn(
              buttonVariants({ variant: "ghost" }),
              buttonSizeStyle
            )}
          >
            Discard changes
          </Link>
          <Button type="submit" disabled={isSaving} className={buttonSizeStyle}>
            {isSaving ? "Saving..." : "Save settings"}
          </Button>
        </div>
      </Form>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load settings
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
