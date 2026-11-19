import type { Coupon } from "~/lib/types"

export const couponList: Coupon[] = [
  {
    code: "WELCOME10",
    description: "10% off orders over ₹999",
    type: "percent",
    value: 10,
    minOrderTotal: 999,
    expiresOn: "2026-12-31",
    isActive: true,
  },
  {
    code: "SAVE200",
    description: "₹200 off orders over ₹1,499",
    type: "fixed",
    value: 200,
    minOrderTotal: 1499,
    expiresOn: "2026-12-31",
    isActive: true,
  },
  {
    code: "FALL15",
    description: "15% off orders over ₹2,499",
    type: "percent",
    value: 15,
    minOrderTotal: 2499,
    expiresOn: "2026-10-31",
    isActive: false,
  },
]
