import { ArrowLeftIcon } from "lucide-react"
import { data, isRouteErrorResponse, Link, redirect } from "react-router"

import { maxImageCount } from "~/components/shared/image-uploader"
import { ProductForm } from "~/components/shared/product-form"
import { buttonVariants } from "~/components/ui/button"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { readProductForm, toProductFormValues } from "~/lib/product-form"
import { requireDemoRole } from "~/lib/session.server"
import {
  getProductAndVariantErrors,
  getProductPricing,
  toOptionRows,
  toVariantRows,
  readVariantForm,
} from "~/lib/variant-form"
import {
  getImageError,
  readImageChoices,
  saveImages,
} from "~/lib/uploads.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/product-edit"
import { PageHeader } from "~/components/shared/page-header"

function findProduct(productId: string) {
  const product = productList.find((product) => product.id === productId)
  if (!product) {
    throw data("Product not found", { status: 404 })
  }
  return product
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  const product = findProduct(params.productId)
  const shop = vendorList.find((vendor) => vendor.id === product.vendorId)
  return {
    productName: product.name,
    imageUrls: [product.imageUrl, ...product.extraImageUrls],
    shopName: shop ? shop.name : "Unknown shop",
    values: toProductFormValues(product),
    optionRows: toOptionRows(product),
    variantRows: toVariantRows(product),
  }
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const product = findProduct(params.productId)

  const formData = await request.formData()
  const values = readProductForm(formData)
  const variantForm = readVariantForm(formData)
  const fieldErrors = getProductAndVariantErrors(values, variantForm)
  const savedImageUrls = [product.imageUrl, ...product.extraImageUrls]
  const imageChoices = readImageChoices(formData)
  const imageError = getImageError(imageChoices, savedImageUrls, maxImageCount)
  if (imageError) {
    fieldErrors.images = imageError
  }
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  product.name = values.name
  product.description = values.description
  product.categorySlug = values.categorySlug
  const pricing = getProductPricing(values, variantForm)
  product.options = pricing.options
  product.variants = pricing.variants
  product.price = pricing.price
  product.oldPrice = pricing.oldPrice
  product.stock = pricing.stock
  const imageUrls = await saveImages(imageChoices)
  product.imageUrl = imageUrls[0]
  product.extraImageUrls = imageUrls.slice(1)

  return redirect("/admin/products?saved=updated")
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Product not found | Iqraa Mart" }]
  }
  return [{ title: `Edit ${loaderData.productName} | Iqraa Mart` }]
}

export default function AdminEditProduct({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const values = actionData ? actionData.values : loaderData.values
  const fieldErrors = actionData ? actionData.fieldErrors : {}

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
        title={`Edit ${loaderData.productName}`}
        description={`Sold by ${loaderData.shopName}. Changes apply to the store right away.`}
        className="mt-2 mb-6"
      />
      <ProductForm
        title="Product details"
        values={values}
        savedImageUrls={loaderData.imageUrls}
        initialOptionRows={loaderData.optionRows}
        savedVariantRows={loaderData.variantRows}
        fieldErrors={fieldErrors}
        submitLabel="Save changes"
        cancelLink="/admin/products"
      />
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Product not found" : "We couldn't load this product"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "This product doesn't exist or was removed by its shop."
          : "Please refresh the page or try again in a moment."}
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
