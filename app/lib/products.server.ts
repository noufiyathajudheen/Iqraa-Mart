import { data } from "react-router"

import { productList } from "~/lib/mock-data/products"

export function getApprovedProducts() {
  return productList.filter((product) => product.status === "approved")
}

export function findVendorProduct(productId: string, vendorId: string | null) {
  const product = productList.find(
    (product) => product.id === productId && product.vendorId === vendorId
  )
  if (!product) {
    throw data("Product not found", { status: 404 })
  }
  return product
}
