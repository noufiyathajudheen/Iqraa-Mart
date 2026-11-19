import type {
  AdminStats,
  CategorySales,
  MonthlySales,
  VendorMonthlySales,
  VendorStats,
} from "~/lib/types"

export const vendorStatsList: VendorStats[] = [
  {
    vendorId: "v1",
    totalSales: 1528902,
    orderCount: 512,
    productCount: 3,
    averageRating: 4.6,
    pendingPayout: 356270,
  },
  {
    vendorId: "v2",
    totalSales: 2183730,
    orderCount: 701,
    productCount: 3,
    averageRating: 4.5,
    pendingPayout: 177662,
  },
  {
    vendorId: "v3",
    totalSales: 1243402,
    orderCount: 433,
    productCount: 3,
    averageRating: 4.4,
    pendingPayout: 135307,
  },
  {
    vendorId: "v4",
    totalSales: 723793,
    orderCount: 268,
    productCount: 2,
    averageRating: 4.7,
    pendingPayout: 75148,
  },
  {
    vendorId: "v5",
    totalSales: 507620,
    orderCount: 297,
    productCount: 2,
    averageRating: 4.4,
    pendingPayout: 61657,
  },
]

export const vendorSalesByMonth: VendorMonthlySales[] = [
  { vendorId: "v1", month: "2026-06", sales: 200063, orders: 66 },
  { vendorId: "v1", month: "2026-07", sales: 222930, orders: 74 },
  { vendorId: "v1", month: "2026-08", sales: 258981, orders: 86 },
  { vendorId: "v1", month: "2026-09", sales: 247348, orders: 81 },
  { vendorId: "v1", month: "2026-10", sales: 287740, orders: 95 },
  { vendorId: "v1", month: "2026-11", sales: 108116, orders: 36 },
]

export const adminStats: AdminStats = {
  totalSales: 6187447,
  commissionEarned: 610091,
  orderCount: 1984,
  customerCount: 1248,
  vendorCount: 6,
  pendingVendorCount: 1,
}

export const platformSalesByMonth: MonthlySales[] = [
  { month: "2026-06", sales: 849962, orders: 281 },
  { month: "2026-07", sales: 944557, orders: 305 },
  { month: "2026-08", sales: 1071177, orders: 344 },
  { month: "2026-09", sales: 1030055, orders: 331 },
  { month: "2026-10", sales: 1188626, orders: 389 },
  { month: "2026-11", sales: 449084, orders: 146 },
]

export const salesByCategory: CategorySales[] = [
  { categorySlug: "electronics", sales: 1918163 },
  { categorySlug: "fashion", sales: 1326369 },
  { categorySlug: "home-kitchen", sales: 1123837 },
  { categorySlug: "beauty-health", sales: 638312 },
  { categorySlug: "toys-games", sales: 526780 },
]
