import { CircleAlertIcon } from "lucide-react"
import { useState } from "react"
import { Form, Link, useNavigation } from "react-router"

import { ImageUploader } from "~/components/shared/image-uploader"
import { OptionEditor, VariantTable } from "~/components/shared/variant-editor"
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
import { Textarea } from "~/components/ui/textarea"
import { categoryList } from "~/lib/mock-data/categories"
import type { ProductFieldErrors, ProductFormValues } from "~/lib/product-form"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import {
  getVariantNames,
  toProductOptions,
  type OptionRow,
  type VariantRow,
} from "~/lib/variant-form"

const categoryOptions = categoryList.map((category) => ({
  label: category.name,
  value: category.slug,
}))

const inputStyle = "h-11 px-3 text-base md:text-sm"

type TextFieldProps = {
  name: keyof ProductFormValues
  label: string
  defaultValue: string
  error: string | undefined
  inputMode?: "numeric"
  hint?: string
  isOptional?: boolean
}

function TextField({
  name,
  label,
  defaultValue,
  error,
  inputMode,
  hint,
  isOptional = false,
}: TextFieldProps) {
  const inputId = `product-${name}`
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
        defaultValue={defaultValue}
        inputMode={inputMode}
        autoComplete="off"
        required={!isOptional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={inputStyle}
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

type ProductFormProps = {
  title: string
  values: ProductFormValues
  savedImageUrls?: string[]
  initialOptionRows?: OptionRow[]
  savedVariantRows?: VariantRow[]
  fieldErrors: ProductFieldErrors
  submitLabel: string
  cancelLink: string
}

export function ProductForm({
  title,
  values,
  savedImageUrls = [],
  initialOptionRows = [],
  savedVariantRows = [],
  fieldErrors,
  submitLabel,
  cancelLink,
}: ProductFormProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"
  const hasErrors = Object.keys(fieldErrors).length > 0
  const [optionRows, setOptionRows] = useState(initialOptionRows)
  const variantNames = getVariantNames(toProductOptions(optionRows))
  const hasVariants = variantNames.length > 0

  return (
    <Form
      method="post"
      encType="multipart/form-data"
      noValidate
      className="rounded-lg border bg-card p-5 text-card-foreground md:p-6"
    >
      <h2 className="text-base font-semibold">{title}</h2>

      {hasErrors && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and save again.
        </p>
      )}

      <FieldGroup className="mt-5 gap-5">
        <TextField
          name="name"
          label="Product name"
          defaultValue={values.name}
          error={fieldErrors.name}
        />

        <Field data-invalid={fieldErrors.description ? true : undefined}>
          <FieldLabel htmlFor="product-description" className="text-sm">
            Description
          </FieldLabel>
          <Textarea
            id="product-description"
            name="description"
            defaultValue={values.description}
            rows={4}
            required
            aria-invalid={fieldErrors.description ? true : undefined}
            aria-describedby={
              fieldErrors.description ? "product-description-error" : undefined
            }
            className="min-h-24 px-3 text-base md:text-sm"
          />
          <FieldError id="product-description-error" className="text-sm">
            {fieldErrors.description}
          </FieldError>
        </Field>

        <Field data-invalid={fieldErrors.categorySlug ? true : undefined}>
          <FieldLabel htmlFor="product-category" className="text-sm">
            Category
          </FieldLabel>
          <Select
            name="categorySlug"
            defaultValue={values.categorySlug || null}
            items={categoryOptions}
          >
            <SelectTrigger
              id="product-category"
              aria-invalid={fieldErrors.categorySlug ? true : undefined}
              aria-describedby={
                fieldErrors.categorySlug ? "product-category-error" : undefined
              }
              className="h-11 w-full text-sm data-[size=default]:h-11 sm:w-64"
            >
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {categoryOptions.map((option) => (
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
          <FieldError id="product-category-error" className="text-sm">
            {fieldErrors.categorySlug}
          </FieldError>
        </Field>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Images</p>
          <p className="text-sm text-muted-foreground">
            JPG, PNG or WebP, up to 5 MB each. The main image shows on product
            cards.
          </p>
          <ImageUploader
            savedImageUrls={savedImageUrls}
            error={fieldErrors.images}
          />
        </div>

        <div className="flex flex-col gap-2 border-t pt-5">
          <p className="text-sm font-medium">Options</p>
          <p className="text-sm text-muted-foreground">
            Add options such as Size or Colour, with values separated by commas.
            Leave this empty if the product comes in one version.
          </p>
          <OptionEditor
            optionRows={optionRows}
            fieldErrors={fieldErrors}
            onChange={setOptionRows}
          />
        </div>

        {hasVariants ? (
          <div className="flex flex-col gap-5 border-t pt-5">
            <div className="sm:max-w-56">
              <TextField
                name="oldPrice"
                label="Original price (₹)"
                defaultValue={values.oldPrice}
                error={fieldErrors.oldPrice}
                inputMode="numeric"
                hint="Shows the item as on sale."
                isOptional
              />
            </div>
            <VariantTable
              variantNames={variantNames}
              savedRows={savedVariantRows}
              fieldErrors={fieldErrors}
            />
          </div>
        ) : (
          <div className="grid gap-5 border-t pt-5 sm:grid-cols-3">
            <TextField
              name="price"
              label="Price (₹)"
              defaultValue={values.price}
              error={fieldErrors.price}
              inputMode="numeric"
            />
            <TextField
              name="oldPrice"
              label="Original price (₹)"
              defaultValue={values.oldPrice}
              error={fieldErrors.oldPrice}
              inputMode="numeric"
              hint="Shows the item as on sale."
              isOptional
            />
            <TextField
              name="stock"
              label="Stock"
              defaultValue={values.stock}
              error={fieldErrors.stock}
              inputMode="numeric"
            />
          </div>
        )}
      </FieldGroup>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
        <Link
          to={cancelLink}
          className={cn(buttonVariants({ variant: "ghost" }), buttonSizeStyle)}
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
  )
}
