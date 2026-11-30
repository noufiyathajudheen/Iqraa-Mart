import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  CheckIcon,
  CircleIcon,
  DownloadIcon,
  LockIcon,
  ShoppingBagIcon,
  TruckIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"

import { AccountNav } from "~/components/shared/account-nav"
import {
  DeliveryInfo,
  OrderTotals,
  SellerOrderCard,
} from "~/components/shared/order-parts"
import { ApiStatusBadge } from "~/components/shared/order-status-badge"
import { PageHeader } from "~/components/shared/page-header"
import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { Button, buttonVariants } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { toast } from "~/components/ui/toast"
import { addCartItem } from "~/lib/api/cart"
import { getProduct } from "~/lib/api/catalog"
import { getErrorMessage, toNumber } from "~/lib/api/client"
import {
  cancelOrder,
  canPayOrder,
  getInvoiceUrl,
  isOrderCancelled,
  isOrderPaid,
  orderQuery,
  requestReturn,
} from "~/lib/api/orders"
import type { ApiOrder, ApiOrderRequest } from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate, formatPrice, toDisplayName } from "~/lib/utils"
import { useAppSelector } from "~/store/store"
import type { Route } from "./+types/order-details"

type RequestType = "cancel" | "return"

type RequestReason = {
  label: string
  needsDetails: boolean
}

const cancelReasonList: RequestReason[] = [
  { label: "Changed my mind", needsDetails: false },
  { label: "Found a better price", needsDetails: false },
  { label: "Ordered by mistake", needsDetails: false },
  { label: "Delivery too slow", needsDetails: false },
  { label: "Other", needsDetails: true },
]

const returnReasonList: RequestReason[] = [
  { label: "Arrived damaged", needsDetails: true },
  { label: "Wrong item", needsDetails: true },
  { label: "Not as described", needsDetails: false },
  { label: "No longer needed", needsDetails: false },
  { label: "Other", needsDetails: true },
]

const minDetailsLength = 10
const maxDetailsLength = 500

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Order ${params.id} | Iqraa Mart` }]
}

function TrackingTimeline({ order }: { order: ApiOrder }) {
  const isCancelled = isOrderCancelled(order)
  const stepList = isCancelled
    ? order.tracking_steps.filter((step) => step.completed)
    : order.tracking_steps

  if (order.tracking_steps.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="tracking-heading"
      className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <h2 id="tracking-heading" className="text-sm font-semibold">
        Tracking
      </h2>
      {order.courier && order.tracking_number && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <TruckIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="font-medium">{order.courier}</span>
          <span className="text-muted-foreground">
            Tracking number{" "}
            <span className="font-medium text-foreground">
              {order.tracking_number}
            </span>
          </span>
        </p>
      )}
      <ol className="mt-4 flex flex-col gap-4">
        {stepList.map((step) => (
          <li key={step.label} className="flex items-start gap-3 text-sm">
            {step.completed ? (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <CheckIcon aria-hidden="true" className="size-3.5" />
              </span>
            ) : (
              <span className="flex size-6 shrink-0 items-center justify-center text-muted-foreground">
                <CircleIcon aria-hidden="true" className="size-4" />
              </span>
            )}
            <div>
              <p
                className={cn(
                  "font-medium",
                  !step.completed && "text-muted-foreground"
                )}
              >
                {step.label}
                {!step.completed && <span className="sr-only"> (not yet)</span>}
              </p>
              {step.completed_at && (
                <time
                  dateTime={step.completed_at}
                  className="text-muted-foreground"
                >
                  {formatDate(step.completed_at)}
                </time>
              )}
            </div>
          </li>
        ))}
        {isCancelled && (
          <li className="flex items-start gap-3 text-sm">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <XIcon aria-hidden="true" className="size-3.5" />
            </span>
            <p className="pt-0.5 font-medium">Cancelled</p>
          </li>
        )}
      </ol>
    </section>
  )
}

function RefundNotice({ order }: { order: ApiOrder }) {
  const paymentStatus = order.payment_status.toUpperCase()
  const total = formatPrice(toNumber(order.grand_total))

  let message = ""
  if (paymentStatus === "REFUNDED") {
    message = `${total} was refunded to the way you paid.`
  } else if (isOrderCancelled(order)) {
    if (paymentStatus === "PAID") {
      message = `You paid ${total}. It hasn't been refunded yet, and the status here changes once it is.`
    } else if (order.payment_method === "COD") {
      message = "There's nothing to refund, because you hadn't paid yet."
    } else {
      message =
        "We have no confirmed payment for this order, so there's nothing to refund."
    }
  }

  if (message === "") {
    return null
  }

  return (
    <section
      aria-labelledby="refund-heading"
      className="rounded-xl border bg-card p-4 text-sm text-card-foreground"
    >
      <h2 id="refund-heading" className="font-semibold">
        Refund
      </h2>
      <p className="mt-1 text-muted-foreground">{message}</p>
    </section>
  )
}

async function addOrderToCart(order: ApiOrder) {
  const itemList = order.seller_orders.flatMap(
    (sellerOrder) => sellerOrder.items
  )
  const skippedNames: string[] = []

  for (const item of itemList) {
    try {
      const product = await getProduct(item.product_slug)
      const variant = product.variants.find(
        (option) => option.sku === item.variant_sku
      )
      if (!variant || variant.stock_quantity === 0) {
        skippedNames.push(toDisplayName(item.product_name))
        continue
      }
      const quantity = Math.min(item.quantity, variant.stock_quantity)
      await addCartItem(variant.id, quantity)
    } catch {
      skippedNames.push(toDisplayName(item.product_name))
    }
  }

  return { skippedNames, addedCount: itemList.length - skippedNames.length }
}

function BuyAgainButton({ order }: { order: ApiOrder }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const buyAgainMutation = useMutation({
    mutationFn: () => addOrderToCart(order),
    onSuccess(result) {
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      if (result.skippedNames.length > 0) {
        toast.add({
          title: "Some items couldn't be added",
          description: result.skippedNames.join(", "),
          type: "error",
        })
      }
      if (result.addedCount > 0) {
        navigate("/cart")
      }
    },
  })

  return (
    <Button
      type="button"
      variant="outline"
      disabled={buyAgainMutation.isPending}
      onClick={() => buyAgainMutation.mutate()}
      className={cn(buttonSizeStyle, "w-full")}
    >
      <ShoppingBagIcon aria-hidden="true" />
      {buyAgainMutation.isPending ? "Adding to cart..." : "Buy again"}
    </Button>
  )
}

type RequestFormProps = {
  order: ApiOrder
  requestType: RequestType
  onClose: () => void
}

function RequestForm({ order, requestType, onClose }: RequestFormProps) {
  const queryClient = useQueryClient()
  const reasonList =
    requestType === "cancel" ? cancelReasonList : returnReasonList
  const [reasonLabel, setReasonLabel] = useState("")
  const [details, setDetails] = useState("")
  const [itemIdList, setItemIdList] = useState<string[]>([])
  const [formError, setFormError] = useState("")

  const itemList = order.seller_orders.flatMap(
    (sellerOrder) => sellerOrder.items
  )
  const chosenReason = reasonList.find((reason) => reason.label === reasonLabel)

  const requestMutation = useMutation({
    mutationFn: () => {
      if (requestType === "cancel") {
        return cancelOrder(order.order_reference, {
          reason: reasonLabel,
          details: details.trim(),
        })
      }
      return requestReturn(order.order_reference, {
        reason: reasonLabel,
        details: details.trim(),
        item_ids: itemIdList,
      })
    },
    onSuccess(response) {
      queryClient.invalidateQueries({
        queryKey: ["order", order.order_reference],
      })
      queryClient.invalidateQueries({ queryKey: ["orders"] })
      toast.add({ title: response.message, type: "success" })
      onClose()
    },
  })

  function toggleItem(itemId: string) {
    if (itemIdList.includes(itemId)) {
      setItemIdList(itemIdList.filter((id) => id !== itemId))
    } else {
      setItemIdList([...itemIdList, itemId])
    }
  }

  function getFormError() {
    if (!chosenReason) {
      return "Choose a reason."
    }
    const detailsLength = details.trim().length
    if (chosenReason.needsDetails && detailsLength < minDetailsLength) {
      return `Tell us a little more, at least ${minDetailsLength} characters.`
    }
    if (requestType === "return" && itemIdList.length === 0) {
      return "Choose at least one item to return."
    }
    return ""
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = getFormError()
    setFormError(error)
    if (error) {
      return
    }
    requestMutation.mutate()
  }

  let errorMessage = formError
  if (!errorMessage && requestMutation.isError) {
    errorMessage = getErrorMessage(requestMutation.error)
  }

  const isCancel = requestType === "cancel"
  let submitLabel = isCancel ? "Cancel order" : "Request return"
  if (requestMutation.isPending) {
    submitLabel = "Sending..."
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border bg-card p-4 text-card-foreground"
    >
      <fieldset>
        <legend className="text-sm font-medium">
          {isCancel ? "Why are you cancelling?" : "Why are you returning?"}
        </legend>
        <div className="mt-2 flex flex-col">
          {reasonList.map((reason) => (
            <label
              key={reason.label}
              className="flex min-h-10 cursor-pointer items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name={`${requestType}-reason`}
                value={reason.label}
                checked={reason.label === reasonLabel}
                onChange={() => setReasonLabel(reason.label)}
                className="size-4 accent-primary"
              />
              {reason.label}
            </label>
          ))}
        </div>
      </fieldset>

      {!isCancel && (
        <fieldset className="mt-3">
          <legend className="text-sm font-medium">Items to return</legend>
          <div className="mt-2 flex flex-col">
            {itemList.map((item) => (
              <label
                key={item.id}
                className="flex min-h-10 cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={itemIdList.includes(item.id)}
                  onChange={() => toggleItem(item.id)}
                  className="size-4 accent-primary"
                />
                <span className="min-w-0 truncate">
                  {toDisplayName(item.product_name)}
                  {item.variant_label && ` (${item.variant_label})`}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <label
        htmlFor={`${requestType}-details`}
        className="mt-3 block text-sm font-medium"
      >
        Tell us more{" "}
        {!chosenReason?.needsDetails && (
          <span className="font-normal text-muted-foreground">(optional)</span>
        )}
      </label>
      <Textarea
        id={`${requestType}-details`}
        value={details}
        onChange={(event) => setDetails(event.target.value)}
        maxLength={maxDetailsLength}
        className="mt-1.5 min-h-20 text-base md:text-sm"
      />

      {errorMessage && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className={cn(buttonSizeStyle, "flex-1")}
        >
          {isCancel ? "Keep order" : "Close"}
        </Button>
        <Button
          type="submit"
          variant={isCancel ? "destructive" : "default"}
          disabled={requestMutation.isPending}
          className={cn(buttonSizeStyle, "flex-1")}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

function RequestSummary({ request }: { request: ApiOrderRequest }) {
  let title = "Request sent"
  if (request.type) {
    const typeWord = request.type.toLowerCase().includes("return")
      ? "Return"
      : "Cancellation"
    title = `${typeWord} requested`
  }

  return (
    <section className="rounded-xl border bg-card p-4 text-sm text-card-foreground">
      <h2 className="flex flex-wrap items-center gap-2 font-semibold">
        {title}
        {request.status && <ApiStatusBadge status={request.status} />}
      </h2>
      {request.reason && (
        <p className="mt-1 text-muted-foreground">Reason: {request.reason}</p>
      )}
      {request.details && (
        <p className="mt-1 text-muted-foreground">{request.details}</p>
      )}
      {request.created_at && (
        <p className="mt-1 text-muted-foreground">
          Sent on {formatDate(request.created_at)}
        </p>
      )}
    </section>
  )
}

function OrderActions({ order }: { order: ApiOrder }) {
  const [openForm, setOpenForm] = useState<RequestType | null>(null)

  return (
    <div className="flex flex-col gap-3">
      {canPayOrder(order) && (
        <Link
          to={`/payment?order=${order.order_reference}`}
          className={cn(buttonVariants(), buttonSizeStyle, "w-full")}
        >
          <LockIcon aria-hidden="true" />
          Pay now
        </Link>
      )}
      {isOrderPaid(order) && (
        <a
          href={getInvoiceUrl(order.order_reference)}
          download={`Invoice_${order.order_reference}.pdf`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle,
            "w-full"
          )}
        >
          <DownloadIcon aria-hidden="true" />
          Download invoice
        </a>
      )}

      {!canPayOrder(order) && <BuyAgainButton order={order} />}

      {order.request && <RequestSummary request={order.request} />}

      {!order.request && openForm && (
        <RequestForm
          order={order}
          requestType={openForm}
          onClose={() => setOpenForm(null)}
        />
      )}

      {!order.request && !openForm && order.can_cancel && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpenForm("cancel")}
          className={cn(buttonSizeStyle, "w-full")}
        >
          Cancel order
        </Button>
      )}
      {!order.request && !openForm && order.can_return && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpenForm("return")}
          className={cn(buttonSizeStyle, "w-full")}
        >
          Request a return
        </Button>
      )}
    </div>
  )
}

function OrderView({ orderReference }: { orderReference: string }) {
  const orderResult = useQuery(orderQuery(orderReference))

  if (orderResult.isPending) {
    return <LoadingState label="Loading your order" />
  }

  if (orderResult.isError) {
    return (
      <ErrorState
        title="We couldn't load this order"
        error={orderResult.error}
        onRetry={() => orderResult.refetch()}
      />
    )
  }

  const order = orderResult.data

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <ApiStatusBadge status={order.status} />
        <span>Placed on {formatDate(order.created_at)}</span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem] lg:gap-12">
        <div className="flex flex-col gap-4">
          <TrackingTimeline order={order} />
          {order.seller_orders.map((sellerOrder) => (
            <SellerOrderCard
              key={sellerOrder.seller_name}
              sellerOrder={sellerOrder}
              canReview={order.status.toUpperCase() === "DELIVERED"}
            />
          ))}
          <DeliveryInfo order={order} />
        </div>
        <div className="flex flex-col gap-4">
          <OrderTotals order={order} />
          <RefundNotice order={order} />
          <OrderActions order={order} />
        </div>
      </div>
    </div>
  )
}

export default function OrderDetails({ params }: Route.ComponentProps) {
  const user = useAppSelector((state) => state.auth.user)

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/account/orders" />}>
              My orders
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{params.id}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageHeader isLarge title={`Order ${params.id}`} className="mt-4" />

      <div className="mt-8 flex flex-col gap-8 md:gap-10">
        <AccountNav activePage="orders" />
        <div className="min-w-0">
          {user ? (
            <OrderView orderReference={params.id} />
          ) : (
            <SignInPrompt
              title="Sign in to see this order"
              description="Orders and invoices are only visible to the account that placed them."
            />
          )}
        </div>
      </div>
    </div>
  )
}
