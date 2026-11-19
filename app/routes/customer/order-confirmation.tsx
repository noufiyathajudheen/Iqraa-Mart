import { CircleCheckIcon, ClockIcon, PackageIcon } from "lucide-react"
import { data, isRouteErrorResponse, Link, redirect } from "react-router"

import { Badge } from "~/components/ui/badge"
import { buttonVariants } from "~/components/ui/button"
import { deliveryOptionList, getPaymentMethodName } from "~/lib/cart"
import { findProductById } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { getDemoOrder, getShopperSession } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { DemoPaymentStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/order-confirmation"

type OrderLine = {
  key: string
  name: string
  imageUrl: string
  variant: string
  vendorName: string
  quantity: number
  lineTotal: number
}

function addDays(isoDate: string, days: number) {
  const date = new Date(isoDate)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString()
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)

  if (!order || order.id !== params.orderId) {
    throw data("Order not found", { status: 404 })
  }
  if (order.paymentStatus === "awaiting" || order.paymentStatus === "failed") {
    throw redirect("/payment")
  }

  const orderLines: OrderLine[] = []
  for (const item of order.items) {
    const product = findProductById(item.productId)
    if (!product) {
      continue
    }
    const vendor = vendorList.find((vendor) => vendor.id === product.vendorId)
    orderLines.push({
      key: `${product.id}-${item.variant}`,
      name: product.name,
      imageUrl: product.imageUrl,
      variant: item.variant,
      vendorName: vendor ? vendor.name : "",
      quantity: item.quantity,
      lineTotal: product.price * item.quantity,
    })
  }

  const deliveryOption = deliveryOptionList.find(
    (option) => option.id === order.deliveryMethod
  )
  let deliveryDays = 6
  if (order.deliveryMethod === "express") {
    deliveryDays = 2
  }

  return {
    order,
    orderLines,
    deliveryName: deliveryOption ? deliveryOption.name : "",
    paymentMethodName: getPaymentMethodName(order.paymentMethod),
    estimatedDelivery: formatDate(addDays(order.placedOn, deliveryDays)),
  }
}

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Order ${params.orderId} | Iqraa Mart` }]
}

function StatusBadge({ status }: { status: DemoPaymentStatus }) {
  if (status === "paid") {
    return <Badge>Paid</Badge>
  }
  if (status === "pending") {
    return (
      <Badge className="bg-accent text-accent-foreground">
        Payment pending
      </Badge>
    )
  }
  return <Badge variant="secondary">Pay on delivery</Badge>
}

function getStatusMessage(status: DemoPaymentStatus, total: number) {
  if (status === "pending") {
    return "Your order is placed. We'll confirm it as soon as your bank approves the payment."
  }
  if (status === "cash-on-delivery") {
    return `Your order is confirmed. Please keep ${formatPrice(total)} ready to pay when it arrives.`
  }
  return "Your payment was received and your order is confirmed."
}

export default function OrderConfirmation({
  loaderData,
}: Route.ComponentProps) {
  const { order, orderLines } = loaderData
  const isPending = order.paymentStatus === "pending"
  const firstName = order.address.fullName.split(" ")[0]

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-full",
            isPending
              ? "bg-accent text-accent-foreground"
              : "bg-secondary text-primary"
          )}
        >
          {isPending ? (
            <ClockIcon aria-hidden="true" className="size-6" />
          ) : (
            <CircleCheckIcon aria-hidden="true" className="size-6" />
          )}
        </span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {isPending ? "Order placed" : `Thank you, ${firstName}!`}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {getStatusMessage(order.paymentStatus, order.total)}
          </p>
        </div>
      </div>

      <dl className="mt-8 grid gap-4 rounded-xl border bg-card p-5 text-sm text-card-foreground sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Order ID</dt>
          <dd className="mt-1 text-base font-semibold tabular-nums">
            {order.id}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Placed on</dt>
          <dd className="mt-1 text-base font-medium">
            {formatDate(order.placedOn)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Payment</dt>
          <dd className="mt-1">
            <StatusBadge status={order.paymentStatus} />
          </dd>
        </div>
      </dl>

      <section
        aria-labelledby="items-heading"
        className="mt-6 rounded-xl border bg-card p-5 text-card-foreground"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="items-heading" className="text-lg font-semibold">
            Items
          </h2>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <PackageIcon aria-hidden="true" className="size-4" />
            Estimated delivery by {loaderData.estimatedDelivery}
          </p>
        </div>
        <ul className="mt-4 divide-y">
          {orderLines.map((line) => (
            <li key={line.key} className="flex gap-3 py-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                <img
                  src={line.imageUrl}
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{line.name}</p>
                <p className="text-muted-foreground">
                  {line.variant && `${line.variant} · `}Qty {line.quantity}
                </p>
                <p className="text-muted-foreground">
                  Sold by {line.vendorName}
                </p>
              </div>
              <p className="text-sm font-medium tabular-nums">
                {formatPrice(line.lineTotal)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-2 flex flex-col gap-3 border-t pt-4 text-sm tabular-nums">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-medium">{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Delivery</dt>
            <dd className="font-medium">
              {order.deliveryFee === 0
                ? "Free"
                : formatPrice(order.deliveryFee)}
            </dd>
          </div>
          {order.couponCode && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">
                Discount ({order.couponCode})
              </dt>
              <dd className="font-medium text-primary">
                -{formatPrice(order.discount)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t pt-3 text-base">
            <dt className="font-semibold">Total</dt>
            <dd className="font-semibold">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section
          aria-labelledby="address-heading"
          className="rounded-xl border bg-card p-5 text-sm text-card-foreground"
        >
          <h2 id="address-heading" className="text-base font-semibold">
            Delivery address
          </h2>
          <div className="mt-2 text-muted-foreground">
            <p className="text-foreground">{order.address.fullName}</p>
            <p>
              {order.address.line1}
              {order.address.line2 && `, ${order.address.line2}`}
            </p>
            <p>
              {order.address.city}, {order.address.state}{" "}
              {order.address.postalCode}
            </p>
            <p>{order.address.country}</p>
            <p>{order.address.phone}</p>
          </div>
        </section>
        <section
          aria-labelledby="details-heading"
          className="rounded-xl border bg-card p-5 text-sm text-card-foreground"
        >
          <h2 id="details-heading" className="text-base font-semibold">
            Delivery and payment
          </h2>
          <dl className="mt-2 grid gap-2">
            <div>
              <dt className="text-muted-foreground">Delivery method</dt>
              <dd>{loaderData.deliveryName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Payment method</dt>
              <dd>{loaderData.paymentMethodName}</dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/shop" className={cn(buttonVariants(), buttonSizeStyle)}>
          Continue shopping
        </Link>
        {isPending && (
          <Link
            to="/payment/pending"
            className={cn(
              buttonVariants({ variant: "outline" }),
              buttonSizeStyle
            )}
          >
            Check payment status
          </Link>
        )}
      </div>
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Order not found" : "We couldn't load this order"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "This demo only remembers the last order placed in this browser."
          : "Please refresh the page or try again later."}
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Continue shopping
      </Link>
    </div>
  )
}
