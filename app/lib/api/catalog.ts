import { queryOptions } from "@tanstack/react-query"

import { apiRequest, readList, toNumber } from "~/lib/api/client"
import type {
  ApiBrand,
  ApiCategory,
  ApiCoupon,
  ApiFacet,
  ApiProductDetail,
  ApiProductPage,
  ApiProductSummary,
  ApiReviewList,
  ApiSeller,
  ReviewInput,
} from "~/lib/api/types"
import {
  sortOptions,
  type FilterChoice,
  type ProductCardData,
} from "~/lib/product-listing"
import { formatPrice, toDisplayName } from "~/lib/utils"

export type ProductFilters = {
  search: string
  categoryList: string[]
  sellerList: string[]
  brand: string
  onSale: boolean
  inStock: boolean
  featured: boolean
  minPrice: string
  maxPrice: string
  ordering: string
  page: number
  pageSize: number
}

export const defaultOrdering = "featured"
export const defaultPageSize = 8

export function readProductFilters(searchParams: URLSearchParams) {
  const page = Number(searchParams.get("page") ?? 1)
  let ordering = searchParams.get("sort") ?? defaultOrdering
  const isKnownSort = sortOptions.some((option) => option.value === ordering)
  if (!isKnownSort) {
    ordering = defaultOrdering
  }
  const categoryList = searchParams
    .getAll("category")
    .filter((slug) => slug !== "" && slug !== "all")

  const filters: ProductFilters = {
    search: (searchParams.get("q") ?? "").trim(),
    categoryList,
    sellerList: searchParams.getAll("seller").filter((slug) => slug !== ""),
    brand: searchParams.get("brand") ?? "",
    onSale: searchParams.get("onSale") === "on",
    inStock: searchParams.get("inStock") === "on",
    featured: false,
    minPrice: searchParams.get("minPrice") ?? "",
    maxPrice: searchParams.get("maxPrice") ?? "",
    ordering,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: defaultPageSize,
  }
  return filters
}

function toApiQuery(filters: ProductFilters) {
  const params = new URLSearchParams()
  if (filters.search) {
    params.set("search", filters.search)
  }
  for (const slug of filters.categoryList) {
    params.append("category", slug)
  }
  for (const slug of filters.sellerList) {
    params.append("seller", slug)
  }
  if (filters.brand) {
    params.set("brand", filters.brand)
  }
  if (filters.onSale) {
    params.set("on_sale", "true")
  }
  if (filters.inStock) {
    params.set("in_stock", "true")
  }
  if (filters.featured) {
    params.set("featured", "true")
  }
  if (filters.minPrice) {
    params.set("min_price", filters.minPrice)
  }
  if (filters.maxPrice) {
    params.set("max_price", filters.maxPrice)
  }
  params.set("ordering", filters.ordering)
  if (filters.page > 1) {
    params.set("page", String(filters.page))
  }
  params.set("page_size", String(filters.pageSize))
  return params.toString()
}

export function getProducts(filters: ProductFilters) {
  return apiRequest<ApiProductPage>(`/catalog/products/?${toApiQuery(filters)}`)
}

export function getProduct(slug: string) {
  return apiRequest<ApiProductDetail>(`/catalog/products/${slug}/`)
}

export function getRelatedProducts(slug: string) {
  return apiRequest<ApiProductSummary[]>(`/catalog/products/${slug}/related/`)
}

export function getCategories() {
  return apiRequest<ApiCategory[]>("/catalog/categories/")
}

export function getCategory(slug: string) {
  return apiRequest<ApiCategory>(`/catalog/categories/${slug}/`)
}

export function getBrands() {
  return apiRequest<ApiBrand[]>("/catalog/brands/")
}

export async function getSellers(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : ""
  const body = await apiRequest<ApiSeller[] | { results: ApiSeller[] }>(
    `/catalog/sellers/${query}`
  )
  return readList(body)
}

export function getSeller(storeSlug: string) {
  return apiRequest<ApiSeller>(`/catalog/sellers/${storeSlug}/`)
}

export function getCoupons() {
  return apiRequest<ApiCoupon[]>("/catalog/coupons/")
}

export function getProductReviews(slug: string, page = 1) {
  const query = page > 1 ? `?page=${page}` : ""
  return apiRequest<ApiReviewList>(`/catalog/products/${slug}/reviews/${query}`)
}

export function createProductReview(slug: string, input: ReviewInput) {
  return apiRequest<{ message: string }>(`/catalog/products/${slug}/reviews/`, {
    method: "POST",
    body: input,
  })
}

export function productListQuery(filters: ProductFilters) {
  return queryOptions({
    queryKey: ["products", filters],
    queryFn: () => getProducts(filters),
  })
}

export function productQuery(slug: string) {
  return queryOptions({
    queryKey: ["product", slug],
    queryFn: () => getProduct(slug),
  })
}

export function relatedProductsQuery(slug: string) {
  return queryOptions({
    queryKey: ["product", slug, "related"],
    queryFn: () => getRelatedProducts(slug),
  })
}

export function productReviewsQuery(slug: string, page = 1) {
  return queryOptions({
    queryKey: ["product", slug, "reviews", page],
    queryFn: () => getProductReviews(slug, page),
  })
}

export const categoryListQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: getCategories,
})

export function categoryQuery(slug: string) {
  return queryOptions({
    queryKey: ["category", slug],
    queryFn: () => getCategory(slug),
  })
}

export const brandListQuery = queryOptions({
  queryKey: ["brands"],
  queryFn: getBrands,
})

export function sellerListQuery(search = "") {
  return queryOptions({
    queryKey: ["sellers", search],
    queryFn: () => getSellers(search),
  })
}

export function sellerQuery(storeSlug: string) {
  return queryOptions({
    queryKey: ["seller", storeSlug],
    queryFn: () => getSeller(storeSlug),
  })
}

export const couponListQuery = queryOptions({
  queryKey: ["coupons"],
  queryFn: getCoupons,
})

export function describeCouponLimit(coupon: ApiCoupon) {
  const limit = toNumber(coupon.max_discount)
  if (coupon.discount_type !== "PERCENTAGE" || limit === 0) {
    return ""
  }
  return `Up to ${formatPrice(limit)} off`
}

export function toProductCardData(product: ApiProductSummary) {
  const cardData: ProductCardData = {
    id: product.id,
    slug: product.slug,
    name: toDisplayName(product.name),
    imageUrl: product.primary_image ?? "",
    price: toNumber(product.min_price),
    maxPrice: toNumber(product.max_price),
    compareAtPrice: toNumber(product.compare_at_price),
    hasStock: product.has_stock,
    rating: product.rating ?? 0,
    reviewCount: product.review_count ?? 0,
    vendorName: product.seller.store_name,
  }
  return cardData
}

export function toFacetChoices(facetList: ApiFacet[] | undefined) {
  if (!facetList) {
    return []
  }
  const choiceList: FilterChoice[] = facetList
    .filter((facet) => facet.count > 0)
    .map((facet) => ({
      value: facet.slug,
      label: facet.name,
      count: facet.count,
    }))
  return choiceList
}

export function toBrandChoices(brandList: ApiBrand[]) {
  const choiceList: FilterChoice[] = brandList.map((brand) => ({
    value: brand.slug,
    label: brand.name,
  }))
  return choiceList
}
