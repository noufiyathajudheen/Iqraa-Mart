import { ArrowLeftIcon, CircleAlertIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import {
  ImageUploader,
  maxImageCount,
} from "~/components/shared/image-uploader"
import { PageHeader } from "~/components/shared/page-header"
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
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import {
  makeSlug,
  readProductForm,
  type ProductFieldErrors,
  type ProductFormValues,
} from "~/lib/product-form"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Product } from "~/lib/types"
import {
  getImageError,
  readImageChoices,
  saveImages,
} from "~/lib/uploads.server"
import { cn } from "~/lib/utils"
import {
  getProductAndVariantErrors,
  getProductPricing,
  getVariantNames,
  readVariantForm,
  toProductOptions,
  type OptionRow,
  type VariantRow,
} from "~/lib/variant-form"
import type { Route } from "./+types/product-new"

const cardStyle = "rounded-lg border bg-card p-5 text-card-foreground md:p-6"
const inputStyle = "h-11 px-3 text-base md:text-sm"

type FieldErrors = ProductFieldErrors

const categoryOptions = categoryList.map((category) => ({
  label: category.name,
  value: category.slug,
}))

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  const activeShops = vendorList.filter((vendor) => vendor.status === "active")
  const shopOptions = activeShops.map((vendor) => ({
    label: vendor.name,
    value: vendor.id,
  }))
  return { shopOptions }
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()

  const values = readProductForm(formData)
  const vendorId = String(formData.get("vendorId") ?? "")
  const variantForm = readVariantForm(formData)
  const fieldErrors = getProductAndVariantErrors(values, variantForm)
  const imageChoices = readImageChoices(formData)
  const imageError = getImageError(imageChoices, [], maxImageCount)
  if (imageError) {
    fieldErrors.images = imageError
  }

  const shop = vendorList.find((vendor) => vendor.id === vendorId)
  if (!shop || shop.status !== "active") {
    fieldErrors.vendorId = "Choose the shop that sells this product."
  }
  if (Object.keys(fieldErrors).length > 0) {
    return data(
      {
        values,
        vendorId,
        optionRows: variantForm.optionRows,
        variantRows: variantForm.variantRows,
        fieldErrors,
      },
      { status: 400 }
    )
  }

  const pricing = getProductPricing(values, variantForm)
  const imageUrls = await saveImages(imageChoices)

  const takenSlugs = productList.map((product) => product.slug)
  const newProduct: Product = {
    id: crypto.randomUUID(),
    slug: makeSlug(values.name, takenSlugs),
    name: values.name,
    description: values.description,
    imageUrl: imageUrls[0],
    extraImageUrls: imageUrls.slice(1),
    options: pricing.options,
    variants: pricing.variants,
    isFeatured: false,
    price: pricing.price,
    oldPrice: pricing.oldPrice,
    categorySlug: values.categorySlug,
    vendorId,
    stock: pricing.stock,
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    addedOn: new Date().toISOString().slice(0, 10),
    status: "approved",
  }
  productList.push(newProduct)

  return redirect("/admin/products?saved=added")
}

export function meta() {
  return [{ title: "Add product | Iqraa Mart" }]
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

type TextFieldProps = {
  name: string
  label: string
  defaultValue: string
  error?: string
  hint?: string
  inputMode?: "text" | "numeric" | "url"
  isOptional?: boolean
}

function TextField({
  name,
  label,
  defaultValue,
  error,
  hint,
  inputMode = "text",
  isOptional = false,
}: TextFieldProps) {
  const inputId = `product-${name}`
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

type SelectFieldProps = {
  name: string
  label: string
  placeholder: string
  defaultValue: string
  items: { label: string; value: string }[]
  error?: string
}

function SelectField({
  name,
  label,
  placeholder,
  defaultValue,
  items,
  error,
}: SelectFieldProps) {
  const inputId = `product-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <Select name={name} defaultValue={defaultValue || null} items={items}>
        <SelectTrigger
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-11 w-full text-sm data-[size=default]:h-11"
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              className="min-h-11 text-sm md:min-h-9"
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

export default function AdminNewProduct({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"

  let values: ProductFormValues = {
    name: "",
    description: "",
    categorySlug: "",
    price: "",
    oldPrice: "",
    stock: "",
  }
  let vendorId = ""
  let savedOptionRows: OptionRow[] = []
  let savedVariantRows: VariantRow[] = []
  let fieldErrors: FieldErrors = {}
  if (actionData) {
    values = actionData.values
    vendorId = actionData.vendorId
    savedOptionRows = actionData.optionRows
    savedVariantRows = actionData.variantRows
    fieldErrors = actionData.fieldErrors
  }

  const [optionRows, setOptionRows] = useState<OptionRow[]>(savedOptionRows)
  const variantNames = getVariantNames(toProductOptions(optionRows))
  const hasVariants = variantNames.length > 0
  const hasErrors = Object.keys(fieldErrors).length > 0

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:py-8">
      <Link
        to="/admin/products"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to products
      </Link>
      <PageHeader
        title="Add product"
        description="Add a product to any shop, with every size, colour or other variant it comes in. It goes live as soon as you save."
        className="mt-2"
      />

      {hasErrors && (
        <p
          role="alert"
          className="mt-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted fields and save again.
        </p>
      )}

      <Form
        method="post"
        encType="multipart/form-data"
        noValidate
        className="mt-6 flex flex-col gap-4"
      >
        <FormSection
          id="details"
          title="Product details"
          description="Shoppers see these on the product page."
        >
          <SelectField
            name="vendorId"
            label="Shop"
            placeholder="Choose a shop"
            defaultValue={vendorId}
            items={loaderData.shopOptions}
            error={fieldErrors.vendorId}
          />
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
                fieldErrors.description
                  ? "product-description-error"
                  : undefined
              }
              className="min-h-24 px-3 text-base md:text-sm"
            />
            <FieldError id="product-description-error" className="text-sm">
              {fieldErrors.description}
            </FieldError>
          </Field>
          <div className="sm:max-w-xs">
            <SelectField
              name="categorySlug"
              label="Category"
              placeholder="Choose a category"
              defaultValue={values.categorySlug}
              items={categoryOptions}
              error={fieldErrors.categorySlug}
            />
          </div>
        </FormSection>

        <FormSection
          id="images"
          title="Images"
          description={`Add up to ${maxImageCount} JPG, PNG or WebP images, 5 MB each. The main image shows on product cards.`}
        >
          <ImageUploader error={fieldErrors.images} />
        </FormSection>

        <FormSection
          id="options"
          title="Options"
          description="Add options such as Size or Colour, with values separated by commas. Leave this empty if the product comes in one version."
        >
          <OptionEditor
            optionRows={optionRows}
            fieldErrors={fieldErrors}
            onChange={setOptionRows}
          />
        </FormSection>

        <FormSection
          id="pricing"
          title="Price and stock"
          description={
            hasVariants
              ? "Set a price and stock for every variant. The store shows the lowest price on product cards."
              : "One price and stock count for the whole product."
          }
        >
          {hasVariants ? (
            <>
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
            </>
          ) : (
            <div className="grid gap-5 sm:grid-cols-3">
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
        </FormSection>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to="/admin/products"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              buttonSizeStyle
            )}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSaving} className={buttonSizeStyle}>
            {isSaving ? "Adding..." : "Add product"}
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
        to="/admin/products"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to products
      </Link>
    </div>
  )
}
