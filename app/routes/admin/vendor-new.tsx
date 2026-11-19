import { ArrowLeftIcon, CircleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import { Textarea } from "~/components/ui/textarea"
import { commissionSettings } from "~/lib/mock-data/commission-settings"
import { platformUserList } from "~/lib/mock-data/users"
import { vendorList } from "~/lib/mock-data/vendors"
import { makeSlug } from "~/lib/product-form"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/vendor-new"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const maxRate = 50
const cardStyle = "rounded-xl border bg-card p-5 text-card-foreground md:p-6"

type VendorFormValues = {
  shopName: string
  description: string
  location: string
  shopEmail: string
  ownerName: string
  ownerEmail: string
  ownerPhone: string
  commissionRate: string
  status: string
}

type FieldErrors = Record<string, string>

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  return { defaultRate: commissionSettings.defaultRate }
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

function getVendorErrors(values: VendorFormValues) {
  const fieldErrors: FieldErrors = {}

  const isNameTaken = vendorList.some(
    (vendor) => vendor.name.toLowerCase() === values.shopName.toLowerCase()
  )
  if (values.shopName.length < 2 || values.shopName.length > 60) {
    fieldErrors.shopName = "Enter a shop name from 2 to 60 characters."
  } else if (isNameTaken) {
    fieldErrors.shopName = "A shop with this name already exists."
  }

  if (values.description.length < 10 || values.description.length > 200) {
    fieldErrors.description = "Describe the shop in 10 to 200 characters."
  }
  if (values.location.length < 2 || values.location.length > 60) {
    fieldErrors.location = "Enter a city and state, like Pune, MH."
  }
  if (!emailPattern.test(values.shopEmail)) {
    fieldErrors.shopEmail = "Enter a valid email, like hello@shop.com."
  }

  if (values.ownerName.length < 2 || values.ownerName.length > 60) {
    fieldErrors.ownerName = "Enter the owner's full name."
  }
  const isEmailTaken = platformUserList.some(
    (user) => user.email === values.ownerEmail
  )
  if (!emailPattern.test(values.ownerEmail)) {
    fieldErrors.ownerEmail = "Enter a valid email, like name@example.com."
  } else if (isEmailTaken) {
    fieldErrors.ownerEmail = "This email is already used by another account."
  }
  const phoneError = getPhoneError(values.ownerPhone)
  if (phoneError) {
    fieldErrors.ownerPhone = phoneError
  }

  const isWholeRate = /^\d+$/.test(values.commissionRate)
  if (!isWholeRate || Number(values.commissionRate) > maxRate) {
    fieldErrors.commissionRate = `Enter a whole number from 0 to ${maxRate}.`
  }
  if (values.status !== "active" && values.status !== "pending") {
    fieldErrors.status = "Choose how the shop starts."
  }

  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()

  const values: VendorFormValues = {
    shopName: readText(formData, "shopName"),
    description: readText(formData, "description"),
    location: readText(formData, "location"),
    shopEmail: readText(formData, "shopEmail").toLowerCase(),
    ownerName: readText(formData, "ownerName"),
    ownerEmail: readText(formData, "ownerEmail").toLowerCase(),
    ownerPhone: readText(formData, "ownerPhone"),
    commissionRate: readText(formData, "commissionRate"),
    status: readText(formData, "status"),
  }

  const fieldErrors = getVendorErrors(values)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  const today = new Date().toISOString().slice(0, 10)
  const vendorId = crypto.randomUUID()
  const ownerId = crypto.randomUUID()
  const takenSlugs = vendorList.map((vendor) => vendor.slug)

  vendorList.push({
    id: vendorId,
    slug: makeSlug(values.shopName, takenSlugs),
    name: values.shopName,
    description: values.description,
    ownerId,
    ownerName: values.ownerName,
    email: values.shopEmail,
    location: values.location,
    status: values.status === "active" ? "active" : "pending",
    commissionRate: Number(values.commissionRate),
    rating: 0,
    joinedOn: today,
  })

  platformUserList.push({
    id: ownerId,
    name: values.ownerName,
    email: values.ownerEmail,
    phone: values.ownerPhone,
    role: "vendor",
    status: "active",
    vendorId,
    joinedOn: today,
  })

  return redirect("/admin/vendors?saved=added")
}

export function meta() {
  return [{ title: "Add vendor | Iqraa Mart" }]
}

type TextFieldProps = {
  name: keyof VendorFormValues
  label: string
  defaultValue: string
  error?: string
  hint?: string
  type?: string
  inputMode?: "text" | "email" | "tel" | "numeric"
}

function TextField({
  name,
  label,
  defaultValue,
  error,
  hint,
  type = "text",
  inputMode = "text",
}: TextFieldProps) {
  const inputId = `vendor-${name}`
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
        autoComplete="off"
        required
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

function FormSection({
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

const statusChoices = [
  {
    value: "active",
    title: "Live now",
    description: "The shop appears in the store straight away.",
  },
  {
    value: "pending",
    title: "Pending review",
    description: "The shop stays hidden until you approve it.",
  },
]

function StatusChoice({
  defaultValue,
  error,
}: {
  defaultValue: string
  error?: string
}) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel id="vendor-status-label" className="text-sm">
        Starting status
      </FieldLabel>
      <RadioGroup
        name="status"
        defaultValue={defaultValue}
        aria-labelledby="vendor-status-label"
        className="gap-3 sm:grid-cols-2"
      >
        {statusChoices.map((choice) => {
          const optionId = `vendor-status-${choice.value}`
          return (
            <FieldLabel
              key={choice.value}
              htmlFor={optionId}
              className="cursor-pointer rounded-lg"
            >
              <Field orientation="horizontal" className="p-4!">
                <RadioGroupItem value={choice.value} id={optionId} />
                <FieldContent>
                  <FieldTitle className="text-sm">{choice.title}</FieldTitle>
                  <p className="text-sm font-normal text-muted-foreground">
                    {choice.description}
                  </p>
                </FieldContent>
              </Field>
            </FieldLabel>
          )
        })}
      </RadioGroup>
      <FieldError className="text-sm">{error}</FieldError>
    </Field>
  )
}

export default function NewVendor({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const fieldErrors: FieldErrors = actionData ? actionData.fieldErrors : {}
  const hasErrors = Object.keys(fieldErrors).length > 0

  let values: VendorFormValues = {
    shopName: "",
    description: "",
    location: "",
    shopEmail: "",
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "",
    commissionRate: String(loaderData.defaultRate),
    status: "active",
  }
  if (actionData) {
    values = actionData.values
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:py-8">
      <Link
        to="/admin/vendors"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to vendors
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
        Add vendor
      </h1>
      <p className="mt-1 text-muted-foreground">
        Open a shop for a seller and create their account. Saved to sample data.
      </p>

      {hasErrors && (
        <p
          role="alert"
          className="mt-6 flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and save again.
        </p>
      )}

      <Form method="post" noValidate className="mt-6 flex flex-col gap-4">
        <FormSection
          id="shop"
          title="Shop details"
          description="Shoppers see these on the shop's page."
        >
          <TextField
            name="shopName"
            label="Shop name"
            defaultValue={values.shopName}
            error={fieldErrors.shopName}
            hint="The shop's web address is made from this name."
          />
          <Field data-invalid={fieldErrors.description ? true : undefined}>
            <FieldLabel htmlFor="vendor-description" className="text-sm">
              Description
            </FieldLabel>
            <Textarea
              id="vendor-description"
              name="description"
              defaultValue={values.description}
              rows={3}
              required
              aria-invalid={fieldErrors.description ? true : undefined}
              aria-describedby={
                fieldErrors.description ? "vendor-description-error" : undefined
              }
              className="px-3 text-base md:text-sm"
            />
            <FieldError id="vendor-description-error" className="text-sm">
              {fieldErrors.description}
            </FieldError>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="location"
              label="Location"
              defaultValue={values.location}
              error={fieldErrors.location}
            />
            <TextField
              name="shopEmail"
              label="Shop email"
              type="email"
              inputMode="email"
              defaultValue={values.shopEmail}
              error={fieldErrors.shopEmail}
              hint="Where shoppers can contact the shop."
            />
          </div>
        </FormSection>

        <FormSection
          id="owner"
          title="Owner account"
          description="The person who will run the shop. They show up on the Users page."
        >
          <TextField
            name="ownerName"
            label="Full name"
            defaultValue={values.ownerName}
            error={fieldErrors.ownerName}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="ownerEmail"
              label="Email"
              type="email"
              inputMode="email"
              defaultValue={values.ownerEmail}
              error={fieldErrors.ownerEmail}
            />
            <TextField
              name="ownerPhone"
              label="Phone"
              type="tel"
              inputMode="tel"
              defaultValue={values.ownerPhone}
              error={fieldErrors.ownerPhone}
            />
          </div>
        </FormSection>

        <FormSection
          id="selling"
          title="Selling setup"
          description="You can change both later."
        >
          <div className="sm:max-w-56">
            <TextField
              name="commissionRate"
              label="Commission rate (%)"
              inputMode="numeric"
              defaultValue={values.commissionRate}
              error={fieldErrors.commissionRate}
              hint={`The default for new shops is ${loaderData.defaultRate}%.`}
            />
          </div>
          <StatusChoice
            defaultValue={values.status}
            error={fieldErrors.status}
          />
        </FormSection>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to="/admin/vendors"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              buttonSizeStyle
            )}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSaving} className={buttonSizeStyle}>
            {isSaving ? "Adding..." : "Add vendor"}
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
        We couldn't open this page
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link
        to="/admin/vendors"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to vendors
      </Link>
    </div>
  )
}
