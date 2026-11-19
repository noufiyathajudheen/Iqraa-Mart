import {
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  TruckIcon,
  XIcon,
} from "lucide-react"
import {
  data,
  Form,
  isRouteErrorResponse,
  Link,
  redirect,
  useNavigation,
} from "react-router"

import { AccountNav } from "~/components/shared/account-nav"
import { OrderStatusBadge } from "~/components/shared/order-status-badge"
import { Badge } from "~/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { Button, buttonVariants } from "~/components/ui/button"
import { Checkbox } from "~/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/components/ui/field"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import { Textarea } from "~/components/ui/textarea"
import { addressList } from "~/lib/mock-data/customers"
import { orderList } from "~/lib/mock-data/orders"
import { findProductById } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import {
  commitShopperSession,
  getShopperSession,
  requireDemoRole,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type {
  Address,
  Order,
  OrderRequest,
  OrderRequestType,
  PaymentStatus,
  TrackingStep,
} from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/order-details"

type OrderLine = {
  productId: string
  name: string
  slug: string
  imageUrl: string
  vendorName: string
  price: number
  quantity: number
  lineTotal: number
}

type RequestReason = {
  id: string
  label: string
  needsDetails: boolean
}

type FieldErrors = Record<string, string>

type RequestValues = {
  reason: string
  details: string
  productIds: string[]
}

type RequestActionResult = {
  error: string | null
  fieldErrors: FieldErrors
  values: RequestValues
}

const cancelReasonList: RequestReason[] = [
  { id: "changed-mind", label: "I changed my mind", needsDetails: false },
  { id: "better-price", label: "I found a better price", needsDetails: false },
  { id: "by-mistake", label: "I ordered by mistake", needsDetails: false },
  { id: "too-slow", label: "Delivery is taking too long", needsDetails: false },
  { id: "other", label: "Other reason", needsDetails: true },
]

const returnReasonList: RequestReason[] = [
  { id: "damaged", label: "An item arrived damaged", needsDetails: true },
  { id: "wrong-item", label: "I received the wrong item", needsDetails: true },
  {
    id: "not-as-described",
    label: "It's not as described",
    needsDetails: false,
  },
  { id: "not-needed", label: "I no longer need it", needsDetails: false },
  { id: "other", label: "Other reason", needsDetails: true },
]

const minDetailsLength = 10
const maxDetailsLength = 500

function getReasonList(requestType: OrderRequestType) {
  if (requestType === "cancel") {
    return cancelReasonList
  }
  return returnReasonList
}

function findReasonLabel(orderRequest: OrderRequest) {
  const reason = getReasonList(orderRequest.type).find(
    (reason) => reason.id === orderRequest.reason
  )
  return reason ? reason.label : orderRequest.reason
}

function getCancelBlocker(order: Order) {
  if (order.status === "cancelled") {
    return "This order is already cancelled."
  }
  if (order.status === "shipped" || order.status === "delivered") {
    return "This order has already shipped, so it can't be cancelled. You can request a return once it's delivered."
  }
  return null
}

function getReturnBlocker(order: Order) {
  if (order.status === "cancelled") {
    return "Cancelled orders can't be returned."
  }
  if (order.status !== "delivered") {
    return "You can request a return once your order is delivered."
  }
  return null
}

function getBlocker(order: Order, requestType: OrderRequestType) {
  if (requestType === "cancel") {
    return getCancelBlocker(order)
  }
  return getReturnBlocker(order)
}

function findCustomerOrder(orderId: string, customerId: string) {
  const order = orderList.find(
    (order) => order.id === orderId && order.customerId === customerId
  )
  if (!order) {
    throw data("Order not found", { status: 404 })
  }
  return order
}

function readRequestType(value: string | null) {
  if (value === "cancel" || value === "return") {
    return value
  }
  return null
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "customer")

  const order = findCustomerOrder(params.id, demoUser.id)
  const session = await getShopperSession(request)
  const requestList = session.get("orderRequests") ?? []
  const existingRequest = requestList.find(
    (orderRequest) => orderRequest.orderId === order.id
  )

  const url = new URL(request.url)
  const requestedForm = readRequestType(url.searchParams.get("request"))
  let openForm: OrderRequestType | null = null
  let blockedMessage: string | null = null
  if (requestedForm && !existingRequest) {
    blockedMessage = getBlocker(order, requestedForm)
    if (!blockedMessage) {
      openForm = requestedForm
    }
  }

  const orderLines: OrderLine[] = order.items.map((item) => {
    const product = findProductById(item.productId)
    const vendor = vendorList.find((vendor) => vendor.id === item.vendorId)
    return {
      productId: item.productId,
      name: item.productName,
      slug: product ? product.slug : "",
      imageUrl: product ? product.imageUrl : "",
      vendorName: vendor ? vendor.name : "",
      price: item.price,
      quantity: item.quantity,
      lineTotal: item.price * item.quantity,
    }
  })

  const address = addressList.find(
    (address) =>
      address.id === order.addressId && address.customerId === demoUser.id
  )

  return {
    order,
    orderLines,
    address: address ?? null,
    existingRequest: existingRequest ?? null,
    openForm,
    blockedMessage,
    canCancel: getCancelBlocker(order) === null,
    canReturn: getReturnBlocker(order) === null,
    isJustSubmitted: url.searchParams.get("submitted") === "1",
  }
}

function requestError(
  values: RequestValues,
  error: string | null,
  fieldErrors: FieldErrors
) {
  const result: RequestActionResult = { error, fieldErrors, values }
  return data(result, { status: 400 })
}

function getRequestErrors(
  requestType: OrderRequestType,
  values: RequestValues
) {
  const fieldErrors: FieldErrors = {}

  const reason = getReasonList(requestType).find(
    (reason) => reason.id === values.reason
  )
  if (!reason) {
    fieldErrors.reason = "Choose a reason."
  }

  if (values.details.length > maxDetailsLength) {
    fieldErrors.details = `Keep this under ${maxDetailsLength} characters.`
  } else if (reason && reason.needsDetails) {
    if (values.details.length < minDetailsLength) {
      fieldErrors.details = `Tell us a little more, at least ${minDetailsLength} characters.`
    }
  }

  if (requestType === "return" && values.productIds.length === 0) {
    fieldErrors.productIds = "Choose at least one item to return."
  }

  return fieldErrors
}

function createRequestId() {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `REQ-${randomPart}`
}

export async function action({ request, params }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "customer")
  const order = findCustomerOrder(params.id, demoUser.id)
  const session = await getShopperSession(request)
  const formData = await request.formData()

  const values: RequestValues = {
    reason: String(formData.get("reason") ?? ""),
    details: String(formData.get("details") ?? "").trim(),
    productIds: formData.getAll("productIds").map((value) => String(value)),
  }

  const requestType = readRequestType(String(formData.get("requestType")))
  if (!requestType) {
    return requestError(values, "Something went wrong. Please try again.", {})
  }

  const requestList = session.get("orderRequests") ?? []
  const hasRequest = requestList.some(
    (orderRequest) => orderRequest.orderId === order.id
  )
  if (hasRequest) {
    return requestError(
      values,
      "You've already sent a request for this order.",
      {}
    )
  }

  const blocker = getBlocker(order, requestType)
  if (blocker) {
    return requestError(values, blocker, {})
  }

  const orderProductIds = order.items.map((item) => item.productId)
  const hasUnknownItem = values.productIds.some(
    (productId) => !orderProductIds.includes(productId)
  )
  if (hasUnknownItem) {
    return requestError(values, "Choose items from this order only.", {})
  }

  const fieldErrors = getRequestErrors(requestType, values)
  if (Object.keys(fieldErrors).length > 0) {
    return requestError(values, null, fieldErrors)
  }

  let productIds = orderProductIds
  if (requestType === "return") {
    productIds = values.productIds
  }

  const newRequest: OrderRequest = {
    id: createRequestId(),
    orderId: order.id,
    type: requestType,
    reason: values.reason,
    details: values.details,
    productIds,
    submittedOn: new Date().toISOString(),
  }
  session.set("orderRequests", [...requestList, newRequest])

  return redirect(`/account/orders/${order.id}?submitted=1`, {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Order ${params.id} | Iqraa Mart` }]
}

const cardStyle = "rounded-xl border bg-card p-5 text-card-foreground sm:p-6"

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === "paid") {
    return <Badge className="h-6 px-2.5 text-xs">Paid</Badge>
  }
  if (status === "refunded") {
    return (
      <Badge variant="secondary" className="h-6 px-2.5 text-xs">
        Refunded
      </Badge>
    )
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive" className="h-6 px-2.5 text-xs">
        Failed
      </Badge>
    )
  }
  return (
    <Badge className="h-6 bg-accent px-2.5 text-xs text-accent-foreground">
      Pending
    </Badge>
  )
}

function findCurrentStepIndex(order: Order) {
  if (order.status === "cancelled" || order.status === "delivered") {
    return -1
  }
  return order.trackingSteps.findIndex((step) => step.completedOn === null)
}

type TimelineStepProps = {
  step: TrackingStep
  isCurrent: boolean
  isCancelled: boolean
  isLast: boolean
}

function TimelineStep({
  step,
  isCurrent,
  isCancelled,
  isLast,
}: TimelineStepProps) {
  const isDone = step.completedOn !== null

  let dotStyle = "border-2 bg-card"
  if (isCancelled) {
    dotStyle = "bg-destructive text-destructive-foreground"
  } else if (isDone) {
    dotStyle = "bg-primary text-primary-foreground"
  } else if (isCurrent) {
    dotStyle = "border-2 border-primary bg-secondary"
  }

  return (
    <li
      aria-current={isCurrent ? "step" : undefined}
      className="relative flex gap-4 pb-6 last:pb-0"
    >
      {!isLast && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-7 bottom-1 left-3 w-0.5 -translate-x-1/2",
            isDone ? "bg-primary" : "bg-border"
          )}
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          "relative flex size-6 shrink-0 items-center justify-center rounded-full",
          dotStyle
        )}
      >
        {isCancelled && <XIcon className="size-3.5" />}
        {isDone && !isCancelled && <CheckIcon className="size-3.5" />}
      </span>
      <div className="min-w-0 text-sm">
        <p
          className={cn(
            "font-medium",
            !isDone && !isCurrent && "text-muted-foreground",
            isCancelled && "text-destructive"
          )}
        >
          {step.label}
          {isCurrent && <span className="sr-only"> (next step)</span>}
        </p>
        <p className="text-muted-foreground">{step.description}</p>
        {step.completedOn && (
          <p className="mt-0.5 text-muted-foreground tabular-nums">
            {formatDate(step.completedOn)}
          </p>
        )}
      </div>
    </li>
  )
}

function TrackingSection({ order }: { order: Order }) {
  const currentStepIndex = findCurrentStepIndex(order)
  const lastIndex = order.trackingSteps.length - 1

  return (
    <section aria-labelledby="tracking-heading" className={cardStyle}>
      <h2 id="tracking-heading" className="text-lg font-semibold">
        Tracking
      </h2>
      {order.courier && order.trackingNumber ? (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <TruckIcon aria-hidden="true" className="size-4" />
          {order.courier}
          <span aria-hidden="true">·</span>
          <span>
            Tracking number{" "}
            <span className="font-medium break-all text-foreground tabular-nums">
              {order.trackingNumber}
            </span>
          </span>
        </p>
      ) : (
        order.status !== "cancelled" && (
          <p className="mt-1 text-sm text-muted-foreground">
            Courier and tracking number will appear once your order ships.
          </p>
        )
      )}
      <ol className="mt-5">
        {order.trackingSteps.map((step, index) => (
          <TimelineStep
            key={step.label}
            step={step}
            isCurrent={index === currentStepIndex}
            isCancelled={order.status === "cancelled" && index === lastIndex}
            isLast={index === lastIndex}
          />
        ))}
      </ol>
    </section>
  )
}

function ItemsSection({ orderLines }: { orderLines: OrderLine[] }) {
  return (
    <section aria-labelledby="items-heading" className={cardStyle}>
      <h2 id="items-heading" className="text-lg font-semibold">
        Items
      </h2>
      <ul className="mt-2 divide-y">
        {orderLines.map((line) => (
          <li key={line.productId} className="flex gap-3 py-4 last:pb-0">
            <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
              {line.imageUrl && (
                <img
                  src={line.imageUrl}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">
                {line.slug ? (
                  <Link
                    to={`/product/${line.slug}`}
                    className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:text-primary"
                  >
                    {line.name}
                  </Link>
                ) : (
                  line.name
                )}
              </p>
              {line.vendorName && (
                <p className="text-muted-foreground">
                  Sold by {line.vendorName}
                </p>
              )}
              <p className="text-muted-foreground tabular-nums">
                {formatPrice(line.price)} × {line.quantity}
              </p>
            </div>
            <p className="text-sm font-medium tabular-nums">
              {formatPrice(line.lineTotal)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function AddressSection({ address }: { address: Address | null }) {
  return (
    <section aria-labelledby="address-heading" className={cardStyle}>
      <h2 id="address-heading" className="text-base font-semibold">
        Delivery address
      </h2>
      {address ? (
        <address className="mt-2 text-sm text-muted-foreground not-italic">
          <p className="text-foreground">{address.fullName}</p>
          <p>
            {address.line1}
            {address.line2 && `, ${address.line2}`}
          </p>
          <p>
            {address.city}, {address.state} {address.postalCode}
          </p>
          <p>{address.country}</p>
          <p>{address.phone}</p>
        </address>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          The delivery address for this order is no longer available.
        </p>
      )}
    </section>
  )
}

function PaymentSection({ order }: { order: Order }) {
  return (
    <section aria-labelledby="payment-heading" className={cardStyle}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="payment-heading" className="text-base font-semibold">
          Payment
        </h2>
        <PaymentStatusBadge status={order.paymentStatus} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {order.paymentMethod}
      </p>

      <dl className="mt-4 flex flex-col gap-3 border-t pt-4 text-sm tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="font-medium">{formatPrice(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="font-medium">
            {order.shippingFee === 0 ? "Free" : formatPrice(order.shippingFee)}
          </dd>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">
              Discount{order.couponCode && ` (${order.couponCode})`}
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
      {order.paymentStatus === "refunded" && (
        <p className="mt-3 text-sm text-muted-foreground">
          {formatPrice(order.total)} was refunded to {order.paymentMethod}.
        </p>
      )}
    </section>
  )
}

type MessageBannerProps = {
  message: string
  isError: boolean
}

function MessageBanner({ message, isError }: MessageBannerProps) {
  return (
    <p
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg px-4 py-3 text-sm",
        isError
          ? "bg-destructive/10 text-destructive"
          : "bg-secondary text-secondary-foreground"
      )}
    >
      {isError ? (
        <CircleAlertIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0"
        />
      ) : (
        <CircleCheckIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0"
        />
      )}
      {message}
    </p>
  )
}

type ReasonFieldProps = {
  reasonList: RequestReason[]
  defaultValue: string
  error: string | undefined
}

function ReasonField({ reasonList, defaultValue, error }: ReasonFieldProps) {
  return (
    <FieldSet data-invalid={error ? true : undefined}>
      <FieldLegend variant="label" className="text-sm">
        Reason
      </FieldLegend>
      <RadioGroup
        name="reason"
        defaultValue={defaultValue === "" ? undefined : defaultValue}
        aria-describedby={error ? "reason-error" : undefined}
        className="gap-1"
      >
        {reasonList.map((reason) => (
          <Field
            key={reason.id}
            orientation="horizontal"
            className="min-h-11 items-center"
          >
            <RadioGroupItem
              value={reason.id}
              id={`reason-${reason.id}`}
              aria-invalid={error ? true : undefined}
            />
            <FieldLabel
              htmlFor={`reason-${reason.id}`}
              className="text-sm font-normal"
            >
              {reason.label}
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
      <FieldError id="reason-error" className="text-sm">
        {error}
      </FieldError>
    </FieldSet>
  )
}

type DetailsFieldProps = {
  defaultValue: string
  error: string | undefined
}

function DetailsField({ defaultValue, error }: DetailsFieldProps) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor="request-details" className="text-sm">
        More details
      </FieldLabel>
      <Textarea
        id="request-details"
        name="details"
        rows={4}
        maxLength={maxDetailsLength}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "details-error" : "details-hint"}
        className="min-h-24 px-3 text-base md:text-sm"
      />
      {error ? (
        <FieldError id="details-error" className="text-sm">
          {error}
        </FieldError>
      ) : (
        <FieldDescription id="details-hint" className="text-sm">
          Needed for damaged or wrong items and for other reasons.
        </FieldDescription>
      )}
    </Field>
  )
}

type ReturnItemsFieldProps = {
  orderLines: OrderLine[]
  checkedIds: string[]
  error: string | undefined
}

function ReturnItemsField({
  orderLines,
  checkedIds,
  error,
}: ReturnItemsFieldProps) {
  return (
    <FieldSet data-invalid={error ? true : undefined}>
      <FieldLegend variant="label" className="text-sm">
        Items to return
      </FieldLegend>
      <div className="flex flex-col gap-1">
        {orderLines.map((line) => (
          <Field
            key={line.productId}
            orientation="horizontal"
            className="min-h-11 items-center"
          >
            <Checkbox
              id={`return-${line.productId}`}
              name="productIds"
              value={line.productId}
              defaultChecked={checkedIds.includes(line.productId)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "items-error" : undefined}
            />
            <FieldLabel
              htmlFor={`return-${line.productId}`}
              className="text-sm font-normal"
            >
              {line.name}
              <span className="text-muted-foreground">Qty {line.quantity}</span>
            </FieldLabel>
          </Field>
        ))}
      </div>
      <FieldError id="items-error" className="text-sm">
        {error}
      </FieldError>
    </FieldSet>
  )
}

type RequestFormProps = {
  order: Order
  requestType: OrderRequestType
  orderLines: OrderLine[]
  actionResult: RequestActionResult | undefined
}

function RequestForm({
  order,
  requestType,
  orderLines,
  actionResult,
}: RequestFormProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"
  const isCancel = requestType === "cancel"

  let values: RequestValues = { reason: "", details: "", productIds: [] }
  let fieldErrors: FieldErrors = {}
  let error: string | null = null
  if (actionResult) {
    values = actionResult.values
    fieldErrors = actionResult.fieldErrors
    error = actionResult.error
  } else if (orderLines.length === 1) {
    values.productIds = [orderLines[0].productId]
  }

  let submitLabel = isCancel ? "Send cancel request" : "Send return request"
  if (isSubmitting) {
    submitLabel = "Sending..."
  }

  let introText =
    "Choose what you're sending back. Once the seller approves, we'll email you a return label."
  if (isCancel) {
    introText = `If the seller approves, ${formatPrice(order.total)} goes back to ${order.paymentMethod}.`
  }

  return (
    <section aria-labelledby="request-heading" className={cardStyle}>
      <h2 id="request-heading" className="text-lg font-semibold">
        {isCancel ? "Cancel this order" : "Return items"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{introText}</p>

      <Form
        method="post"
        noValidate
        preventScrollReset
        className="mt-5 flex flex-col gap-6"
      >
        <input type="hidden" name="requestType" value={requestType} />
        {error && <MessageBanner message={error} isError />}
        {!isCancel && (
          <ReturnItemsField
            orderLines={orderLines}
            checkedIds={values.productIds}
            error={fieldErrors.productIds}
          />
        )}
        <ReasonField
          reasonList={getReasonList(requestType)}
          defaultValue={values.reason}
          error={fieldErrors.reason}
        />
        <DetailsField
          defaultValue={values.details}
          error={fieldErrors.details}
        />

        <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
          <Link
            to={`/account/orders/${order.id}`}
            preventScrollReset
            className={cn(
              buttonVariants({ variant: "ghost" }),
              buttonSizeStyle
            )}
          >
            {isCancel ? "Keep my order" : "Go back"}
          </Link>
          <Button
            type="submit"
            variant={isCancel ? "destructive" : "default"}
            disabled={isSubmitting}
            className={buttonSizeStyle}
          >
            {submitLabel}
          </Button>
        </div>
      </Form>
    </section>
  )
}

type RequestStatusProps = {
  orderRequest: OrderRequest
  orderLines: OrderLine[]
  isJustSubmitted: boolean
}

function RequestStatus({
  orderRequest,
  orderLines,
  isJustSubmitted,
}: RequestStatusProps) {
  const isCancel = orderRequest.type === "cancel"
  const returnedLines = orderLines.filter((line) =>
    orderRequest.productIds.includes(line.productId)
  )
  const itemNames = returnedLines.map((line) => line.name)

  let successMessage =
    "Your return request was sent. This is a demo, so the order itself won't change."
  if (isCancel) {
    successMessage =
      "Your cancel request was sent. This is a demo, so the order itself won't change."
  }

  return (
    <section aria-labelledby="request-heading" className={cardStyle}>
      {isJustSubmitted && (
        <div className="mb-5">
          <MessageBanner message={successMessage} isError={false} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="request-heading" className="text-lg font-semibold">
          {isCancel ? "Cancellation requested" : "Return requested"}
        </h2>
        <Badge className="h-6 bg-accent px-2.5 text-xs text-accent-foreground">
          Under review
        </Badge>
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Request ID</dt>
          <dd className="font-medium tabular-nums">{orderRequest.id}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Sent on</dt>
          <dd className="font-medium">
            {formatDate(orderRequest.submittedOn)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Reason</dt>
          <dd className="font-medium">{findReasonLabel(orderRequest)}</dd>
        </div>
        {!isCancel && (
          <div>
            <dt className="text-muted-foreground">Items</dt>
            <dd className="font-medium">{itemNames.join(", ")}</dd>
          </div>
        )}
        {orderRequest.details && (
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Details</dt>
            <dd className="break-words whitespace-pre-line">
              {orderRequest.details}
            </dd>
          </div>
        )}
      </dl>
      <p className="mt-4 text-sm text-muted-foreground">
        The seller usually replies within 2 business days.
      </p>
    </section>
  )
}

type OrderHelpProps = {
  order: Order
  canCancel: boolean
  canReturn: boolean
  blockedMessage: string | null
}

function OrderHelp({
  order,
  canCancel,
  canReturn,
  blockedMessage,
}: OrderHelpProps) {
  if (order.status === "cancelled") {
    return null
  }

  const linkStyle = cn(buttonVariants({ variant: "outline" }), buttonSizeStyle)

  return (
    <section aria-labelledby="help-heading" className={cardStyle}>
      <h2 id="help-heading" className="text-base font-semibold">
        Need help with this order?
      </h2>
      {blockedMessage && (
        <div className="mt-3">
          <MessageBanner message={blockedMessage} isError />
        </div>
      )}
      {!canCancel && !canReturn && !blockedMessage && (
        <p className="mt-1 text-sm text-muted-foreground">
          Your order is on its way. You can request a return once it's
          delivered.
        </p>
      )}
      {(canCancel || canReturn) && (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          {canCancel && (
            <Link
              to={`/account/orders/${order.id}?request=cancel`}
              preventScrollReset
              className={linkStyle}
            >
              Cancel order
            </Link>
          )}
          {canReturn && (
            <Link
              to={`/account/orders/${order.id}?request=return`}
              preventScrollReset
              className={linkStyle}
            >
              Request a return
            </Link>
          )}
        </div>
      )}
    </section>
  )
}

export default function OrderDetails({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { order, orderLines, address, existingRequest, openForm } = loaderData

  let helpSection = (
    <OrderHelp
      order={order}
      canCancel={loaderData.canCancel}
      canReturn={loaderData.canReturn}
      blockedMessage={loaderData.blockedMessage}
    />
  )
  if (existingRequest) {
    helpSection = (
      <RequestStatus
        orderRequest={existingRequest}
        orderLines={orderLines}
        isJustSubmitted={loaderData.isJustSubmitted}
      />
    )
  } else if (openForm) {
    helpSection = (
      <RequestForm
        key={openForm}
        order={order}
        requestType={openForm}
        orderLines={orderLines}
        actionResult={actionData}
      />
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/account" />}>
              My account
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/account/orders" />}>
              My orders
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{order.id}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight tabular-nums">
          Order {order.id}
        </h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-muted-foreground">
        Placed on {formatDate(order.placedOn)}
      </p>

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[15rem_1fr]">
        <AccountNav activePage="orders" />
        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-6 xl:col-span-2">
            {helpSection}
            <TrackingSection order={order} />
            <ItemsSection orderLines={orderLines} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <AddressSection address={address} />
            <PaymentSection order={order} />
          </div>
        </div>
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
          ? "We couldn't find this order in your account."
          : "Please refresh the page or try again in a moment."}
      </p>
      <Link
        to="/account/orders"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to my orders
      </Link>
    </div>
  )
}
