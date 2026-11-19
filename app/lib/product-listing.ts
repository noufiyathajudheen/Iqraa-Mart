export const sortOptions = [
  { label: "Featured", value: "featured" },
  { label: "Best selling", value: "best-selling" },
  { label: "Newest", value: "newest" },
  { label: "Price: low to high", value: "price-asc" },
  { label: "Price: high to low", value: "price-desc" },
  { label: "Top rated", value: "rating" },
]

export const productsPerPage = 8

export type ProductCardData = {
  id: string
  slug: string
  name: string
  imageUrl: string
  price: number
  oldPrice: number | null
  percentOff: number
  stock: number
  rating: number
  reviewCount: number
  hasOptions: boolean
  vendorName: string
  categoryName: string
}

export type FilterChoice = {
  value: string
  label: string
  count: number
}

export type ProductListing = {
  products: ProductCardData[]
  totalCount: number
  page: number
  pageCount: number
  categoryChoices: FilterChoice[]
  shopChoices: FilterChoice[]
}
