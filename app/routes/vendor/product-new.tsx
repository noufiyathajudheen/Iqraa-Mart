import { ArrowLeftIcon } from "lucide-react"
import { data, Link, redirect } from "react-router"

import { ProductForm } from "~/components/shared/product-form"
import { productList } from "~/lib/mock-data/products"
import {
  emptyProductValues,
  getProductErrors,
  makeSlug,
  readProductForm,
} from "~/lib/product-form"
import { requireDemoRole } from "~/lib/session.server"
import type { Product } from "~/lib/types"
import type { Route } from "./+types/product-new"

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "vendor")
  return null
}

export async function action({ request }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  if (!demoUser.vendorId) {
    throw data("Shop not found", { status: 404 })
  }

  const formData = await request.formData()
  const values = readProductForm(formData)
  const fieldErrors = getProductErrors(values)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  const takenSlugs = productList.map((product) => product.slug)
  const today = new Date().toISOString().slice(0, 10)

  const newProduct: Product = {
    id: crypto.randomUUID(),
    slug: makeSlug(values.name, takenSlugs),
    name: values.name,
    description: values.description,
    imageUrl: values.imageUrl,
    extraImageUrls: [],
    options: [],
    isFeatured: false,
    price: Number(values.price),
    oldPrice: values.oldPrice ? Number(values.oldPrice) : null,
    categorySlug: values.categorySlug,
    vendorId: demoUser.vendorId,
    stock: Number(values.stock),
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    addedOn: today,
    status: "pending",
  }
  productList.push(newProduct)

  return redirect("/vendor/products?saved=added")
}

export function meta() {
  return [{ title: "Add product | Iqraa Mart" }]
}

export default function NewProduct({ actionData }: Route.ComponentProps) {
  const values = actionData ? actionData.values : emptyProductValues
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
      <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
        Add product
      </h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        New products show in your store as soon as you save them.
      </p>
      <ProductForm
        title="Product details"
        values={values}
        fieldErrors={fieldErrors}
        submitLabel="Add product"
        cancelLink="/vendor/products"
      />
    </div>
  )
}
