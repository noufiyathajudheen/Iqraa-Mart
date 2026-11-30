import { queryOptions } from "@tanstack/react-query"

import { apiRequest } from "~/lib/api/client"
import type {
  ApiOrder,
  ApiOrderCancelled,
  ApiOrderCreated,
  ApiOrderSummary,
  ApiReturnCreated,
  DeliveryMethod,
  PagedList,
  PaymentMethod,
} from "~/lib/api/types"

export type CreateOrderInput = {
  shipping_address_id: string
  payment_method: PaymentMethod
  delivery_method: DeliveryMethod
  customer_notes: string
}

export type CancelInput = {
  reason: string
  details: string
}

export type ReturnInput = {
  reason: string
  details: string
  item_ids: string[]
}

export function createOrder(input: CreateOrderInput, idempotencyKey: string) {
  return apiRequest<ApiOrderCreated>("/orders/create/", {
    method: "POST",
    body: input,
    idempotencyKey,
  })
}

export function getOrders(page: number) {
  return apiRequest<PagedList<ApiOrderSummary>>(`/orders/?page=${page}`)
}

export function getOrder(orderReference: string) {
  return apiRequest<ApiOrder>(`/orders/${orderReference}/`)
}

export function cancelOrder(orderReference: string, input: CancelInput) {
  return apiRequest<ApiOrderCancelled>(`/orders/${orderReference}/cancel/`, {
    method: "POST",
    body: input,
  })
}

export function requestReturn(orderReference: string, input: ReturnInput) {
  return apiRequest<ApiReturnCreated>(`/orders/${orderReference}/return/`, {
    method: "POST",
    body: input,
  })
}

export function isOrderPaid(order: ApiOrder) {
  return order.payment_status.toUpperCase() === "PAID"
}

export function isOrderCancelled(order: ApiOrder) {
  return order.status.toUpperCase() === "CANCELLED"
}

export function canPayOrder(order: ApiOrder) {
  const paymentStatus = order.payment_status.toUpperCase()
  return (
    order.payment_method === "ONLINE_RAZORPAY" &&
    (paymentStatus === "PENDING" || paymentStatus === "FAILED") &&
    !isOrderCancelled(order)
  )
}

export function getInvoiceUrl(orderReference: string) {
  return `/api/v1/orders/${orderReference}/invoice/`
}

export function orderListQuery(page: number) {
  return queryOptions({
    queryKey: ["orders", page],
    queryFn: () => getOrders(page),
  })
}

export function orderQuery(orderReference: string) {
  return queryOptions({
    queryKey: ["order", orderReference],
    queryFn: () => getOrder(orderReference),
  })
}
