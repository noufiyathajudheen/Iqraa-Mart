import {
  ArrowLeftIcon,
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  ImageIcon,
} from "lucide-react"
import {
  data,
  Form,
  isRouteErrorResponse,
  Link,
  redirect,
  useNavigation,
} from "react-router"

import { OrderStatusBadge } from "~/components/shared/order-status-badge"
import { PaymentStatusBadge } from "~/components/shared/payment-status-badge"
import { Button, buttonVariants } from "~/components/ui/button"
import { Field, FieldLabel } from "~/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { addressList, customerList } from "~/lib/mock-data/customers"
import { orderList } from "~/lib/mock-data/orders"
import { findProductById } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Order, OrderStatus, TrackingStep } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/order-details"
import { PageHeader } from "~/components/shared/page-header"
import {
  ReceiptRow,
  ReceiptTotal,
  VoidStamp,
} from "~/components/shared/receipt"

const cardStyle = "rounded-lg border bg-card p-5 text-card-foreground"

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

const updatedMessageByKey: Record<string, string> = {
  processing: "Order moved to processing.",
  shipped: "Order marked as shipped.",
  delivered: "Order marked as delivered.",
  cancelled: "Order cancelled. Paid orders are marked as refunded.",
}

type ItemLine = {
  productId: string
  name: string
  imageUrl: string
  shopName: string
  price: number
  quantity: number
  lineTotal: number
}

function findOrder(orderId: string) {
  const order = orderList.find((order) => order.id === orderId)
  if (!order) {
    throw data("Order not found", { status: 404 })
  }
  return order
}

function getNextStatuses(status: OrderStatus) {
  const nextStatuses: OrderStatus[] = []
  if (status === "pending") {
    nextStatuses.push("processing", "cancelled")
  }
  if (status === "processing") {
    nextStatuses.push("shipped", "cancelled")
  }
  if (status === "shipped") {
    nextStatuses.push("delivered")
  }
  return nextStatuses
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  const order = findOrder(params.orderId)

  const customer = customerList.find(
    (customer) => customer.id === order.customerId
  )
  const address = addressList.find((address) => address.id === order.addressId)

  const itemLines: ItemLine[] = order.items.map((item) => {
    const product = findProductById(item.productId)
    const shop = vendorList.find((vendor) => vendor.id === item.vendorId)
    return {
      productId: item.productId,
      name: item.productName,
      imageUrl: product ? product.imageUrl : "",
      shopName: shop ? shop.name : "Unknown shop",
      price: item.price,
      quantity: item.quantity,
      lineTotal: item.price * item.quantity,
    }
  })

  const url = new URL(request.url)

  return {
    order: {
      id: order.id,
      placedOn: order.placedOn,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      discount: order.discount,
      total: order.total,
      couponCode: order.couponCode,
      courier: order.courier,
      trackingNumber: order.trackingNumber,
      trackingSteps: order.trackingSteps,
    },
    customerName: customer ? customer.name : "Unknown customer",
    customerEmail: customer ? customer.email : "",
    address: address ?? null,
    itemLines,
    nextStatuses: getNextStatuses(order.status),
    updatedKey: url.searchParams.get("updated") ?? "",
  }
}

function getToday() {
  return new Date().toISOString().slice(0, 10)
}

function completeStep(order: Order, label: string) {
  for (const step of order.trackingSteps) {
    if (step.label === label && step.completedOn === null) {
      step.completedOn = getToday()
    }
  }
}

function cancelOrder(order: Order) {
  const firstStep = order.trackingSteps[0]
  const cancelledStep: TrackingStep = {
    label: "Cancelled",
    description: "This order was cancelled by the marketplace.",
    completedOn: getToday(),
  }
  order.status = "cancelled"
  order.trackingSteps = [firstStep, cancelledStep]
  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refunded"
  }
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const order = findOrder(params.orderId)
  const formData = await request.formData()
  const newStatus = String(formData.get("status") ?? "")

  const nextStatuses: string[] = getNextStatuses(order.status)
  if (!nextStatuses.includes(newStatus)) {
    return data(
      { error: "Choose one of the listed statuses for this order." },
      { status: 400 }
    )
  }

  if (newStatus === "processing") {
    order.status = "processing"
    completeStep(order, "Confirmed")
  }
  if (newStatus === "shipped") {
    order.status = "shipped"
    completeStep(order, "Shipped")
  }
  if (newStatus === "delivered") {
    order.status = "delivered"
    completeStep(order, "Out for delivery")
    completeStep(order, "Delivered")
  }
  if (newStatus === "cancelled") {
    cancelOrder(order)
  }

  return redirect(`/admin/orders/${order.id}?updated=${newStatus}`)
}

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Order ${params.orderId} | Iqraa Mart` }]
}

type LoaderData = Route.ComponentProps["loaderData"]

function ItemsCard({ loaderData }: { loaderData: LoaderData }) {
  const { order, itemLines } = loaderData

  return (
    <section aria-labelledby="items-heading" className={cardStyle}>
      <h2 id="items-heading" className="text-base font-semibold">
        Items
      </h2>
      <ul className="mt-3 divide-y">
        {itemLines.map((item) => (
          <li key={item.productId} className="flex gap-3 py-3">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt=""
                width={56}
                height={56}
                loading="lazy"
                className="size-14 shrink-0 rounded-md bg-muted object-cover"
              />
            ) : (
              <span className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <ImageIcon aria-hidden="true" className="size-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-sm text-muted-foreground">{item.shopName}</p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {item.quantity} × {formatPrice(item.price)}
              </p>
            </div>
            <p className="text-sm font-medium tabular-nums">
              {formatPrice(item.lineTotal)}
            </p>
          </li>
        ))}
      </ul>
      <dl className="mt-2 border-t border-dashed pt-3">
        <ReceiptRow
          label="Subtotal"
          value={formatPrice(order.subtotal)}
          isStruck={order.status === "cancelled"}
        />
        <ReceiptRow
          label="Shipping"
          value={
            order.shippingFee === 0 ? "Free" : formatPrice(order.shippingFee)
          }
          isStruck={order.status === "cancelled"}
        />
        {order.discount > 0 && (
          <ReceiptRow
            label={`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`}
            value={`−${formatPrice(order.discount)}`}
            isSaving
          />
        )}
        <ReceiptTotal
          label="Total"
          value={
            <>
              {order.paymentStatus === "refunded" && (
                <VoidStamp label="Refunded" />
              )}
              {order.paymentStatus !== "refunded" &&
                order.status === "cancelled" && (
                  <VoidStamp label="Cancelled" />
                )}{" "}
              {formatPrice(order.total)}
            </>
          }
        />
      </dl>
    </section>
  )
}

function TrackingCard({ steps }: { steps: TrackingStep[] }) {
  return (
    <section aria-labelledby="tracking-heading" className={cardStyle}>
      <h2 id="tracking-heading" className="text-base font-semibold">
        Progress
      </h2>
      <ol className="mt-4 flex flex-col gap-4">
        {steps.map((step) => {
          const isDone = step.completedOn !== null
          return (
            <li key={step.label} className="flex gap-3 text-sm">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border",
                  isDone && "border-primary bg-primary text-primary-foreground"
                )}
              >
                {isDone && <CheckIcon className="size-3.5" />}
              </span>
              <div>
                <p
                  className={cn(
                    "font-medium",
                    !isDone && "text-muted-foreground"
                  )}
                >
                  {step.label}
                  <span className="sr-only">
                    {isDone ? " (done)" : " (not yet)"}
                  </span>
                </p>
                <p className="text-muted-foreground">{step.description}</p>
                {step.completedOn && (
                  <p className="text-muted-foreground tabular-nums">
                    {formatDate(step.completedOn)}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function StatusCard({
  status,
  nextStatuses,
  error,
}: {
  status: OrderStatus
  nextStatuses: OrderStatus[]
  error: string | null
}) {
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const statusItems = nextStatuses.map((nextStatus) => ({
    label: statusLabels[nextStatus],
    value: nextStatus,
  }))

  return (
    <section aria-labelledby="status-heading" className={cardStyle}>
      <h2 id="status-heading" className="text-base font-semibold">
        Update status
      </h2>
      {nextStatuses.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          This order is {statusLabels[status].toLowerCase()}. There are no more
          status changes to make.
        </p>
      ) : (
        <Form method="post" className="mt-3 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Demo only. The customer and shop see the new status right away.
          </p>
          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
              {error}
            </p>
          )}
          <Field>
            <FieldLabel htmlFor="new-status" className="text-sm">
              New status
            </FieldLabel>
            <Select
              name="status"
              defaultValue={nextStatuses[0]}
              items={statusItems}
            >
              <SelectTrigger
                id="new-status"
                className="h-11 w-full text-sm data-[size=default]:h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {statusItems.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className="min-h-11 text-sm md:min-h-9"
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Button type="submit" disabled={isSaving} className={buttonSizeStyle}>
            {isSaving ? "Saving..." : "Update status"}
          </Button>
        </Form>
      )}
    </section>
  )
}

function CustomerCard({ loaderData }: { loaderData: LoaderData }) {
  const { address } = loaderData

  return (
    <section aria-labelledby="customer-heading" className={cardStyle}>
      <h2 id="customer-heading" className="text-base font-semibold">
        Customer
      </h2>
      <p className="mt-2 text-sm font-medium">{loaderData.customerName}</p>
      <p className="text-sm break-all text-muted-foreground">
        {loaderData.customerEmail}
      </p>
      <h3 className="mt-4 text-sm font-medium">Ship to</h3>
      {address ? (
        <address className="mt-1 text-sm text-muted-foreground not-italic">
          {address.fullName}
          <br />
          {address.line1}
          {address.line2 && (
            <>
              <br />
              {address.line2}
            </>
          )}
          <br />
          {address.city}, {address.state} {address.postalCode}
          <br />
          {address.country}
          <br />
          {address.phone}
        </address>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          No address on file.
        </p>
      )}
    </section>
  )
}

function PaymentCard({ loaderData }: { loaderData: LoaderData }) {
  const { order } = loaderData

  return (
    <section aria-labelledby="payment-heading" className={cardStyle}>
      <h2 id="payment-heading" className="text-base font-semibold">
        Payment and delivery
      </h2>
      <dl className="mt-3 flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Payment</dt>
          <dd>
            <PaymentStatusBadge status={order.paymentStatus} />
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Method</dt>
          <dd className="text-right">{order.paymentMethod}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Courier</dt>
          <dd className="text-right">{order.courier ?? "Not shipped yet"}</dd>
        </div>
        {order.trackingNumber && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Tracking</dt>
            <dd className="text-right break-all tabular-nums">
              {order.trackingNumber}
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}

export default function AdminOrderDetails({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { order } = loaderData
  const updatedMessage = updatedMessageByKey[loaderData.updatedKey]

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:py-8">
      <Link
        to="/admin/orders"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to orders
      </Link>
      <PageHeader
        title={`Order ${order.id}`}
        description={`Placed on ${formatDate(order.placedOn)} by ${loaderData.customerName}`}
        className="mt-2"
      >
        <OrderStatusBadge status={order.status} />
      </PageHeader>

      {updatedMessage && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {updatedMessage}
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3 lg:items-start">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <ItemsCard loaderData={loaderData} />
          <TrackingCard steps={order.trackingSteps} />
        </div>
        <div className="order-first flex flex-col gap-4 lg:order-none">
          <StatusCard
            status={order.status}
            nextStatuses={loaderData.nextStatuses}
            error={actionData ? actionData.error : null}
          />
          <CustomerCard loaderData={loaderData} />
          <PaymentCard loaderData={loaderData} />
        </div>
      </div>
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Order not found" : "We couldn't load this order"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "Check the order number and try again."
          : "Please refresh the page or try again in a moment."}
      </p>
      <Link
        to="/admin/orders"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to orders
      </Link>
    </div>
  )
}
