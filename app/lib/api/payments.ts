import { apiRequest } from "~/lib/api/client"
import type {
  ApiPaymentVerified,
  ApiRazorpayOrder,
  RazorpayVerifyInput,
} from "~/lib/api/types"

export function createRazorpayOrder(orderReference: string) {
  return apiRequest<ApiRazorpayOrder>("/payments/razorpay/create-order/", {
    method: "POST",
    body: { order_reference: orderReference },
  })
}

export function verifyRazorpayPayment(input: RazorpayVerifyInput) {
  return apiRequest<ApiPaymentVerified>("/payments/razorpay/verify/", {
    method: "POST",
    body: input,
  })
}
