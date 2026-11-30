import { ArrowRightIcon, CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import { SummaryRow } from "~/components/shared/summary"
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
import { Textarea } from "~/components/ui/textarea"
import { getProducts, getSellers, readProductFilters } from "~/lib/api/catalog"
import { commissionSettings } from "~/lib/mock-data/commission-settings"
import { platformSettings } from "~/lib/mock-data/platform-settings"
import { platformUserList } from "~/lib/mock-data/users"
import { vendorList } from "~/lib/mock-data/vendors"
import { makeSlug } from "~/lib/product-form"
import { getDemoUser, getShopperSession } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/sell"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const cardStyle = "rounded-xl bg-muted p-6 md:p-10"

type ApplicationValues = {
  shopName: string
  description: string
  location: string
  ownerName: string
  email: string
  phone: string
}

type FieldErrors = Record<string, string>

const emptyValues: ApplicationValues = {
  shopName: "",
  description: "",
  location: "",
  ownerName: "",
  email: "",
  phone: "",
}

async function loadSellers() {
  try {
    return await getSellers()
  } catch {
    return []
  }
}

async function loadProductCount() {
  try {
    const filters = readProductFilters(new URLSearchParams())
    const productPage = await getProducts(filters)
    return productPage.count
  } catch {
    return 0
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const demoUser = getDemoUser(session)
  const url = new URL(request.url)

  const [sellerList, productCount] = await Promise.all([
    loadSellers(),
    loadProductCount(),
  ])

  return {
    shopCount: sellerList.length,
    productCount,
    isAcceptingApplications: platformSettings.acceptShopApplications,
    isReviewed: platformSettings.reviewNewShops,
    isVendor: demoUser.role === "vendor",
    appliedStatus: url.searchParams.get("applied"),
  }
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

function getApplicationErrors(values: ApplicationValues, hasAgreed: boolean) {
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
    fieldErrors.description = "Describe your shop in 10 to 200 characters."
  }
  if (values.location.length < 2 || values.location.length > 60) {
    fieldErrors.location = "Enter a city and state, like Pune, MH."
  }
  if (values.ownerName.length < 2 || values.ownerName.length > 60) {
    fieldErrors.ownerName = "Enter your full name."
  }

  const isEmailTaken = platformUserList.some(
    (user) => user.email === values.email
  )
  if (!emailPattern.test(values.email)) {
    fieldErrors.email = "Enter a valid email, like name@example.com."
  } else if (isEmailTaken) {
    fieldErrors.email = "This email already has an account."
  }

  const phoneError = getPhoneError(values.phone)
  if (phoneError) {
    fieldErrors.phone = phoneError
  }

  if (!hasAgreed) {
    fieldErrors.agreeToTerms = "Please agree to the seller terms to apply."
  }

  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  if (!platformSettings.acceptShopApplications) {
    throw data("Shop applications are closed", { status: 403 })
  }

  const formData = await request.formData()
  const values: ApplicationValues = {
    shopName: readText(formData, "shopName"),
    description: readText(formData, "description"),
    location: readText(formData, "location"),
    ownerName: readText(formData, "ownerName"),
    email: readText(formData, "email").toLowerCase(),
    phone: readText(formData, "phone"),
  }
  const hasAgreed = formData.get("agreeToTerms") === "on"

  const fieldErrors = getApplicationErrors(values, hasAgreed)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  const today = new Date().toISOString().slice(0, 10)
  const vendorId = crypto.randomUUID()
  const ownerId = crypto.randomUUID()
  const takenSlugs = vendorList.map((vendor) => vendor.slug)

  let shopStatus: "active" | "pending" = "active"
  if (platformSettings.reviewNewShops) {
    shopStatus = "pending"
  }

  vendorList.push({
    id: vendorId,
    slug: makeSlug(values.shopName, takenSlugs),
    name: values.shopName,
    description: values.description,
    ownerId,
    ownerName: values.ownerName,
    email: values.email,
    location: values.location,
    status: shopStatus,
    commissionRate: commissionSettings.defaultRate,
    rating: 0,
    joinedOn: today,
  })

  platformUserList.push({
    id: ownerId,
    name: values.ownerName,
    email: values.email,
    phone: values.phone,
    role: "vendor",
    status: "active",
    vendorId,
    joinedOn: today,
  })

  return redirect(`/sell?applied=${shopStatus}#apply`)
}

export function meta() {
  return [
    { title: "Sell on Iqraa Mart" },
    {
      name: "description",
      content:
        "Open your own shop on Iqraa Mart and sell to shoppers across the marketplace.",
    },
  ]
}

type SellIntroProps = {
  shopCount: number
  productCount: number
}

function SellIntro({ shopCount, productCount }: SellIntroProps) {
  const statList = [
    { label: "Shops selling", value: shopCount },
    { label: "Products listed", value: productCount },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 md:px-6 md:pt-6">
      <div className="flex flex-col gap-10 rounded-xl bg-secondary p-8 text-secondary-foreground md:p-16 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight text-balance text-foreground md:text-6xl">
            Open your own shop on Iqraa Mart
          </h1>
          <p className="mt-5 max-w-xl text-base md:text-lg">
            List your products, take orders and see your earnings from one
            dashboard.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="#apply" className={cn(buttonVariants(), buttonSizeStyle)}>
              Start your application
              <ArrowRightIcon aria-hidden="true" />
            </a>
            <Link
              to="/shops"
              className={cn(
                buttonVariants({ variant: "outline" }),
                buttonSizeStyle
              )}
            >
              See who sells here
            </Link>
          </div>
        </div>

        {shopCount > 0 && (
          <dl className="w-full max-w-xs shrink-0">
            {statList.map((stat) => (
              <SummaryRow
                key={stat.label}
                label={stat.label}
                value={String(stat.value)}
              />
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}

const benefitList = [
  {
    title: "Your own shop page",
    description:
      "Shoppers can browse your full range, read your story and see your ratings in one place.",
  },
  {
    title: "One cart for every shop",
    description:
      "Shoppers add your products beside other shops and check out once.",
  },
  {
    title: "Everything in one dashboard",
    description:
      "Manage products, stock, orders, earnings and payouts without extra tools.",
  },
]

function SellBenefits() {
  return (
    <section
      aria-labelledby="benefits-heading"
      className="mx-auto max-w-7xl px-4 pt-20 md:px-6 md:pt-28"
    >
      <h2
        id="benefits-heading"
        className="text-3xl font-semibold tracking-tight md:text-4xl"
      >
        Why sell with us
      </h2>
      <dl className="mt-6 border-t">
        {benefitList.map((benefit) => (
          <div
            key={benefit.title}
            className="grid gap-1 border-b py-5 md:grid-cols-[1fr_2fr] md:gap-10"
          >
            <dt className="text-base font-semibold">{benefit.title}</dt>
            <dd className="max-w-prose text-base text-muted-foreground">
              {benefit.description}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function SellSteps({ isReviewed }: { isReviewed: boolean }) {
  let reviewStep = {
    title: "Your shop goes live",
    description: "New shops open straight away, so you can start right after.",
  }
  if (isReviewed) {
    reviewStep = {
      title: "We review your shop",
      description:
        "Our team checks every new shop, usually within 2 business days.",
    }
  }

  const stepList = [
    {
      title: "Send your application",
      description: "Tell us about your shop and how we can reach you.",
    },
    reviewStep,
    {
      title: "Add products and sell",
      description:
        "List your products from the vendor dashboard and start taking orders.",
    },
  ]

  return (
    <section
      aria-labelledby="steps-heading"
      className="mx-auto max-w-7xl px-4 pt-20 md:px-6 md:pt-28"
    >
      <h2
        id="steps-heading"
        className="text-3xl font-semibold tracking-tight md:text-4xl"
      >
        How it works
      </h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {stepList.map((step, index) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums">
              {index + 1}
            </span>
            <div>
              <h3 className="text-base font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

type TextFieldProps = {
  name: keyof ApplicationValues
  label: string
  defaultValue: string
  error?: string
  hint?: string
  type?: string
  inputMode?: "text" | "email" | "tel"
  autoComplete?: string
}

function TextField({
  name,
  label,
  defaultValue,
  error,
  hint,
  type = "text",
  inputMode = "text",
  autoComplete = "off",
}: TextFieldProps) {
  const inputId = `apply-${name}`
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

function ApplicationForm({
  values,
  fieldErrors,
}: {
  values: ApplicationValues
  fieldErrors: FieldErrors
}) {
  const navigation = useNavigation()
  const isSending = navigation.state === "submitting"
  const hasErrors = Object.keys(fieldErrors).length > 0

  return (
    <Form method="post" noValidate className={cardStyle}>
      {hasErrors && (
        <p
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and send again.
        </p>
      )}

      <FieldGroup className="gap-5">
        <h3 className="text-base font-semibold">Your shop</h3>
        <TextField
          name="shopName"
          label="Shop name"
          defaultValue={values.shopName}
          error={fieldErrors.shopName}
          hint="Your shop's web address is made from this name."
        />
        <Field data-invalid={fieldErrors.description ? true : undefined}>
          <FieldLabel htmlFor="apply-description" className="text-sm">
            What do you sell?
          </FieldLabel>
          <Textarea
            id="apply-description"
            name="description"
            defaultValue={values.description}
            rows={3}
            required
            aria-invalid={fieldErrors.description ? true : undefined}
            aria-describedby={
              fieldErrors.description ? "apply-description-error" : undefined
            }
            className="px-3 text-base md:text-sm"
          />
          <FieldError id="apply-description-error" className="text-sm">
            {fieldErrors.description}
          </FieldError>
        </Field>
        <TextField
          name="location"
          label="Location"
          defaultValue={values.location}
          error={fieldErrors.location}
          hint="City and state, like Pune, MH."
        />

        <h3 className="mt-2 border-t pt-6 text-base font-semibold">
          About you
        </h3>
        <TextField
          name="ownerName"
          label="Full name"
          defaultValue={values.ownerName}
          error={fieldErrors.ownerName}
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

        <Field
          orientation="horizontal"
          data-invalid={fieldErrors.agreeToTerms ? true : undefined}
          className="items-start"
        >
          <Checkbox
            id="apply-agreeToTerms"
            name="agreeToTerms"
            aria-invalid={fieldErrors.agreeToTerms ? true : undefined}
            aria-describedby={
              fieldErrors.agreeToTerms ? "apply-agreeToTerms-error" : undefined
            }
            className="mt-0.5"
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor="apply-agreeToTerms" className="text-sm">
              I agree to the seller terms and will only sell products I have the
              right to sell.
            </FieldLabel>
            <FieldError id="apply-agreeToTerms-error" className="text-sm">
              {fieldErrors.agreeToTerms}
            </FieldError>
          </div>
        </Field>

        <Button
          type="submit"
          disabled={isSending}
          className={cn(buttonSizeStyle, "w-full sm:w-auto sm:self-start")}
        >
          {isSending ? "Sending..." : "Send application"}
        </Button>
      </FieldGroup>
    </Form>
  )
}

function ApplicationSent({ isPending }: { isPending: boolean }) {
  let message =
    "Your shop is open. Head to your dashboard to add your first products."
  if (isPending) {
    message =
      "Thanks for applying. We'll review your shop and email you within 2 business days."
  }

  return (
    <div role="status" className={cn(cardStyle, "text-center")}>
      <CircleCheckIcon
        aria-hidden="true"
        className="mx-auto size-10 text-primary"
      />
      <h3 className="mt-4 text-lg font-semibold">Application sent</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        {message}
      </p>
      <Link
        to="/"
        className={cn(
          buttonVariants({ variant: "secondary" }),
          buttonSizeStyle,
          "mt-6"
        )}
      >
        Back to shopping
      </Link>
    </div>
  )
}

function NoticeCard({
  title,
  message,
  linkLabel,
  linkTo,
}: {
  title: string
  message: string
  linkLabel: string
  linkTo: string
}) {
  return (
    <div className={cn(cardStyle, "text-center")}>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        {message}
      </p>
      <Link
        to={linkTo}
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        {linkLabel}
      </Link>
    </div>
  )
}

export default function Sell({ loaderData, actionData }: Route.ComponentProps) {
  let values = emptyValues
  let fieldErrors: FieldErrors = {}
  if (actionData) {
    values = actionData.values
    fieldErrors = actionData.fieldErrors
  }

  let applyContent = (
    <ApplicationForm values={values} fieldErrors={fieldErrors} />
  )
  if (loaderData.appliedStatus) {
    applyContent = (
      <ApplicationSent isPending={loaderData.appliedStatus === "pending"} />
    )
  } else if (loaderData.isVendor) {
    applyContent = (
      <NoticeCard
        title="You already sell on Iqraa Mart"
        message="Manage your products, orders and payouts from your dashboard."
        linkLabel="Go to vendor dashboard"
        linkTo="/vendor/dashboard"
      />
    )
  } else if (!loaderData.isAcceptingApplications) {
    applyContent = (
      <NoticeCard
        title="Applications are paused"
        message="We're not taking new shops right now. Please check back soon."
        linkLabel="Browse products"
        linkTo="/shop"
      />
    )
  }

  return (
    <div className="pb-14 md:pb-20">
      <SellIntro
        shopCount={loaderData.shopCount}
        productCount={loaderData.productCount}
      />
      <SellBenefits />
      <SellSteps isReviewed={loaderData.isReviewed} />

      <section
        id="apply"
        aria-labelledby="apply-heading"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-20 md:pt-28"
      >
        <div className="grid gap-6 lg:grid-cols-3 lg:gap-14">
          <div>
            <h2
              id="apply-heading"
              className="text-3xl font-semibold tracking-tight md:text-4xl"
            >
              Apply to sell
            </h2>
            <p className="mt-2 text-sm text-muted-foreground md:text-base">
              Fill in a few details about your shop. You can add your logo,
              banner and products once your shop is open.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Questions? Email{" "}
              <a
                href={`mailto:${platformSettings.supportEmail}`}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {platformSettings.supportEmail}
              </a>
            </p>
          </div>
          <div className="lg:col-span-2">{applyContent}</div>
        </div>
      </section>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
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
