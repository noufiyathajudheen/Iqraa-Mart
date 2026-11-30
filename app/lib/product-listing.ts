export const sortOptions = [
  { label: "Featured", value: "featured" },
  { label: "Best selling", value: "-sold_count" },
  { label: "Newest", value: "-created_at" },
  { label: "Price: low to high", value: "min_price" },
  { label: "Price: high to low", value: "-min_price" },
  { label: "Top rated", value: "-rating" },
]

export type ProductCardData = {
  id: string
  slug: string
  name: string
  imageUrl: string
  price: number
  maxPrice: number
  compareAtPrice: number
  hasStock: boolean
  rating: number
  reviewCount: number
  vendorName: string
}

export type FilterChoice = {
  value: string
  label: string
  count?: number
}
