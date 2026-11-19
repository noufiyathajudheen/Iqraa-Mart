import { data } from "react-router"

import { categoryList } from "~/lib/mock-data/categories"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import {
  productsPerPage,
  sortOptions,
  type FilterChoice,
  type ProductCardData,
  type ProductListing,
} from "~/lib/product-listing"
import type { Product } from "~/lib/types"

export function getPercentOff(product: Product) {
  if (!product.oldPrice) {
    return 0
  }
  return Math.round(
    ((product.oldPrice - product.price) / product.oldPrice) * 100
  )
}

export function toProductCardData(product: Product): ProductCardData {
  const vendor = vendorList.find((item) => item.id === product.vendorId)
  const category = categoryList.find(
    (item) => item.slug === product.categorySlug
  )

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    imageUrl: product.imageUrl,
    price: product.price,
    oldPrice: product.oldPrice,
    percentOff: getPercentOff(product),
    stock: product.stock,
    rating: product.rating,
    reviewCount: product.reviewCount,
    hasOptions: product.options.length > 0,
    vendorName: vendor ? vendor.name : "",
    categoryName: category ? category.name : "",
  }
}

function getVendorSlug(product: Product) {
  const vendor = vendorList.find((item) => item.id === product.vendorId)
  return vendor ? vendor.slug : ""
}

function matchesSearch(product: Product, searchText: string) {
  if (searchText === "") {
    return true
  }
  const vendor = vendorList.find((item) => item.id === product.vendorId)
  const category = categoryList.find(
    (item) => item.slug === product.categorySlug
  )
  const searchableText = [
    product.name,
    product.description,
    vendor ? vendor.name : "",
    category ? category.name : "",
  ]
    .join(" ")
    .toLowerCase()
  return searchableText.includes(searchText)
}

function readPrice(value: string | null) {
  if (value === null || value.trim() === "") {
    return null
  }
  const price = Number(value)
  if (Number.isNaN(price) || price < 0) {
    return null
  }
  return price
}

function sortProducts(products: Product[], sort: string) {
  const sortedProducts = [...products]

  if (sort === "best-selling") {
    sortedProducts.sort((first, second) => second.soldCount - first.soldCount)
  } else if (sort === "newest") {
    sortedProducts.sort((first, second) =>
      second.addedOn.localeCompare(first.addedOn)
    )
  } else if (sort === "price-asc") {
    sortedProducts.sort((first, second) => first.price - second.price)
  } else if (sort === "price-desc") {
    sortedProducts.sort((first, second) => second.price - first.price)
  } else if (sort === "rating") {
    sortedProducts.sort((first, second) => second.rating - first.rating)
  } else {
    sortedProducts.sort((first, second) => {
      if (first.isFeatured !== second.isFeatured) {
        return first.isFeatured ? -1 : 1
      }
      return second.soldCount - first.soldCount
    })
  }

  return sortedProducts
}

function countChoices(
  products: Product[],
  choices: { value: string; label: string }[],
  getValue: (product: Product) => string
): FilterChoice[] {
  const result: FilterChoice[] = []
  for (const choice of choices) {
    const count = products.filter(
      (product) => getValue(product) === choice.value
    ).length
    if (count > 0) {
      result.push({ ...choice, count })
    }
  }
  return result
}

type ListingOptions = {
  categorySlug?: string
  vendorId?: string
}

export function getProductListing(
  searchParams: URLSearchParams,
  options: ListingOptions = {}
): ProductListing {
  const searchText = (searchParams.get("q") ?? "").trim().toLowerCase()
  const selectedCategories = searchParams.getAll("category")
  const selectedShops = searchParams.getAll("shop")
  const minPrice = readPrice(searchParams.get("minPrice"))
  const maxPrice = readPrice(searchParams.get("maxPrice"))
  const isOnSaleOnly = searchParams.get("onSale") === "on"
  const isInStockOnly = searchParams.get("inStock") === "on"

  let sort = searchParams.get("sort") ?? "featured"
  const isKnownSort = sortOptions.some((option) => option.value === sort)
  if (!isKnownSort) {
    sort = "featured"
  }

  const baseProducts = getApprovedProducts().filter((product) => {
    if (options.categorySlug && product.categorySlug !== options.categorySlug) {
      return false
    }
    if (options.vendorId && product.vendorId !== options.vendorId) {
      return false
    }
    return matchesSearch(product, searchText)
  })

  const filteredProducts = baseProducts.filter((product) => {
    if (
      !options.categorySlug &&
      selectedCategories.length > 0 &&
      !selectedCategories.includes(product.categorySlug)
    ) {
      return false
    }
    if (
      !options.vendorId &&
      selectedShops.length > 0 &&
      !selectedShops.includes(getVendorSlug(product))
    ) {
      return false
    }
    if (minPrice !== null && product.price < minPrice) {
      return false
    }
    if (maxPrice !== null && product.price > maxPrice) {
      return false
    }
    if (isOnSaleOnly && product.oldPrice === null) {
      return false
    }
    if (isInStockOnly && product.stock === 0) {
      return false
    }
    return true
  })

  const sortedProducts = sortProducts(filteredProducts, sort)
  const totalCount = sortedProducts.length
  const pageCount = Math.max(1, Math.ceil(totalCount / productsPerPage))

  let page = Number(searchParams.get("page") ?? 1)
  if (!Number.isInteger(page) || page < 1) {
    page = 1
  }
  if (page > pageCount) {
    page = pageCount
  }

  const start = (page - 1) * productsPerPage
  const pageProducts = sortedProducts.slice(start, start + productsPerPage)

  const categoryChoices = countChoices(
    baseProducts,
    categoryList.map((category) => ({
      value: category.slug,
      label: category.name,
    })),
    (product) => product.categorySlug
  )

  let shopChoices: FilterChoice[] = []
  if (!options.vendorId) {
    shopChoices = countChoices(
      baseProducts,
      vendorList.map((vendor) => ({ value: vendor.slug, label: vendor.name })),
      getVendorSlug
    )
  }

  return {
    products: pageProducts.map(toProductCardData),
    totalCount,
    page,
    pageCount,
    categoryChoices,
    shopChoices,
  }
}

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
