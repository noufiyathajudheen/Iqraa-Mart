import { queryOptions } from "@tanstack/react-query"

import { apiRequest } from "~/lib/api/client"
import type {
  ApiCheckoutSummary,
  ApiCouponResult,
  ApiDeliveryOption,
  DeliveryMethod,
} from "~/lib/api/types"

export function applyCoupon(code: string) {
  return apiRequest<ApiCouponResult>("/checkout/apply-coupon/", {
    method: "POST",
    body: { code },
  })
}

export function removeCoupon() {
  return apiRequest<{ detail: string }>("/checkout/apply-coupon/", {
    method: "DELETE",
  })
}

export function getDeliveryOptions() {
  return apiRequest<ApiDeliveryOption[]>("/checkout/delivery-options/")
}

export type CheckoutInput = {
  addressId: string
  deliveryMethod: DeliveryMethod
  couponCode: string
}

export function validateCheckout(input: CheckoutInput) {
  const body: {
    shipping_address_id: string
    delivery_method: DeliveryMethod
    coupon_code?: string
  } = {
    shipping_address_id: input.addressId,
    delivery_method: input.deliveryMethod,
  }
  if (input.couponCode) {
    body.coupon_code = input.couponCode
  }
  return apiRequest<ApiCheckoutSummary>("/checkout/validate/", {
    method: "POST",
    body,
    acceptErrorBody: (errorBody) =>
      typeof errorBody === "object" &&
      errorBody !== null &&
      "is_valid" in errorBody,
  })
}

export const deliveryOptionListQuery = queryOptions({
  queryKey: ["delivery-options"],
  queryFn: getDeliveryOptions,
  staleTime: 0,
})

export function checkoutSummaryQuery(input: CheckoutInput) {
  return queryOptions({
    queryKey: ["checkout-summary", input],
    queryFn: () => validateCheckout(input),
    enabled: input.addressId !== "",
    staleTime: 0,
  })
}
