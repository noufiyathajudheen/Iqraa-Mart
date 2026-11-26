import {
  ArrowLeftIcon,
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  ImageIcon,
  PencilIcon,
  TruckIcon,
} from "lucide-react"
import { useState } from "react"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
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
  slug: string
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
  let unitCount = 0
  for (const item of order.items) {
    if (item.vendorId !== vendor.id) {
      otherShopItemCount += item.quantity
      continue
    }
    const product = findProductById(item.productId)
    const lineTotal = item.price * item.quantity
    itemsTotal += lineTotal
    unitCount += item.quantity
    itemLines.push({
      productId: item.productId,
      name: item.productName,
      imageUrl: product ? product.imageUrl : "",
      slug: product ? product.slug : "",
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
    unitCount,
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
  const nextStatus = String(formData.get("status") ?? "")
  const pageUrl = `/vendor/orders/${order.id}`

  if (nextStatus === "processing" && order.status === "pending") {
    order.status = "processing"
    completeStep(order, "Confirmed")
    return redirect(`${pageUrl}?updated=accepted`)
  }

  if (nextStatus === "shipped" && order.status === "processing") {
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

  if (nextStatus === "delivered" && order.status === "shipped") {
    order.status = "delivered"
    completeStep(order, "Out for delivery")
    completeStep(order, "Delivered")
    return redirect(`${pageUrl}?updated=delivered`)
  }

  if (nextStatus === "cancelled" && canCancel(order.status)) {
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

type StatusOption = {
  label: string
  value: string
}

const nextStatusOptionsByStatus: Record<OrderStatus, StatusOption[]> = {
  pending: [
    { label: "Processing (accept order)", value: "processing" },
    { label: "Cancelled", value: "cancelled" },
  ],
  processing: [
    { label: "Shipped", value: "shipped" },
    { label: "Cancelled", value: "cancelled" },
  ],
  shipped: [{ label: "Delivered", value: "delivered" }],
  delivered: [],
  cancelled: [],
}

const nextStepByStatus: Record<OrderStatus, string> = {
  pending: "Accept the order to let the customer know you're preparing it.",
  processing: "Pack the items, then add the courier and tracking number.",
  shipped: "Mark the order as delivered once the courier confirms it.",
  delivered: "This order is complete. No further updates are needed.",
  cancelled: "This order was cancelled. No further updates are needed.",
}

function ShippingFields({ actionData }: { actionData: ActionData }) {
  const fieldErrors = actionData ? actionData.fieldErrors : {}
  const courier = actionData ? actionData.courier : ""
  const trackingNumber = actionData ? actionData.trackingNumber : ""

  return (
    <>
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
    </>
  )
}

function StatusUpdateForm({
  order,
  actionData,
}: {
  order: LoaderData["order"]
  actionData: ActionData
}) {
  const navigation = useNavigation()
  const statusOptions = nextStatusOptionsByStatus[order.status]
  const [nextStatus, setNextStatus] = useState(statusOptions[0].value)
  const isBusy = navigation.state === "submitting"
  const isCancelling = nextStatus === "cancelled"

  function changeStatus(value: string | null) {
    if (value) {
      setNextStatus(value)
    }
  }

  let buttonLabel = "Update status"
  if (isBusy) {
    buttonLabel = "Saving..."
  } else if (isCancelling) {
    buttonLabel = "Cancel order"
  }

  return (
    <Form
      method="post"
      noValidate
      preventScrollReset
      className="mt-4 rounded-md bg-muted p-4"
    >
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="next-status" className="text-sm">
            Update status
          </FieldLabel>
          <Select
            name="status"
            value={nextStatus}
            onValueChange={changeStatus}
            items={statusOptions}
          >
            <SelectTrigger
              id="next-status"
              className="h-11 w-full bg-card text-sm data-[size=default]:h-11 sm:w-72"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {statusOptions.map((option) => (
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
        </Field>
        {nextStatus === "shipped" && <ShippingFields actionData={actionData} />}
        {isCancelling && (
          <p className="text-sm text-destructive">
            The customer will be told the order was cancelled and any payment
            will be refunded. This can't be undone.
          </p>
        )}
      </FieldGroup>
      <Button
        type="submit"
        variant={isCancelling ? "destructive" : "default"}
        disabled={isBusy}
        className={cn(buttonSizeStyle, "mt-4 w-full sm:w-auto")}
      >
        {buttonLabel}
      </Button>
    </Form>
  )
}

function ItemImage({
  imageUrl,
  className,
}: {
  imageUrl: string
  className: string
}) {
  if (!imageUrl) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground",
          className
        )}
      >
        <ImageIcon className="size-5" />
      </div>
    )
  }
  return (
    <img
      src={imageUrl}
      alt=""
      className={cn("shrink-0 rounded-md bg-muted object-cover", className)}
    />
  )
}

function SummaryFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3 text-sm">
      <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  )
}

function SummaryCard({ loaderData }: { loaderData: LoaderData }) {
  const order = loaderData.order
  const mainItem = loaderData.itemLines[0]
  const moreItemCount = loaderData.itemLines.length - 1
  const otherCount = loaderData.otherShopItemCount
  const otherWord = otherCount === 1 ? "item" : "items"

  let title = mainItem.name
  if (moreItemCount > 0) {
    const productWord = moreItemCount === 1 ? "product" : "products"
    title = `${mainItem.name} and ${moreItemCount} more ${productWord}`
  }

  return (
    <section aria-labelledby="summary-heading" className={cardStyle}>
      <div className="flex flex-col gap-5 sm:flex-row">
        <ItemImage
          imageUrl={mainItem.imageUrl}
          className="aspect-square w-full sm:size-48"
        />
        <div className="min-w-0 flex-1">
          <h2 id="summary-heading" className="text-lg font-semibold">
            {title}
          </h2>
          <dl className="mt-3 space-y-2">
            <SummaryFact label="Order ID" value={order.id} />
            <SummaryFact
              label="Order placed"
              value={formatDate(order.placedOn)}
            />
            <SummaryFact label="Customer" value={loaderData.customerName} />
            <SummaryFact
              label="Quantity"
              value={String(loaderData.unitCount)}
            />
            <SummaryFact
              label="Your total"
              value={formatPrice(loaderData.itemsTotal)}
            />
          </dl>
          {mainItem.slug && (
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Link
                to={`/product/${mainItem.slug}`}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  buttonSizeStyle
                )}
              >
                View product
              </Link>
              <Link
                to={`/vendor/products/${mainItem.productId}/edit`}
                className={cn(buttonVariants(), buttonSizeStyle)}
              >
                <PencilIcon aria-hidden="true" />
                Edit product
              </Link>
            </div>
          )}
        </div>
      </div>

      {moreItemCount > 0 && (
        <div className="mt-5 border-t pt-4">
          <h3 className="text-sm font-semibold">Your items in this order</h3>
          <ul className="mt-2 divide-y">
            {loaderData.itemLines.map((item) => (
              <li key={item.productId} className="flex items-center gap-3 py-3">
                <ItemImage imageUrl={item.imageUrl} className="size-12" />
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
        </div>
      )}

      {otherCount > 0 && (
        <p className="mt-4 rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
          This order also has {otherCount} {otherWord} from another shop. That
          shop packs and ships those separately.
        </p>
      )}
    </section>
  )
}

function getLatestStep(trackingSteps: TrackingStep[]) {
  let latestStep = trackingSteps[0]
  for (const step of trackingSteps) {
    if (step.completedOn !== null) {
      latestStep = step
    }
  }
  return latestStep
}

function ProgressStep({
  step,
  isLast,
  isNextDone,
}: {
  step: TrackingStep
  isLast: boolean
  isNextDone: boolean
}) {
  const isDone = step.completedOn !== null
  const isCancelledStep = step.label === "Cancelled"

  return (
    <li className="relative flex gap-3 sm:flex-col sm:items-center sm:text-center">
      {!isLast && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-7 left-3.5 h-[calc(100%-1.75rem)] w-0.5 -translate-x-1/2 sm:top-3.5 sm:left-1/2 sm:h-0.5 sm:w-full sm:translate-x-0 sm:-translate-y-1/2",
            isNextDone ? "bg-primary" : "bg-border"
          )}
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          "relative flex size-7 shrink-0 items-center justify-center rounded-full",
          isDone && !isCancelledStep && "bg-primary text-primary-foreground",
          isCancelledStep && "bg-destructive text-destructive-foreground",
          !isDone && "border-2 bg-card text-muted-foreground"
        )}
      >
        <CheckIcon className="size-4" />
      </span>
      <div className="pb-5 sm:pb-0">
        <p
          className={cn(
            "text-sm font-medium",
            !isDone && "text-muted-foreground",
            isCancelledStep && "text-destructive"
          )}
        >
          {step.label}
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {step.completedOn ? formatDate(step.completedOn) : "Pending"}
        </p>
      </div>
    </li>
  )
}

function ProgressCard({
  order,
  actionData,
}: {
  order: LoaderData["order"]
  actionData: ActionData
}) {
  const latestStep = getLatestStep(order.trackingSteps)
  const canUpdate = nextStatusOptionsByStatus[order.status].length > 0

  return (
    <section aria-labelledby="progress-heading" className={cardStyle}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="progress-heading" className="text-base font-semibold">
          Progress
        </h2>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {latestStep.description} {nextStepByStatus[order.status]}
      </p>
      {order.courier && order.trackingNumber && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <TruckIcon aria-hidden="true" className="size-4" />
          {order.courier}
          <span aria-hidden="true">·</span>
          <span className="font-medium break-all text-foreground tabular-nums">
            {order.trackingNumber}
          </span>
        </p>
      )}
      <ol className="mt-6 grid sm:auto-cols-fr sm:grid-flow-col sm:gap-2">
        {order.trackingSteps.map((step, index) => {
          const nextStep = order.trackingSteps[index + 1]
          const isNextDone = nextStep ? nextStep.completedOn !== null : false
          return (
            <ProgressStep
              key={step.label}
              step={step}
              isLast={index === order.trackingSteps.length - 1}
              isNextDone={isNextDone}
            />
          )
        })}
      </ol>

      {actionData && actionData.error && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {actionData.error}
        </p>
      )}
      {canUpdate && (
        <StatusUpdateForm
          key={order.status}
          order={order}
          actionData={actionData}
        />
      )}
      <p className="mt-3 text-sm text-muted-foreground">
        Demo only: updates reset when the server restarts.
      </p>
    </section>
  )
}

function HistoryCard({ order }: { order: LoaderData["order"] }) {
  const doneSteps = order.trackingSteps.filter(
    (step) => step.completedOn !== null
  )

  return (
    <section
      aria-labelledby="history-heading"
      className="rounded-lg border bg-card text-card-foreground"
    >
      <h2 id="history-heading" className="px-5 pt-5 text-base font-semibold">
        Tracking history
      </h2>
      <div className="mt-3 px-2 pb-2">
        <Table>
          <TableHeader>
            <TableRow className="border-b-0 bg-muted hover:bg-muted">
              <TableHead className="h-10 rounded-l-md text-sm">Date</TableHead>
              <TableHead className="h-10 rounded-r-md text-sm sm:rounded-none">
                Update
              </TableHead>
              <TableHead className="hidden h-10 rounded-r-md text-sm sm:table-cell">
                Details
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {doneSteps.map((step) => (
              <TableRow key={step.label}>
                <TableCell className="py-3 align-top text-sm tabular-nums">
                  {step.completedOn && formatDate(step.completedOn)}
                </TableCell>
                <TableCell className="py-3 align-top text-sm whitespace-normal">
                  <p className="font-medium">{step.label}</p>
                  <p className="text-muted-foreground sm:hidden">
                    {step.description}
                  </p>
                </TableCell>
                <TableCell className="hidden py-3 align-top text-sm whitespace-normal text-muted-foreground sm:table-cell">
                  {step.description}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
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
        <div className="flex flex-col gap-4">
          <SummaryCard loaderData={loaderData} />
          <ProgressCard order={order} actionData={actionData} />
          <HistoryCard order={order} />
        </div>
        <div className="flex flex-col gap-4">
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
