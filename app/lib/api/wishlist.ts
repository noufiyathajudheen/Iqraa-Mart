import { queryOptions } from "@tanstack/react-query"

import { apiRequest, readList, toNumber } from "~/lib/api/client"
import type { ApiWishlistItem } from "~/lib/api/types"
import type { ProductCardData } from "~/lib/product-listing"
import { toDisplayName } from "~/lib/utils"

export async function getWishlist() {
  const body = await apiRequest<
    ApiWishlistItem[] | { results: ApiWishlistItem[] }
  >("/customer/wishlist/")
  return readList(body)
}

export function addToWishlist(productId: string) {
  return apiRequest<{ message: string }>("/customer/wishlist/", {
    method: "POST",
    body: { product_id: productId },
  })
}

export function removeFromWishlist(productId: string) {
  return apiRequest<null>(`/customer/wishlist/${productId}/`, {
    method: "DELETE",
  })
}

export const wishlistQuery = queryOptions({
  queryKey: ["wishlist"],
  queryFn: getWishlist,
})

export function toWishlistCardData(item: ApiWishlistItem) {
  const cardData: ProductCardData = {
    id: item.product_id,
    slug: item.product_slug,
    name: toDisplayName(item.product_name),
    imageUrl: item.image ?? "",
    price: toNumber(item.min_price),
    maxPrice: toNumber(item.max_price),
    compareAtPrice: toNumber(item.compare_at_price),
    hasStock: item.has_stock,
    rating: item.rating ?? 0,
    reviewCount: item.review_count,
    vendorName: "",
  }
  return cardData
}
