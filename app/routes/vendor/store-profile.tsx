import {
  CircleAlertIcon,
  CircleCheckIcon,
  ExternalLinkIcon,
  ImageIcon,
  MapPinIcon,
} from "lucide-react"
import { useState } from "react"
import {
  data,
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
} from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { vendorList } from "~/lib/mock-data/vendors"
import {
  commitShopperSession,
  getShopperSession,
  requireDemoRole,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { StoreProfile } from "~/lib/types"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/store-profile"

type FieldErrors = Record<string, string>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const maxDescriptionLength = 300
const maxImageUrlLength = 500

function findVendor(vendorId: string | null) {
  const vendor = vendorList.find((vendor) => vendor.id === vendorId)
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }
  return vendor
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const vendor = findVendor(demoUser.vendorId)
  const session = await getShopperSession(request)

  let profile: StoreProfile = {
    name: vendor.name,
    description: vendor.description,
    email: vendor.email,
    location: vendor.location,
    logoUrl: "",
    bannerUrl: "",
  }
  const savedProfile = session.get("storeProfile")
  if (savedProfile) {
    profile = savedProfile
  }

  const url = new URL(request.url)

  return {
    profile,
    slug: vendor.slug,
    isSaved: url.searchParams.get("saved") === "1",
  }
}

export function meta() {
  return [{ title: "Store profile | Iqraa Mart" }]
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function isValidImageUrl(imageUrl: string) {
  try {
    const url = new URL(imageUrl)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

function getImageUrlError(imageUrl: string) {
  if (imageUrl === "") {
    return null
  }
  if (imageUrl.length > maxImageUrlLength) {
    return `Keep the link under ${maxImageUrlLength} characters.`
  }
  if (!isValidImageUrl(imageUrl)) {
    return "Enter a full link that starts with https://"
  }
  return null
}

function getProfileErrors(profile: StoreProfile) {
  const fieldErrors: FieldErrors = {}

  if (profile.name.length < 2) {
    fieldErrors.name = "Enter a store name, at least 2 characters."
  } else if (profile.name.length > 60) {
    fieldErrors.name = "Keep the store name under 60 characters."
  }

  if (profile.description.length < 10) {
    fieldErrors.description = "Describe your store in at least 10 characters."
  } else if (profile.description.length > maxDescriptionLength) {
    fieldErrors.description = `Keep the description under ${maxDescriptionLength} characters.`
  }

  if (!emailPattern.test(profile.email)) {
    fieldErrors.email = "Enter a valid email, like name@example.com."
  }

  if (profile.location.length < 2) {
    fieldErrors.location = "Enter where your store is based."
  } else if (profile.location.length > 60) {
    fieldErrors.location = "Keep the location under 60 characters."
  }

  const logoError = getImageUrlError(profile.logoUrl)
  if (logoError) {
    fieldErrors.logoUrl = logoError
  }
  const bannerError = getImageUrlError(profile.bannerUrl)
  if (bannerError) {
    fieldErrors.bannerUrl = bannerError
  }

  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  findVendor(demoUser.vendorId)
  const session = await getShopperSession(request)
  const formData = await request.formData()

  const profile: StoreProfile = {
    name: readText(formData, "name"),
    description: readText(formData, "description"),
    email: readText(formData, "email").toLowerCase(),
    location: readText(formData, "location"),
    logoUrl: readText(formData, "logoUrl"),
    bannerUrl: readText(formData, "bannerUrl"),
  }

  const fieldErrors = getProfileErrors(profile)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ fieldErrors }, { status: 400 })
  }

  session.set("storeProfile", profile)
  return redirect("/vendor/store?saved=1", {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

type StorePreviewProps = {
  profile: StoreProfile
}

function StorePreview({ profile }: StorePreviewProps) {
  const [brokenLogoUrl, setBrokenLogoUrl] = useState("")
  const [brokenBannerUrl, setBrokenBannerUrl] = useState("")

  const showLogo = profile.logoUrl !== "" && profile.logoUrl !== brokenLogoUrl
  const showBanner =
    profile.bannerUrl !== "" && profile.bannerUrl !== brokenBannerUrl
  const storeName = profile.name || "Your store name"
  const initial = storeName.charAt(0).toUpperCase()

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground">
      <div className="aspect-[3/1] bg-secondary text-secondary-foreground">
        {showBanner ? (
          <img
            src={profile.bannerUrl}
            alt={`${storeName} banner`}
            onError={() => setBrokenBannerUrl(profile.bannerUrl)}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-sm">
            <ImageIcon aria-hidden="true" className="size-6" />
            {profile.bannerUrl === "" ? "No banner yet" : "Banner not found"}
          </div>
        )}
      </div>
      <div className="px-5 pb-5">
        <div className="-mt-8 size-16 overflow-hidden rounded-xl border-4 border-card bg-primary text-primary-foreground md:-mt-10 md:size-20">
          {showLogo ? (
            <img
              src={profile.logoUrl}
              alt={`${storeName} logo`}
              onError={() => setBrokenLogoUrl(profile.logoUrl)}
              className="size-full bg-card object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex size-full items-center justify-center text-2xl font-semibold md:text-3xl"
            >
              {initial}
            </div>
          )}
        </div>
        <h3 className="mt-3 text-xl font-semibold tracking-tight break-words">
          {storeName}
        </h3>
        <p className="mt-1 text-sm break-words text-muted-foreground">
          {profile.description || "Your store description will show here."}
        </p>
        {profile.location && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPinIcon aria-hidden="true" className="size-4" />
            {profile.location}
          </p>
        )}
      </div>
    </div>
  )
}

type TextFieldProps = {
  name: keyof StoreProfile
  label: string
  value: string
  error: string | undefined
  onChange: (name: keyof StoreProfile, value: string) => void
  type?: string
  autoComplete?: string
  hint?: string
  isOptional?: boolean
}

function TextField({
  name,
  label,
  value,
  error,
  onChange,
  type = "text",
  autoComplete = "off",
  hint,
  isOptional = false,
}: TextFieldProps) {
  const inputId = `store-${name}`
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`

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
        {isOptional && (
          <span className="font-normal text-muted-foreground">(optional)</span>
        )}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        autoComplete={autoComplete}
        required={!isOptional}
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

type DescriptionFieldProps = {
  value: string
  error: string | undefined
  onChange: (name: keyof StoreProfile, value: string) => void
}

function DescriptionField({ value, error, onChange }: DescriptionFieldProps) {
  const errorId = "store-description-error"
  const countId = "store-description-count"
  const isTooLong = value.length > maxDescriptionLength

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor="store-description" className="text-sm">
        Description
      </FieldLabel>
      <Textarea
        id="store-description"
        name="description"
        value={value}
        onChange={(event) => onChange("description", event.target.value)}
        rows={4}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${errorId} ${countId}` : countId}
        className="min-h-24 px-3 text-base md:text-sm"
      />
      <p
        id={countId}
        className={cn(
          "text-sm tabular-nums",
          isTooLong ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {value.length} / {maxDescriptionLength} characters
      </p>
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

export default function StoreProfilePage({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>()
  const navigation = useNavigation()
  const [profile, setProfile] = useState<StoreProfile>(loaderData.profile)

  const fieldErrors: FieldErrors = actionData ? actionData.fieldErrors : {}
  const hasErrors = Object.keys(fieldErrors).length > 0
  const isSubmitting = navigation.state === "submitting"

  function updateField(name: keyof StoreProfile, value: string) {
    setProfile({ ...profile, [name]: value })
  }

  function resetForm() {
    setProfile(loaderData.profile)
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Store profile
          </h1>
          <p className="mt-1 text-muted-foreground">
            This is how shoppers see your store.
          </p>
        </div>
        <Link
          to={`/store/${loaderData.slug}`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle,
            "self-start sm:self-auto"
          )}
        >
          <ExternalLinkIcon aria-hidden="true" />
          View store
        </Link>
      </div>

      {loaderData.isSaved && !hasErrors && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Your store profile has been saved.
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

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <Form
          method="post"
          noValidate
          className="order-2 rounded-xl border bg-card p-5 text-card-foreground md:p-6 lg:order-1"
        >
          <h2 className="text-lg font-semibold">Store details</h2>
          <FieldGroup className="mt-5 gap-5">
            <TextField
              name="name"
              label="Store name"
              value={profile.name}
              error={fieldErrors.name}
              onChange={updateField}
              autoComplete="organization"
            />
            <DescriptionField
              value={profile.description}
              error={fieldErrors.description}
              onChange={updateField}
            />
            <TextField
              name="email"
              label="Contact email"
              type="email"
              value={profile.email}
              error={fieldErrors.email}
              onChange={updateField}
              autoComplete="email"
            />
            <TextField
              name="location"
              label="Location"
              value={profile.location}
              error={fieldErrors.location}
              onChange={updateField}
              hint="City and state, like Portland, OR."
            />
          </FieldGroup>

          <h2 className="mt-8 border-t pt-6 text-lg font-semibold">
            Logo and banner
          </h2>
          <FieldGroup className="mt-5 gap-5">
            <TextField
              name="logoUrl"
              label="Logo image link"
              type="url"
              value={profile.logoUrl}
              error={fieldErrors.logoUrl}
              onChange={updateField}
              hint="A square image works best, at least 200 × 200 px."
              isOptional
            />
            <TextField
              name="bannerUrl"
              label="Banner image link"
              type="url"
              value={profile.bannerUrl}
              error={fieldErrors.bannerUrl}
              onChange={updateField}
              hint="A wide image works best, about 1200 × 400 px."
              isOptional
            />
          </FieldGroup>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={resetForm}
              disabled={isSubmitting}
              className={buttonSizeStyle}
            >
              Discard changes
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className={buttonSizeStyle}
            >
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </Form>

        <section
          aria-labelledby="store-preview-heading"
          className="order-1 lg:sticky lg:top-6 lg:order-2"
        >
          <h2
            id="store-preview-heading"
            className="mb-3 text-sm font-medium text-muted-foreground"
          >
            Live preview
          </h2>
          <StorePreview profile={profile} />
        </section>
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your store profile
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
