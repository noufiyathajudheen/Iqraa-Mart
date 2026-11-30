import { StoreIcon } from "lucide-react"
import { Link } from "react-router"

import { AddressDetails } from "~/components/shared/address-form"
import { ApiStatusBadge } from "~/components/shared/order-status-badge"
import { Summary, SummaryRow, SummaryTotal } from "~/components/shared/summary"
import { toNumber } from "~/lib/api/client"
import type { ApiOrder, ApiSellerOrder } from "~/lib/api/types"
import { productPhotoStyle } from "~/lib/styles"
import { formatDate, formatPrice, toDisplayName } from "~/lib/utils"

const deliveryNames: Record<string, string> = {
  STANDARD: "Standard delivery",
  EXPRESS: "Express delivery",
}

const paymentNames: Record<string, string> = {
  ONLINE_RAZORPAY: "Card or UPI (Razorpay)",
  COD: "Cash on delivery",
}

export function getDeliveryName(deliveryMethod: string) {
  return deliveryNames[deliveryMethod] ?? deliveryMethod
}

export function getPaymentName(paymentMethod: string) {
  return paymentNames[paymentMethod] ?? paymentMethod
}

type SellerOrderCardProps = {
  sellerOrder: ApiSellerOrder
  canReview?: boolean
}

export function SellerOrderCard({
  sellerOrder,
  canReview = false,
}: SellerOrderCardProps) {
  return (
    <section
      aria-label={`Items from ${sellerOrder.seller_name}`}
      className="rounded-xl border bg-card text-card-foreground"
    >
      <h2 className="flex items-center gap-2 border-b px-4 py-3 text-sm font-semibold sm:px-5">
        <StoreIcon aria-hidden="true" className="size-4" />
        {sellerOrder.seller_name}
      </h2>
      <ul className="divide-y px-4 sm:px-5">
        {sellerOrder.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-3 text-sm">
            <div className="isolate size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
              {item.image && (
                <img src={item.image} alt="" className={productPhotoStyle} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <Link
                to={`/product/${item.product_slug}`}
                className="font-medium underline-offset-4 pointer-fine:hover:underline"
              >
                {toDisplayName(item.product_name)}
              </Link>
              <p className="text-muted-foreground">
                {item.variant_label && `${item.variant_label} · `}
                {item.quantity} × {formatPrice(toNumber(item.unit_price))}
              </p>
              {canReview && (
                <Link
                  to={`/product/${item.product_slug}#reviews-heading`}
                  aria-label={`Review ${toDisplayName(item.product_name)}`}
                  className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:min-h-8 pointer-fine:hover:underline"
                >
                  Write a review
                </Link>
              )}
            </div>
            <p className="shrink-0 font-medium tabular-nums">
              {formatPrice(toNumber(item.line_total))}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DeliveryInfo({ order }: { order: ApiOrder }) {
  return (
    <section className="grid gap-5 rounded-xl border bg-card p-4 text-card-foreground sm:grid-cols-2 sm:p-5">
      <div>
        <h2 className="mb-1.5 text-sm font-semibold">Delivery address</h2>
        <AddressDetails address={order.shipping_address} />
      </div>
      <div className="text-sm">
        <h2 className="mb-1.5 font-semibold">Delivery</h2>
        <p>{getDeliveryName(order.delivery_method)}</p>
        {order.estimated_delivery && order.status !== "CANCELLED" && (
          <p className="text-muted-foreground">
            Arrives by {formatDate(order.estimated_delivery)}
          </p>
        )}
        <h2 className="mt-4 mb-1.5 font-semibold">Payment</h2>
        <p>{getPaymentName(order.payment_method)}</p>
      </div>
      {order.customer_notes && (
        <div className="border-t pt-4 text-sm sm:col-span-2">
          <h2 className="mb-1.5 font-semibold">Delivery notes</h2>
          <p className="wrap-break-word whitespace-pre-line text-muted-foreground">
            {order.customer_notes}
          </p>
        </div>
      )}
    </section>
  )
}

export function OrderTotals({ order }: { order: ApiOrder }) {
  const deliveryFee = toNumber(order.delivery_fee)
  const discount = toNumber(order.discount)

  return (
    <Summary title="Payment summary">
      <dl>
        <SummaryRow
          label="Subtotal"
          value={formatPrice(toNumber(order.subtotal))}
        />
        {discount > 0 && (
          <SummaryRow
            label={
              order.coupon_code ? `Discount (${order.coupon_code})` : "Discount"
            }
            value={`−${formatPrice(discount)}`}
          />
        )}
        <SummaryRow
          label="Delivery"
          value={deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}
        />
        <SummaryTotal
          label="Total"
          value={formatPrice(toNumber(order.grand_total))}
        />
      </dl>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">Payment</span>
        <ApiStatusBadge status={order.payment_status} />
      </div>
    </Summary>
  )
}
