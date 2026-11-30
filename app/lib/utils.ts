export { cn } from "cn"

const rupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function formatPrice(price: number) {
  return rupeeFormat.format(price)
}

export function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
}

export function toDisplayName(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export function getSavingPercent(price: number, oldPrice: number) {
  if (oldPrice <= price) {
    return 0
  }
  return Math.round(((oldPrice - price) / oldPrice) * 100)
}
