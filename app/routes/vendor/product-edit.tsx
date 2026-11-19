import { ArrowLeftIcon } from "lucide-react"
import { data, isRouteErrorResponse, Link, redirect } from "react-router"

import { ProductForm } from "~/components/shared/product-form"
import { buttonVariants } from "~/components/ui/button"
import {
  getProductErrors,
  readProductForm,
  toProductFormValues,
} from "~/lib/product-form"
import { findVendorProduct } from "~/lib/products.server"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/product-edit"

export async function loader({ request, params }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const product = findVendorProduct(params.productId, demoUser.vendorId)
  return {
    productName: product.name,
    values: toProductFormValues(product),
  }
}

export async function action({ request, params }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const product = findVendorProduct(params.productId, demoUser.vendorId)

  const formData = await request.formData()
  const values = readProductForm(formData)
  const fieldErrors = getProductErrors(values)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  product.name = values.name
  product.description = values.description
  product.categorySlug = values.categorySlug
  product.price = Number(values.price)
  product.oldPrice = values.oldPrice ? Number(values.oldPrice) : null
  product.stock = Number(values.stock)
  product.imageUrl = values.imageUrl

  return redirect("/vendor/products?saved=updated")
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Product not found | Iqraa Mart" }]
  }
  return [{ title: `Edit ${loaderData.productName} | Iqraa Mart` }]
}

export default function EditProduct({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const values = actionData ? actionData.values : loaderData.values
  const fieldErrors = actionData ? actionData.fieldErrors : {}

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:py-8">
      <Link
        to="/vendor/products"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to products
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight break-words md:text-3xl">
        Edit {loaderData.productName}
      </h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        Changes show in your store as soon as you save them.
      </p>
      <ProductForm
        title="Product details"
        values={values}
        fieldErrors={fieldErrors}
        submitLabel="Save changes"
        cancelLink="/vendor/products"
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
          ? "This product doesn't exist or isn't part of your store."
          : "Please refresh the page or try again in a moment."}
      </p>
      <Link
        to="/vendor/products"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to products
      </Link>
    </div>
  )
}
