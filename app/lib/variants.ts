import type { Product } from "~/lib/types"

function findVariant(product: Product, variantName: string) {
  return product.variants.find((variant) => variant.name === variantName)
}

export function getVariantPrice(product: Product, variantName: string) {
  const variant = findVariant(product, variantName)
  if (variant) {
    return variant.price
  }
  return product.price
}

export function getVariantStock(product: Product, variantName: string) {
  const variant = findVariant(product, variantName)
  if (variant) {
    return variant.stock
  }
  return product.stock
}
