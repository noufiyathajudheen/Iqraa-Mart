export const lowStockLimit = 5

export type StockStatus = "in-stock" | "low-stock" | "out-of-stock"

export const stockOptions = [
  { label: "All stock levels", value: "all" },
  { label: "In stock", value: "in-stock" },
  { label: "Low stock", value: "low-stock" },
  { label: "Out of stock", value: "out-of-stock" },
]

export function getStockStatus(stock: number): StockStatus {
  if (stock === 0) {
    return "out-of-stock"
  }
  if (stock <= lowStockLimit) {
    return "low-stock"
  }
  return "in-stock"
}
