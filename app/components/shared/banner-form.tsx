import { CircleAlertIcon, ImageIcon } from "lucide-react"
import { useState } from "react"
import { Form, Link, useNavigation } from "react-router"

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Textarea } from "~/components/ui/textarea"
import type { BannerFieldErrors, BannerFormValues } from "~/lib/banner-form"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

const placementOptions = [
  { label: "Homepage banner", value: "homepage" },
  { label: "Announcement bar", value: "announcement" },
]

const cardStyle = "rounded-lg border bg-card p-5 text-card-foreground md:p-6"
const inputStyle = "h-11 px-3 text-base md:text-sm"

type TextFieldProps = {
  name: keyof BannerFormValues
  label: string
  value: string
  error?: string
  hint?: string
  type?: string
  isOptional?: boolean
  onChange: (value: string) => void
}

function TextField({
  name,
  label,
  value,
  error,
  hint,
  type = "text",
  isOptional = false,
  onChange,
}: TextFieldProps) {
  const inputId = `banner-${name}`
  const errorId = `${inputId}-error`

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
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputStyle}
      />
      {hint && !error && (
        <FieldDescription className="text-sm">{hint}</FieldDescription>
      )}
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

function AnnouncementPreview({ values }: { values: BannerFormValues }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg bg-primary px-4 py-2.5 text-center text-sm text-primary-foreground">
      <span className="font-medium">
        {values.headline || "Your headline shows here"}
      </span>
      {values.buttonLabel && (
        <span className="underline underline-offset-4">
          {values.buttonLabel}
        </span>
      )}
    </div>
  )
}

function HomepagePreview({ values }: { values: BannerFormValues }) {
  return (
    <div className="dark relative isolate flex aspect-4/3 flex-col justify-end overflow-hidden rounded-lg bg-muted p-5 text-foreground">
      {values.imageUrl ? (
        <img
          src={values.imageUrl}
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover"
        />
      ) : (
        <ImageIcon
          aria-hidden="true"
          className="absolute top-1/3 left-1/2 -z-10 size-10 -translate-x-1/2 text-muted-foreground"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 via-35% to-transparent to-65%"
      />
      <p className="text-xl font-semibold tracking-tight">
        {values.headline || "Your headline shows here"}
      </p>
      {values.message && (
        <p className="mt-1 text-sm text-foreground/85">{values.message}</p>
      )}
      {values.buttonLabel && (
        <span className={cn(buttonVariants(), "mt-3 self-start")}>
          {values.buttonLabel}
        </span>
      )}
    </div>
  )
}

type BannerFormProps = {
  values: BannerFormValues
  fieldErrors: BannerFieldErrors
  submitLabel: string
}

export function BannerForm({
  values: startValues,
  fieldErrors,
  submitLabel,
}: BannerFormProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"
  const [values, setValues] = useState(startValues)
  const hasErrors = Object.keys(fieldErrors).length > 0
  const isHomepage = values.placement === "homepage"

  function updateValue(name: keyof BannerFormValues, value: string) {
    setValues({ ...values, [name]: value })
  }

  function changePlacement(value: string | null) {
    if (value) {
      updateValue("placement", value)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-5 lg:items-start">
      <Form method="post" noValidate className={cn(cardStyle, "lg:col-span-3")}>
        {hasErrors && (
          <p
            role="alert"
            className="mb-5 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
            Please fix the highlighted fields and save again.
          </p>
        )}

        <FieldGroup className="gap-5">
          <TextField
            name="name"
            label="Banner name"
            value={values.name}
            error={fieldErrors.name}
            hint="Only admins see this name."
            onChange={(value) => updateValue("name", value)}
          />

          <Field data-invalid={fieldErrors.placement ? true : undefined}>
            <FieldLabel htmlFor="banner-placement" className="text-sm">
              Placement
            </FieldLabel>
            <Select
              name="placement"
              value={values.placement}
              onValueChange={changePlacement}
              items={placementOptions}
            >
              <SelectTrigger
                id="banner-placement"
                className="h-11 w-full text-sm data-[size=default]:h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {placementOptions.map((option) => (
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
            <FieldError className="text-sm">{fieldErrors.placement}</FieldError>
          </Field>

          <TextField
            name="headline"
            label="Headline"
            value={values.headline}
            error={fieldErrors.headline}
            onChange={(value) => updateValue("headline", value)}
          />

          {isHomepage && (
            <Field data-invalid={fieldErrors.message ? true : undefined}>
              <FieldLabel htmlFor="banner-message" className="text-sm">
                Message
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <Textarea
                id="banner-message"
                name="message"
                value={values.message}
                onChange={(event) => updateValue("message", event.target.value)}
                rows={2}
                aria-invalid={fieldErrors.message ? true : undefined}
                aria-describedby={
                  fieldErrors.message ? "banner-message-error" : undefined
                }
                className="px-3 text-base md:text-sm"
              />
              <FieldError id="banner-message-error" className="text-sm">
                {fieldErrors.message}
              </FieldError>
            </Field>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="buttonLabel"
              label="Button label"
              value={values.buttonLabel}
              error={fieldErrors.buttonLabel}
              onChange={(value) => updateValue("buttonLabel", value)}
            />
            <TextField
              name="linkTo"
              label="Links to"
              value={values.linkTo}
              error={fieldErrors.linkTo}
              hint="A page in this store, like /new-arrivals"
              onChange={(value) => updateValue("linkTo", value)}
            />
          </div>

          {isHomepage && (
            <TextField
              name="imageUrl"
              label="Image link"
              value={values.imageUrl}
              error={fieldErrors.imageUrl}
              hint="A wide photo works best."
              onChange={(value) => updateValue("imageUrl", value)}
            />
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="startsOn"
              label="Starts on"
              type="date"
              value={values.startsOn}
              error={fieldErrors.startsOn}
              onChange={(value) => updateValue("startsOn", value)}
            />
            <TextField
              name="endsOn"
              label="Ends on"
              type="date"
              value={values.endsOn}
              error={fieldErrors.endsOn}
              hint="Leave empty to keep it running."
              isOptional
              onChange={(value) => updateValue("endsOn", value)}
            />
          </div>

          <Field orientation="horizontal" className="min-h-11 items-center">
            <Checkbox
              id="banner-active"
              name="isActive"
              defaultChecked={values.isActive}
            />
            <FieldLabel htmlFor="banner-active" className="text-sm font-normal">
              Turned on. It shows between the start and end dates.
            </FieldLabel>
          </Field>
        </FieldGroup>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
          <Link
            to="/admin/banners"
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
            {isSubmitting ? "Saving..." : submitLabel}
          </Button>
        </div>
      </Form>

      <aside
        aria-labelledby="banner-preview-heading"
        className={cn(cardStyle, "lg:sticky lg:top-6 lg:col-span-2")}
      >
        <h2 id="banner-preview-heading" className="text-base font-semibold">
          Preview
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          {isHomepage
            ? "How the banner looks on the homepage."
            : "How the bar looks above the store header."}
        </p>
        {isHomepage ? (
          <HomepagePreview values={values} />
        ) : (
          <AnnouncementPreview values={values} />
        )}
      </aside>
    </div>
  )
}
