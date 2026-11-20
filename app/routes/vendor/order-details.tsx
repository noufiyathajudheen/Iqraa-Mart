import {
  ArrowLeftIcon,
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  ImageIcon,
  TruckIcon,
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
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
import { requireVendor } from "~/lib/session.server"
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

const courierOptions = [
  { label: "UPS", value: "UPS" },
  { label: "FedEx", value: "FedEx" },
  { label: "USPS", value: "USPS" },
  { label: "DHL", value: "DHL" },
]

const trackingNumberPattern = /^[A-Za-z0-9-]{6,30}$/

const updatedMessageByKey: Record<string, string> = {
  accepted: "Order accepted. Pack the items and ship them next.",
  shipped: "Order marked as shipped. The customer can now track it.",
  delivered: "Order marked as delivered.",
  cancelled: "Order cancelled. The customer has been refunded.",
}

const cardStyle = "rounded-lg border bg-card p-5 text-card-foreground"

type FieldErrors = Record<string, string>

type ItemLine = {
  productId: string
  name: string
  imageUrl: string
  price: number
  quantity: number
  lineTotal: number
}

function findVendorOrder(orderId: string, vendorId: string) {
  const order = orderList.find((order) => order.id === orderId)
  if (!order) {
    throw data("Order not found", { status: 404 })
  }
  const hasVendorItem = order.items.some((item) => item.vendorId === vendorId)
  if (!hasVendorItem) {
    throw data("Order not found", { status: 404 })
  }
  return order
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const vendor = await requireVendor(request)
  const order = findVendorOrder(params.orderId, vendor.id)

  const customer = customerList.find(
    (customer) => customer.id === order.customerId
  )
  const address = addressList.find((address) => address.id === order.addressId)

  const itemLines: ItemLine[] = []
  let itemsTotal = 0
  let otherShopItemCount = 0
  for (const item of order.items) {
    if (item.vendorId !== vendor.id) {
      otherShopItemCount += item.quantity
      continue
    }
    const product = findProductById(item.productId)
    const lineTotal = item.price * item.quantity
    itemsTotal += lineTotal
    itemLines.push({
      productId: item.productId,
      name: item.productName,
      imageUrl: product ? product.imageUrl : "",
      price: item.price,
      quantity: item.quantity,
      lineTotal,
    })
  }

  const commission = Math.round((itemsTotal * vendor.commissionRate) / 100)
  const url = new URL(request.url)

  return {
    order: {
      id: order.id,
      placedOn: order.placedOn,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      courier: order.courier,
      trackingNumber: order.trackingNumber,
      trackingSteps: order.trackingSteps,
    },
    customerName: customer ? customer.name : "Customer",
    customerEmail: customer ? customer.email : "",
    address: address ?? null,
    itemLines,
    otherShopItemCount,
    itemsTotal,
    commissionRate: vendor.commissionRate,
    commission,
    earnings: itemsTotal - commission,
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
    description: "This order was cancelled by the seller.",
    completedOn: getToday(),
  }
  order.status = "cancelled"
  order.trackingSteps = [firstStep, cancelledStep]
  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refunded"
  }
}

function canCancel(status: OrderStatus) {
  return status === "pending" || status === "processing"
}

export async function action({ request, params }: Route.ActionArgs) {
  const vendor = await requireVendor(request)
  const order = findVendorOrder(params.orderId, vendor.id)
  const formData = await request.formData()
  const intent = String(formData.get("intent") ?? "")
  const pageUrl = `/vendor/orders/${order.id}`

  if (intent === "accept" && order.status === "pending") {
    order.status = "processing"
    completeStep(order, "Confirmed")
    return redirect(`${pageUrl}?updated=accepted`)
  }

  if (intent === "ship" && order.status === "processing") {
    const courier = String(formData.get("courier") ?? "").trim()
    const trackingNumber = String(formData.get("trackingNumber") ?? "").trim()

    const fieldErrors: FieldErrors = {}
    const isKnownCourier = courierOptions.some(
      (option) => option.value === courier
    )
    if (!isKnownCourier) {
      fieldErrors.courier = "Choose a courier."
    }
    if (!trackingNumberPattern.test(trackingNumber)) {
      fieldErrors.trackingNumber =
        "Enter a tracking number with 6 to 30 letters or digits."
    }
    if (Object.keys(fieldErrors).length > 0) {
      return data(
        { error: null, fieldErrors, courier, trackingNumber },
        { status: 400 }
      )
    }

    order.status = "shipped"
    order.courier = courier
    order.trackingNumber = trackingNumber.toUpperCase()
    completeStep(order, "Shipped")
    return redirect(`${pageUrl}?updated=shipped`)
  }

  if (intent === "deliver" && order.status === "shipped") {
    order.status = "delivered"
    completeStep(order, "Out for delivery")
    completeStep(order, "Delivered")
    return redirect(`${pageUrl}?updated=delivered`)
  }

  if (intent === "cancel" && canCancel(order.status)) {
    cancelOrder(order)
    return redirect(`${pageUrl}?updated=cancelled`)
  }

  const noFieldErrors: FieldErrors = {}
  return data(
    {
      error: "This order can't be changed that way any more. Refresh the page.",
      fieldErrors: noFieldErrors,
      courier: "",
      trackingNumber: "",
    },
    { status: 400 }
  )
}

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Order ${params.orderId} | Iqraa Mart` }]
}

type LoaderData = Route.ComponentProps["loaderData"]
type ActionData = Route.ComponentProps["actionData"]

function isSubmittingIntent(formData: FormData | undefined, intent: string) {
  if (!formData) {
    return false
  }
  return formData.get("intent") === intent
}

function SimpleActionForm({
  intent,
  label,
  busyLabel,
}: {
  intent: string
  label: string
  busyLabel: string
}) {
  const navigation = useNavigation()
  const isBusy = isSubmittingIntent(navigation.formData, intent)

  return (
    <Form method="post" preventScrollReset>
      <input type="hidden" name="intent" value={intent} />
      <Button
        type="submit"
        disabled={isBusy}
        className={cn(buttonSizeStyle, "w-full")}
      >
        {isBusy ? busyLabel : label}
      </Button>
    </Form>
  )
}

function ShipForm({ actionData }: { actionData: ActionData }) {
  const navigation = useNavigation()
  const isBusy = isSubmittingIntent(navigation.formData, "ship")
  const fieldErrors = actionData ? actionData.fieldErrors : {}
  const courier = actionData ? actionData.courier : ""
  const trackingNumber = actionData ? actionData.trackingNumber : ""

  return (
    <Form method="post" noValidate preventScrollReset>
      <input type="hidden" name="intent" value="ship" />
      <FieldGroup className="gap-4">
        <Field data-invalid={fieldErrors.courier ? true : undefined}>
          <FieldLabel htmlFor="ship-courier" className="text-sm">
            Courier
          </FieldLabel>
          <Select
            name="courier"
            defaultValue={courier || null}
            items={courierOptions}
          >
            <SelectTrigger
              id="ship-courier"
              aria-invalid={fieldErrors.courier ? true : undefined}
              aria-describedby={
                fieldErrors.courier ? "ship-courier-error" : undefined
              }
              className="h-11 w-full text-sm data-[size=default]:h-11"
            >
              <SelectValue placeholder="Choose a courier" />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {courierOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className="min-h-11 text-sm md:min-h-9"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id="ship-courier-error" className="text-sm">
            {fieldErrors.courier}
          </FieldError>
        </Field>
        <Field data-invalid={fieldErrors.trackingNumber ? true : undefined}>
          <FieldLabel htmlFor="ship-tracking" className="text-sm">
            Tracking number
          </FieldLabel>
          <Input
            id="ship-tracking"
            name="trackingNumber"
            defaultValue={trackingNumber}
            autoComplete="off"
            aria-invalid={fieldErrors.trackingNumber ? true : undefined}
            aria-describedby={
              fieldErrors.trackingNumber ? "ship-tracking-error" : undefined
            }
            className="h-11 px-3 text-base md:text-sm"
          />
          <FieldError id="ship-tracking-error" className="text-sm">
            {fieldErrors.trackingNumber}
          </FieldError>
        </Field>
      </FieldGroup>
      <Button
        type="submit"
        disabled={isBusy}
        className={cn(buttonSizeStyle, "mt-4 w-full")}
      >
        <TruckIcon aria-hidden="true" />
        {isBusy ? "Saving..." : "Mark as shipped"}
      </Button>
    </Form>
  )
}

function CancelOrderDialog({ orderId }: { orderId: string }) {
  const navigation = useNavigation()
  const isBusy = isSubmittingIntent(navigation.formData, "cancel")

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            className={cn(buttonSizeStyle, "w-full text-destructive")}
          />
        }
      >
        Cancel order
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Cancel order {orderId}?
          </DialogTitle>
          <DialogDescription className="text-sm">
            The customer will be told the order was cancelled and any payment
            will be refunded. This can't be undone.
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="cancel" />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Keep order
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={isBusy}
              className={buttonSizeStyle}
            >
              {isBusy ? "Cancelling..." : "Cancel order"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

const nextStepByStatus: Record<OrderStatus, string> = {
  pending: "Accept the order to let the customer know you're preparing it.",
  processing: "Pack the items, then add the courier and tracking number.",
  shipped: "Mark the order as delivered once the courier confirms it.",
  delivered: "This order is complete. No further updates are needed.",
  cancelled: "This order was cancelled. No further updates are needed.",
}

function StatusCard({
  order,
  actionData,
}: {
  order: LoaderData["order"]
  actionData: ActionData
}) {
  const showCancel = canCancel(order.status)

  return (
    <section aria-labelledby="status-heading" className={cardStyle}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="status-heading" className="text-base font-semibold">
          Order status
        </h2>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {nextStepByStatus[order.status]}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Demo only: updates reset when the server restarts.
      </p>

      {actionData && actionData.error && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {actionData.error}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2">
        {order.status === "pending" && (
          <SimpleActionForm
            intent="accept"
            label="Accept order"
            busyLabel="Accepting..."
          />
        )}
        {order.status === "processing" && <ShipForm actionData={actionData} />}
        {order.status === "shipped" && (
          <SimpleActionForm
            intent="deliver"
            label="Mark as delivered"
            busyLabel="Saving..."
          />
        )}
        {showCancel && <CancelOrderDialog orderId={order.id} />}
      </div>
    </section>
  )
}

function ItemsCard({ loaderData }: { loaderData: LoaderData }) {
  const otherCount = loaderData.otherShopItemCount
  const otherWord = otherCount === 1 ? "item" : "items"

  return (
    <section aria-labelledby="items-heading" className={cardStyle}>
      <h2 id="items-heading" className="text-base font-semibold">
        Your items
      </h2>
      <ul className="mt-3 divide-y">
        {loaderData.itemLines.map((item) => (
          <li key={item.productId} className="flex items-center gap-3 py-3">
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
              <div
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
              >
                <ImageIcon className="size-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {formatPrice(item.price)} × {item.quantity}
              </p>
            </div>
            <p className="text-sm font-medium tabular-nums">
              {formatPrice(item.lineTotal)}
            </p>
          </li>
        ))}
      </ul>
      {otherCount > 0 && (
        <p className="mt-2 rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
          This order also has {otherCount} {otherWord} from another shop. That
          shop packs and ships those separately.
        </p>
      )}
    </section>
  )
}

function ProgressCard({ order }: { order: LoaderData["order"] }) {
  return (
    <section aria-labelledby="progress-heading" className={cardStyle}>
      <h2 id="progress-heading" className="text-base font-semibold">
        Progress
      </h2>
      {order.courier && order.trackingNumber && (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <TruckIcon aria-hidden="true" className="size-4" />
          {order.courier}
          <span aria-hidden="true">·</span>
          <span className="font-medium break-all text-foreground tabular-nums">
            {order.trackingNumber}
          </span>
        </p>
      )}
      <ol className="mt-4 space-y-3">
        {order.trackingSteps.map((step) => {
          const isDone = step.completedOn !== null
          const isCancelledStep = step.label === "Cancelled"
          return (
            <li key={step.label} className="flex gap-3 text-sm">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                  isDone &&
                    !isCancelledStep &&
                    "bg-primary text-primary-foreground",
                  isCancelledStep &&
                    "bg-destructive text-destructive-foreground",
                  !isDone && "border-2 bg-card"
                )}
              >
                {isDone && <CheckIcon className="size-3" />}
              </span>
              <div>
                <p
                  className={cn(
                    "font-medium",
                    !isDone && "text-muted-foreground",
                    isCancelledStep && "text-destructive"
                  )}
                >
                  {step.label}
                  {!isDone && <span className="sr-only"> (not done yet)</span>}
                </p>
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

function CustomerCard({ loaderData }: { loaderData: LoaderData }) {
  const address = loaderData.address

  return (
    <section aria-labelledby="customer-heading" className={cardStyle}>
      <h2 id="customer-heading" className="text-base font-semibold">
        Ship to
      </h2>
      {address ? (
        <address className="mt-2 text-sm leading-relaxed not-italic">
          <span className="font-medium">{address.fullName}</span>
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
          <span className="text-muted-foreground">{address.phone}</span>
        </address>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {loaderData.customerName}. No shipping address was saved for this
          order.
        </p>
      )}
      {loaderData.customerEmail && (
        <p className="mt-2 text-sm break-all text-muted-foreground">
          {loaderData.customerEmail}
        </p>
      )}
    </section>
  )
}

function EarningsCard({ loaderData }: { loaderData: LoaderData }) {
  const order = loaderData.order

  return (
    <section aria-labelledby="earnings-heading" className={cardStyle}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="earnings-heading" className="text-base font-semibold">
          Payment
        </h2>
        <PaymentStatusBadge status={order.paymentStatus} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {order.paymentMethod}
      </p>
      <dl className="mt-4 border-t border-dashed pt-3">
        <ReceiptRow
          label="Your items"
          value={formatPrice(loaderData.itemsTotal)}
          isStruck={order.status === "cancelled"}
        />
        <ReceiptRow
          label={`Commission (${loaderData.commissionRate}%)`}
          value={`−${formatPrice(loaderData.commission)}`}
          isStruck={order.status === "cancelled"}
        />
        <ReceiptTotal
          label="You earn"
          value={
            <>
              {order.status === "cancelled" && <VoidStamp label="Cancelled" />}{" "}
              {formatPrice(loaderData.earnings)}
            </>
          }
        />
      </dl>
      {order.status === "cancelled" && (
        <p className="mt-3 text-sm text-muted-foreground">
          Cancelled orders don't count towards your earnings.
        </p>
      )}
    </section>
  )
}

export default function VendorOrderDetails({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const order = loaderData.order
  const updatedMessage = updatedMessageByKey[loaderData.updatedKey]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <Link
        to="/vendor/orders"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to orders
      </Link>
      <PageHeader
        title={`Order ${order.id}`}
        description={`Placed on ${formatDate(order.placedOn)} by ${loaderData.customerName}`}
        className="mt-2"
      />

      {updatedMessage && !actionData && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {updatedMessage}
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="order-2 flex flex-col gap-4 lg:order-1">
          <ItemsCard loaderData={loaderData} />
          <ProgressCard order={order} />
        </div>
        <div className="order-1 flex flex-col gap-4 lg:order-2">
          <StatusCard order={order} actionData={actionData} />
          <CustomerCard loaderData={loaderData} />
          <EarningsCard loaderData={loaderData} />
        </div>
      </div>
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Order not found" : "We couldn't load this order"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "This order doesn't exist or doesn't include your products."
          : "Please refresh the page or try again in a moment."}
      </p>
      <Link
        to="/vendor/orders"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to orders
      </Link>
    </div>
  )
}
