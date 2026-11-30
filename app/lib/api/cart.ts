import { queryOptions } from "@tanstack/react-query"

import { apiRequest } from "~/lib/api/client"
import type { ApiCart } from "~/lib/api/types"

export function getCart() {
  return apiRequest<ApiCart>("/cart/")
}

export function addCartItem(variantId: string, quantity: number) {
  return apiRequest<ApiCart>("/cart/items/", {
    method: "POST",
    body: { variant_id: variantId, quantity },
  })
}

export function updateCartItem(variantId: string, quantity: number) {
  return apiRequest<ApiCart>(`/cart/items/${variantId}/`, {
    method: "PATCH",
    body: { quantity },
  })
}

export function removeCartItem(variantId: string) {
  return apiRequest<null>(`/cart/items/${variantId}/`, { method: "DELETE" })
}

export const cartQuery = queryOptions({
  queryKey: ["cart"],
  queryFn: getCart,
})
