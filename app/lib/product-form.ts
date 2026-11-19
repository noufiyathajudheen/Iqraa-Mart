import { categoryList } from "~/lib/mock-data/categories"
import type { Product } from "~/lib/types"

export type ProductFormValues = {
  name: string
  description: string
  categorySlug: string
  price: string
  oldPrice: string
  stock: string
  imageUrl: string
}

export type ProductFieldErrors = Record<string, string>

export const emptyProductValues: ProductFormValues = {
  name: "",
  description: "",
  categorySlug: "",
  price: "",
  oldPrice: "",
  stock: "",
  imageUrl: "",
}

const maxPrice = 1000000
export const maxStock = 9999

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

export function readProductForm(formData: FormData) {
  const values: ProductFormValues = {
    name: readText(formData, "name"),
    description: readText(formData, "description"),
    categorySlug: readText(formData, "categorySlug"),
    price: readText(formData, "price"),
    oldPrice: readText(formData, "oldPrice"),
    stock: readText(formData, "stock"),
    imageUrl: readText(formData, "imageUrl"),
  }
  return values
}

export function toProductFormValues(product: Product) {
  const values: ProductFormValues = {
    name: product.name,
    description: product.description,
    categorySlug: product.categorySlug,
    price: String(product.price),
    oldPrice: product.oldPrice ? String(product.oldPrice) : "",
    stock: String(product.stock),
    imageUrl: product.imageUrl,
  }
  return values
}

function isWholeNumber(value: string) {
  return /^\d+$/.test(value)
}

export function getStockError(stock: string) {
  if (!isWholeNumber(stock)) {
    return "Enter stock as a whole number, like 12."
  }
  if (Number(stock) > maxStock) {
    return `Stock can't be more than ${maxStock}.`
  }
  return null
}

function isValidImageUrl(imageUrl: string) {
  try {
    const url = new URL(imageUrl)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

export function getProductErrors(values: ProductFormValues) {
  const fieldErrors: ProductFieldErrors = {}

  if (values.name.length < 2) {
    fieldErrors.name = "Enter a product name, at least 2 characters."
  } else if (values.name.length > 80) {
    fieldErrors.name = "Keep the name under 80 characters."
  }

  if (values.description.length < 10) {
    fieldErrors.description = "Describe the product in at least 10 characters."
  } else if (values.description.length > 500) {
    fieldErrors.description = "Keep the description under 500 characters."
  }

  const isKnownCategory = categoryList.some(
    (category) => category.slug === values.categorySlug
  )
  if (!isKnownCategory) {
    fieldErrors.categorySlug = "Choose a category."
  }

  if (!isWholeNumber(values.price) || Number(values.price) < 1) {
    fieldErrors.price = "Enter a price in whole rupees, like 499."
  } else if (Number(values.price) > maxPrice) {
    fieldErrors.price = "Price can't be more than ₹10,00,000."
  }

  if (values.oldPrice !== "") {
    if (!isWholeNumber(values.oldPrice)) {
      fieldErrors.oldPrice = "Enter the original price in whole rupees."
    } else if (Number(values.oldPrice) <= Number(values.price)) {
      fieldErrors.oldPrice = "The original price must be higher than the price."
    } else if (Number(values.oldPrice) > maxPrice) {
      fieldErrors.oldPrice = "Price can't be more than ₹10,00,000."
    }
  }

  const stockError = getStockError(values.stock)
  if (stockError) {
    fieldErrors.stock = stockError
  }

  if (values.imageUrl.length > 500) {
    fieldErrors.imageUrl = "Keep the link under 500 characters."
  } else if (!isValidImageUrl(values.imageUrl)) {
    fieldErrors.imageUrl = "Enter a full image link that starts with https://"
  }

  return fieldErrors
}

export function makeSlug(name: string, takenSlugs: string[]) {
  let baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  if (baseSlug === "") {
    baseSlug = "product"
  }

  let slug = baseSlug
  let number = 2
  while (takenSlugs.includes(slug)) {
    slug = `${baseSlug}-${number}`
    number += 1
  }
  return slug
}
