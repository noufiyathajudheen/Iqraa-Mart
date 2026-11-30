import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { LockIcon } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import { SummaryRow } from "~/components/shared/summary"
import { Button, buttonVariants } from "~/components/ui/button"
import { ApiError, getErrorMessage, toNumber } from "~/lib/api/client"
import {
  canPayOrder,
  isOrderCancelled,
  isOrderPaid,
  orderQuery,
} from "~/lib/api/orders"
import { createRazorpayOrder, verifyRazorpayPayment } from "~/lib/api/payments"
import type { ApiOrder, RazorpayVerifyInput } from "~/lib/api/types"
import {
  endPaymentCheck,
  hasPaymentCheck,
  startPaymentCheck,
} from "~/lib/payment-check"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import { checkoutReset } from "~/store/checkout-slice"
import { useAppDispatch, useAppSelector } from "~/store/store"

type RazorpaySuccessResponse = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  order_id: string
  name: string
  description: string
  prefill: {
    name: string
    email: string
    contact: string
  }
  handler: (response: RazorpaySuccessResponse) => void
  modal: {
    ondismiss: () => void
  }
}

type RazorpayCheckout = {
  open: () => void
  on: (eventName: string, callback: () => void) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayCheckout
  }
}

const razorpayScriptUrl = "https://checkout.razorpay.com/v1/checkout.js"
const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID ?? ""
const maxVerifyRetries = 3
const verifyRetryDelay = 1500
const pendingStatusList = ["PENDING", "PENDING_PAYMENT", "PROCESSING"]

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement("script")
    script.src = razorpayScriptUrl
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export function meta() {
  return [{ title: "Payment | Iqraa Mart" }]
}

function shouldRetryVerify(failureCount: number, error: Error) {
  const isServerProblem =
    error instanceof ApiError && (error.status === 0 || error.status >= 500)
  return isServerProblem && failureCount < maxVerifyRetries
}

type CheckingNoticeProps = {
  orderReference: string
  onPayAgain: () => void
}

function CheckingNotice({ orderReference, onPayAgain }: CheckingNoticeProps) {
  return (
    <div className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">
        We're still checking your last payment
      </h1>
      <p className="mt-2 text-muted-foreground">
        You may already have paid for {orderReference}. Check your bank or UPI
        app first, so you don't pay twice.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          to={`/payment/pending?order=${orderReference}`}
          className={cn(buttonVariants(), buttonSizeStyle)}
        >
          Check my payment
        </Link>
        <Button
          type="button"
          variant="outline"
          onClick={onPayAgain}
          className={buttonSizeStyle}
        >
          I wasn't charged, pay again
        </Button>
      </div>
    </div>
  )
}

function PaymentPanel({ order }: { order: ApiOrder }) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const user = useAppSelector((state) => state.auth.user)
  const [isPopupOpen, setIsPopupOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const orderReference = order.order_reference
  const total = toNumber(order.grand_total)

  const createMutation = useMutation({
    mutationFn: () => createRazorpayOrder(orderReference),
  })

  const verifyMutation = useMutation({
    mutationFn: (input: RazorpayVerifyInput) => verifyRazorpayPayment(input),
    retry: shouldRetryVerify,
    retryDelay: verifyRetryDelay,
    networkMode: "always",
    onSuccess(response) {
      dispatch(checkoutReset())
      queryClient.invalidateQueries({ queryKey: ["order", orderReference] })
      queryClient.invalidateQueries({ queryKey: ["orders"] })
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      const status = (response.status ?? "").toUpperCase()
      if (pendingStatusList.includes(status)) {
        navigate(`/payment/pending?order=${orderReference}`)
        return
      }
      endPaymentCheck(orderReference)
      navigate(`/payment/success?order=${orderReference}`)
    },
    onError() {
      queryClient.invalidateQueries({ queryKey: ["order", orderReference] })
      navigate(`/payment/pending?order=${orderReference}`)
    },
  })

  async function handlePayClick() {
    setErrorMessage("")
    setIsPopupOpen(true)

    const isScriptLoaded = await loadRazorpayScript()
    if (!isScriptLoaded || !window.Razorpay) {
      setErrorMessage(
        "Could not load Razorpay. Check your internet connection and try again."
      )
      setIsPopupOpen(false)
      return
    }

    let razorpayOrder
    try {
      razorpayOrder = await createMutation.mutateAsync()
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      setIsPopupOpen(false)
      return
    }

    let hasPaymentFailed = false

    const razorpay = new window.Razorpay({
      key: razorpayOrder.key_id || razorpayKeyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      order_id: razorpayOrder.razorpay_order_id,
      name: "Iqraa Mart",
      description: `Order ${orderReference}`,
      prefill: {
        name: user ? user.fullName : "",
        email: user ? user.email : "",
        contact: order.shipping_address.phone_number,
      },
      handler: function (response) {
        hasPaymentFailed = false
        startPaymentCheck(orderReference)
        verifyMutation.mutate({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        })
      },
      modal: {
        ondismiss: function () {
          if (hasPaymentFailed) {
            navigate(`/payment/failed?order=${orderReference}`)
            return
          }
          setIsPopupOpen(false)
        },
      },
    })

    razorpay.on("payment.failed", function () {
      hasPaymentFailed = true
    })

    razorpay.open()
  }

  const isBusy = isPopupOpen || verifyMutation.isPending

  let payButtonLabel = `Pay ${formatPrice(total)}`
  if (verifyMutation.isPending) {
    payButtonLabel = "Confirming payment..."
  } else if (isPopupOpen) {
    payButtonLabel = "Waiting for Razorpay..."
  }

  return (
    <div className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">Amount to pay</h1>
      <p className="mt-2 text-5xl font-semibold tracking-tight tabular-nums">
        {formatPrice(total)}
      </p>
      <dl className="mt-5 border-t border-input pt-4">
        <SummaryRow label="Order" value={orderReference} />
        <SummaryRow label="Paying with" value="Razorpay" />
      </dl>

      <p className="mt-5 rounded-lg bg-card px-4 py-3 text-sm text-muted-foreground">
        A Razorpay window will open to finish your payment. In test mode, use
        Razorpay test cards or UPI IDs. No real money is charged.
      </p>

      <Button
        type="button"
        onClick={handlePayClick}
        disabled={isBusy}
        className={cn(buttonSizeStyle, "mt-6 h-14 w-full text-base")}
      >
        <LockIcon aria-hidden="true" />
        {payButtonLabel}
      </Button>

      {errorMessage && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <Link
        to={`/account/orders/${orderReference}`}
        className="mt-5 inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
      >
        Pay later and view the order
      </Link>
    </div>
  )
}

function NothingToPayNotice({ order }: { order: ApiOrder }) {
  let title = "There's nothing to pay online"
  let message = "Open the order to see its payment status."
  if (isOrderCancelled(order)) {
    title = "This order was cancelled"
    message = "A cancelled order can't be paid for."
  } else if (isOrderPaid(order)) {
    title = "This order is already paid"
    message = "There's nothing more to pay."
  } else if (order.payment_method === "COD") {
    title = "This order is cash on delivery"
    message = "Pay when your order arrives."
  }

  return (
    <div className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">
        Order {order.order_reference}. {message}
      </p>
      <Link
        to={`/account/orders/${order.order_reference}`}
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        View order
      </Link>
    </div>
  )
}

function PaymentContent({ orderReference }: { orderReference: string }) {
  const orderResult = useQuery(orderQuery(orderReference))
  const [isPayingAgain, setIsPayingAgain] = useState(false)

  if (orderResult.isPending) {
    return (
      <div className="p-6 sm:p-8">
        <LoadingState label="Loading your order" />
      </div>
    )
  }

  if (orderResult.isError) {
    return (
      <div className="p-6 sm:p-8">
        <ErrorState
          title="We couldn't load this order"
          error={orderResult.error}
          onRetry={() => orderResult.refetch()}
        />
      </div>
    )
  }

  if (!canPayOrder(orderResult.data)) {
    return <NothingToPayNotice order={orderResult.data} />
  }

  if (!isPayingAgain && hasPaymentCheck(orderReference)) {
    return (
      <CheckingNotice
        orderReference={orderReference}
        onPayAgain={() => setIsPayingAgain(true)}
      />
    )
  }

  return <PaymentPanel order={orderResult.data} />
}

export default function Payment() {
  const user = useAppSelector((state) => state.auth.user)
  const [searchParams] = useSearchParams()
  const orderReference = searchParams.get("order") ?? ""

  return (
    <div className="mx-auto max-w-xl px-4 py-10 md:py-16">
      {!user && (
        <SignInPrompt
          title="Sign in to pay"
          description="Sign in to the account that placed this order."
        />
      )}
      {user && orderReference === "" && (
        <div className="rounded-xl bg-muted px-6 py-16 text-center">
          <h1 className="text-xl font-semibold">No order to pay for</h1>
          <p className="mt-1 text-muted-foreground">
            Place an order from checkout first.
          </p>
          <Link
            to="/cart"
            className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
          >
            Go to cart
          </Link>
        </div>
      )}
      {user && orderReference !== "" && (
        <div className="overflow-hidden rounded-xl bg-muted">
          <div className="flex items-center gap-2 border-b border-input px-6 py-4 text-sm text-muted-foreground">
            <LockIcon aria-hidden="true" className="size-4" />
            Secure payment with Razorpay
          </div>
          <PaymentContent orderReference={orderReference} />
        </div>
      )}
    </div>
  )
}
