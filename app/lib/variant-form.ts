import {
  getProductErrors,
  getStockError,
  type ProductFieldErrors,
  type ProductFormValues,
} from "~/lib/product-form"
import type { Product, ProductOption, ProductVariant } from "~/lib/types"

export const maxOptionCount = 3
const maxVariantCount = 100
const maxPrice = 1000000

export type OptionRow = {
  name: string
  valuesText: string
}

export type VariantRow = {
  name: string
  price: string
  stock: string
}

export type VariantForm = {
  optionRows: OptionRow[]
  variantRows: VariantRow[]
  sentVariantNames: string[]
}

function splitValues(valuesText: string) {
  const valueList: string[] = []
  for (const part of valuesText.split(",")) {
    const value = part.trim()
    if (value !== "" && !valueList.includes(value)) {
      valueList.push(value)
    }
  }
  return valueList
}

export function toProductOptions(optionRows: OptionRow[]) {
  const options: ProductOption[] = []
  for (const row of optionRows) {
    const values = splitValues(row.valuesText)
    if (row.name.trim() !== "" && values.length > 0) {
      options.push({ name: row.name.trim(), values })
    }
  }
  return options
}

export function getVariantNames(options: ProductOption[]) {
  if (options.length === 0) {
    return []
  }

  let variantNames = [""]
  for (const option of options) {
    const nextNames: string[] = []
    for (const name of variantNames) {
      for (const value of option.values) {
        if (name === "") {
          nextNames.push(value)
        } else {
          nextNames.push(`${name} / ${value}`)
        }
      }
    }
    variantNames = nextNames
  }
  return variantNames
}

export function toOptionRows(product: Product) {
  const optionRows: OptionRow[] = product.options.map((option) => ({
    name: option.name,
    valuesText: option.values.join(", "),
  }))
  return optionRows
}

export function toVariantRows(product: Product) {
  const variantNames = getVariantNames(product.options)
  const variantRows: VariantRow[] = variantNames.map((name) => {
    const variant = product.variants.find((item) => item.name === name)
    if (variant) {
      return {
        name,
        price: String(variant.price),
        stock: String(variant.stock),
      }
    }
    return { name, price: String(product.price), stock: "" }
  })
  return variantRows
}

function readAll(formData: FormData, name: string) {
  return formData.getAll(name).map((value) => String(value).trim())
}

export function readVariantForm(formData: FormData) {
  const optionNames = readAll(formData, "optionName")
  const optionValues = readAll(formData, "optionValues")
  const optionRows: OptionRow[] = optionNames.map((name, index) => ({
    name,
    valuesText: optionValues[index] ?? "",
  }))

  const variantNames = getVariantNames(toProductOptions(optionRows))
  const variantPrices = readAll(formData, "variantPrice")
  const variantStocks = readAll(formData, "variantStock")
  const variantRows: VariantRow[] = variantNames.map((name, index) => ({
    name,
    price: variantPrices[index] ?? "",
    stock: variantStocks[index] ?? "",
  }))

  const variantForm: VariantForm = {
    optionRows,
    variantRows,
    sentVariantNames: readAll(formData, "variantName"),
  }
  return variantForm
}

function isWholeNumber(value: string) {
  return /^\d+$/.test(value)
}

function getOptionErrors(optionRows: OptionRow[]) {
  const fieldErrors: ProductFieldErrors = {}
  const usedNames: string[] = []

  optionRows.forEach((row, index) => {
    const name = row.name.trim()
    const values = splitValues(row.valuesText)
    const key = `option-${index}`

    if (name === "") {
      fieldErrors[key] = "Give this option a name, like Size."
    } else if (usedNames.includes(name.toLowerCase())) {
      fieldErrors[key] = "Each option needs a different name."
    } else if (values.length === 0) {
      fieldErrors[key] = "Add at least one value, like S, M, L."
    } else if (`${name}${row.valuesText}`.includes("/")) {
      fieldErrors[key] = "Don't use / in option names or values."
    }
    usedNames.push(name.toLowerCase())
  })

  if (optionRows.length > maxOptionCount) {
    fieldErrors.options = `Use up to ${maxOptionCount} options.`
  }

  return fieldErrors
}

function getVariantRowErrors(variantRows: VariantRow[]) {
  const fieldErrors: ProductFieldErrors = {}

  variantRows.forEach((row, index) => {
    if (!isWholeNumber(row.price) || Number(row.price) < 1) {
      fieldErrors[`variantPrice-${index}`] = "Enter a price in whole rupees."
    } else if (Number(row.price) > maxPrice) {
      fieldErrors[`variantPrice-${index}`] =
        "Price can't be more than ₹10,00,000."
    }

    const stockError = getStockError(row.stock)
    if (stockError) {
      fieldErrors[`variantStock-${index}`] = stockError
    }
  })

  if (variantRows.length > maxVariantCount) {
    fieldErrors.options = `That makes ${variantRows.length} variants. Keep it to ${maxVariantCount} or fewer.`
  }

  return fieldErrors
}

function getHighestPrice(variantRows: VariantRow[]) {
  let highestPrice = 1
  for (const row of variantRows) {
    if (isWholeNumber(row.price) && Number(row.price) > highestPrice) {
      highestPrice = Number(row.price)
    }
  }
  return highestPrice
}

export function getProductAndVariantErrors(
  values: ProductFormValues,
  variantForm: VariantForm
) {
  const { optionRows, variantRows, sentVariantNames } = variantForm
  const hasVariants = variantRows.length > 0

  let valuesToCheck = values
  if (hasVariants) {
    valuesToCheck = {
      ...values,
      price: String(getHighestPrice(variantRows)),
      stock: "0",
    }
  }

  const fieldErrors: ProductFieldErrors = {
    ...getProductErrors(valuesToCheck),
    ...getOptionErrors(optionRows),
  }
  if (hasVariants) {
    delete fieldErrors.price
    delete fieldErrors.stock
    Object.assign(fieldErrors, getVariantRowErrors(variantRows))
  }

  const variantNames = variantRows.map((row) => row.name)
  if (sentVariantNames.join("|") !== variantNames.join("|")) {
    fieldErrors.options = "The variant list changed. Check it and save again."
  }

  return fieldErrors
}

export function getProductPricing(
  values: ProductFormValues,
  variantForm: VariantForm
) {
  const { optionRows, variantRows } = variantForm
  const variants: ProductVariant[] = variantRows.map((row) => ({
    name: row.name,
    price: Number(row.price),
    stock: Number(row.stock),
  }))

  let price = Number(values.price)
  let stock = Number(values.stock)
  if (variants.length > 0) {
    price = variants[0].price
    stock = 0
    for (const variant of variants) {
      price = Math.min(price, variant.price)
      stock += variant.stock
    }
  }

  return {
    options: toProductOptions(optionRows),
    variants,
    price,
    stock,
    oldPrice: values.oldPrice ? Number(values.oldPrice) : null,
  }
}
