import { couponList } from "~/lib/mock-data/coupons"
import { findProductById } from "~/lib/mock-data/products"
import type { CartItem, CheckoutOption, Coupon, Product } from "~/lib/types"
import { formatPrice } from "~/lib/utils"
import { getVariantPrice } from "~/lib/variants"

export function readVariant(product: Product, formData: FormData) {
  const chosenValues: string[] = []
  for (const option of product.options) {
    const value = String(formData.get(option.name) ?? "")
    if (!option.values.includes(value)) {
      return {
        variant: "",
        error: `Choose a ${option.name.toLowerCase()} first.`,
      }
    }
    chosenValues.push(value)
  }
  return { variant: chosenValues.join(" / "), error: null }
}

export const freeShippingMinimum = 999
export const standardShippingFee = 79

export function getShippingFee(subtotal: number) {
  if (subtotal === 0 || subtotal >= freeShippingMinimum) {
    return 0
  }
  return standardShippingFee
}

export function getCartSubtotal(cartItems: CartItem[]) {
  let subtotal = 0
  for (const item of cartItems) {
    const product = findProductById(item.productId)
    if (product) {
      subtotal += getVariantPrice(product, item.variant ?? "") * item.quantity
    }
  }
  return subtotal
}

export function findCoupon(code: string) {
  const cleanCode = code.trim().toUpperCase()
  return couponList.find((coupon) => coupon.code === cleanCode)
}

export function getCouponError(coupon: Coupon | undefined, subtotal: number) {
  if (!coupon) {
    return "This coupon code doesn't exist. Check the spelling and try again."
  }

  const today = new Date().toISOString().slice(0, 10)
  if (!coupon.isActive || coupon.expiresOn < today) {
    return `${coupon.code} has expired.`
  }

  if (subtotal < coupon.minOrderTotal) {
    const amountNeeded = formatPrice(coupon.minOrderTotal - subtotal)
    return `Add ${amountNeeded} more to use ${coupon.code}.`
  }

  return null
}

export function getCouponDiscount(coupon: Coupon, subtotal: number) {
  if (coupon.type === "percent") {
    return Math.round((subtotal * coupon.value) / 100)
  }
  return Math.min(coupon.value, subtotal)
}

export const expressDeliveryFee = 149

export const deliveryOptionList: CheckoutOption[] = [
  {
    id: "standard",
    name: "Standard delivery",
    description: `Arrives in 4 to 6 business days. Free on orders over ${formatPrice(freeShippingMinimum)}.`,
  },
  {
    id: "express",
    name: "Express delivery",
    description: "Arrives in 1 to 2 business days.",
  },
]

export const paymentOptionList: CheckoutOption[] = [
  {
    id: "card",
    name: "Credit or debit card",
    description: "Visa, Mastercard and RuPay.",
  },
  {
    id: "upi",
    name: "UPI",
    description: "Pay with any UPI app.",
  },
  {
    id: "cod",
    name: "Cash on delivery",
    description: "Pay when your order arrives.",
  },
]

export function getDeliveryFee(deliveryMethod: string, subtotal: number) {
  if (deliveryMethod === "express") {
    return expressDeliveryFee
  }
  return getShippingFee(subtotal)
}

export function getPaymentMethodName(paymentMethod: string) {
  const option = paymentOptionList.find((item) => item.id === paymentMethod)
  if (!option) {
    return "Unknown"
  }
  return option.name
}
