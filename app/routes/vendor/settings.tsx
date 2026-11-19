import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  commitShopperSession,
  getShopperSession,
  requireVendor,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { VendorSettings } from "~/lib/types"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/settings"

type FieldErrors = Record<string, string>

const handlingOptions = [
  { label: "1 business day", value: "1" },
  { label: "2 business days", value: "2" },
  { label: "3 business days", value: "3" },
  { label: "5 business days", value: "5" },
]

const accountNumberPattern = /^\d{9,18}$/
const ifscPattern = /^[A-Z]{4}0[A-Z0-9]{6}$/

export async function loader({ request }: Route.LoaderArgs) {
  const vendor = await requireVendor(request)
  const session = await getShopperSession(request)

  let settings: VendorSettings = {
    notifyNewOrders: true,
    notifyLowStock: true,
    notifyReviews: false,
    handlingDays: "2",
    accountHolder: vendor.ownerName,
    bankName: "Sample Bank",
    accountNumber: "123456789012",
    ifscCode: "SAMP0001234",
  }
  const savedSettings = session.get("vendorSettings")
  if (savedSettings) {
    settings = savedSettings
  }

  const url = new URL(request.url)

  return {
    settings,
    isSaved: url.searchParams.get("saved") === "1",
  }
}

export function meta() {
  return [{ title: "Settings | Iqraa Mart" }]
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function getSettingsErrors(settings: VendorSettings) {
  const fieldErrors: FieldErrors = {}

  const isKnownHandling = handlingOptions.some(
    (option) => option.value === settings.handlingDays
  )
  if (!isKnownHandling) {
    fieldErrors.handlingDays = "Choose how long you take to ship."
  }

  if (settings.accountHolder.length < 2) {
    fieldErrors.accountHolder = "Enter the name on the bank account."
  } else if (settings.accountHolder.length > 60) {
    fieldErrors.accountHolder = "Keep the name under 60 characters."
  }

  if (settings.bankName.length < 2) {
    fieldErrors.bankName = "Enter your bank's name."
  } else if (settings.bankName.length > 60) {
    fieldErrors.bankName = "Keep the bank name under 60 characters."
  }

  if (!accountNumberPattern.test(settings.accountNumber)) {
    fieldErrors.accountNumber = "Enter an account number with 9 to 18 digits."
  }

  if (!ifscPattern.test(settings.ifscCode)) {
    fieldErrors.ifscCode = "Enter an 11-character IFSC code, like SAMP0001234."
  }

  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  await requireVendor(request)
  const session = await getShopperSession(request)
  const formData = await request.formData()

  const settings: VendorSettings = {
    notifyNewOrders: formData.get("notifyNewOrders") === "on",
    notifyLowStock: formData.get("notifyLowStock") === "on",
    notifyReviews: formData.get("notifyReviews") === "on",
    handlingDays: readText(formData, "handlingDays"),
    accountHolder: readText(formData, "accountHolder"),
    bankName: readText(formData, "bankName"),
    accountNumber: readText(formData, "accountNumber").replace(/\s/g, ""),
    ifscCode: readText(formData, "ifscCode").toUpperCase(),
  }

  const fieldErrors = getSettingsErrors(settings)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ fieldErrors, settings }, { status: 400 })
  }

  session.set("vendorSettings", settings)
  return redirect("/vendor/settings?saved=1", {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

type TextFieldProps = {
  name: string
  label: string
  defaultValue: string
  error: string | undefined
  autoComplete?: string
  inputMode?: "numeric"
}

function TextField({
  name,
  label,
  defaultValue,
  error,
  autoComplete = "off",
  inputMode,
}: TextFieldProps) {
  const inputId = `settings-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        inputMode={inputMode}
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

const sectionStyle = "border-t pt-6 first:border-t-0 first:pt-0"

function getNotificationOptions(settings: VendorSettings) {
  return [
    {
      name: "notifyNewOrders",
      label: "New orders",
      description: "Get an email as soon as a shopper buys from you.",
      isChecked: settings.notifyNewOrders,
    },
    {
      name: "notifyLowStock",
      label: "Low stock",
      description: "Get an email when a product has 5 or fewer units left.",
      isChecked: settings.notifyLowStock,
    },
    {
      name: "notifyReviews",
      label: "New reviews",
      description: "Get an email when a shopper reviews one of your products.",
      isChecked: settings.notifyReviews,
    },
  ]
}

export default function VendorSettingsPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"
  const settings = actionData ? actionData.settings : loaderData.settings
  const fieldErrors: FieldErrors = actionData ? actionData.fieldErrors : {}
  const hasErrors = Object.keys(fieldErrors).length > 0
  const notificationOptions = getNotificationOptions(settings)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Settings
      </h1>
      <p className="mt-1 text-muted-foreground">
        Choose how you hear about orders, how fast you ship and where your
        payouts go.
      </p>

      {loaderData.isSaved && !hasErrors && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Your settings have been saved.
        </p>
      )}
      {hasErrors && (
        <p
          role="alert"
          className="mt-6 flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and save again.
        </p>
      )}

      <Form
        method="post"
        noValidate
        className="mt-6 flex flex-col gap-6 rounded-xl border bg-card p-5 text-card-foreground md:p-6"
      >
        <fieldset className={sectionStyle}>
          <legend className="text-lg font-semibold">Email notifications</legend>
          <div className="mt-3 flex flex-col gap-1">
            {notificationOptions.map((option) => {
              const inputId = `settings-${option.name}`
              return (
                <div key={option.name} className="flex gap-3 py-2">
                  <input
                    id={inputId}
                    type="checkbox"
                    name={option.name}
                    defaultChecked={option.isChecked}
                    aria-describedby={`${inputId}-description`}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <div>
                    <label htmlFor={inputId} className="text-sm font-medium">
                      {option.label}
                    </label>
                    <p
                      id={`${inputId}-description`}
                      className="text-sm text-muted-foreground"
                    >
                      {option.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </fieldset>

        <fieldset className={sectionStyle}>
          <legend className="text-lg font-semibold">Shipping</legend>
          <Field
            data-invalid={fieldErrors.handlingDays ? true : undefined}
            className="mt-3"
          >
            <FieldLabel htmlFor="settings-handlingDays" className="text-sm">
              Handling time
            </FieldLabel>
            <Select
              name="handlingDays"
              defaultValue={settings.handlingDays}
              items={handlingOptions}
            >
              <SelectTrigger
                id="settings-handlingDays"
                aria-invalid={fieldErrors.handlingDays ? true : undefined}
                aria-describedby="settings-handlingDays-hint"
                className="h-11 w-full text-sm data-[size=default]:h-11 sm:w-64"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {handlingOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="min-h-11 text-sm md:min-h-9"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription
              id="settings-handlingDays-hint"
              className="text-sm"
            >
              How long you take to pack and hand an order to the courier.
            </FieldDescription>
            <FieldError className="text-sm">
              {fieldErrors.handlingDays}
            </FieldError>
          </Field>
        </fieldset>

        <fieldset className={sectionStyle}>
          <legend className="text-lg font-semibold">Payout bank account</legend>
          <p className="mt-1 text-sm text-muted-foreground">
            This is a demo, so use sample details only. Never enter a real
            account number.
          </p>
          <FieldGroup className="mt-4 grid gap-5 sm:grid-cols-2">
            <TextField
              name="accountHolder"
              label="Account holder name"
              defaultValue={settings.accountHolder}
              error={fieldErrors.accountHolder}
              autoComplete="name"
            />
            <TextField
              name="bankName"
              label="Bank name"
              defaultValue={settings.bankName}
              error={fieldErrors.bankName}
            />
            <TextField
              name="accountNumber"
              label="Account number"
              defaultValue={settings.accountNumber}
              error={fieldErrors.accountNumber}
              inputMode="numeric"
            />
            <TextField
              name="ifscCode"
              label="IFSC code"
              defaultValue={settings.ifscCode}
              error={fieldErrors.ifscCode}
            />
          </FieldGroup>
        </fieldset>

        <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
          <Link
            to="/vendor/dashboard"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              buttonSizeStyle
            )}
          >
            Cancel
          </Link>
          <Button
            type="submit"
            disabled={isSubmitting}
            className={buttonSizeStyle}
          >
            {isSubmitting ? "Saving..." : "Save settings"}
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
        We couldn't load your settings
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
