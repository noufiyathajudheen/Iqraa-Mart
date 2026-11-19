import { LockIcon } from "lucide-react"
import { useState } from "react"
import { data, Link, redirect, useNavigation, useSubmit } from "react-router"

import { Button } from "~/components/ui/button"
import { getPaymentMethodName } from "~/lib/cart"
import {
  clearCheckout,
  commitShopperSession,
  getDemoOrder,
  getShopperSession,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/payment"

type RazorpaySuccessResponse = {
  razorpay_payment_id: string
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  prefill: {
    name: string
    contact: string
    method: string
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

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)

  if (!order) {
    throw redirect("/cart")
  }
  if (order.paymentStatus !== "awaiting" && order.paymentStatus !== "failed") {
    throw redirect(`/order/${order.id}`)
  }

  return {
    orderId: order.id,
    total: order.total,
    paymentMethod: order.paymentMethod,
    paymentMethodName: getPaymentMethodName(order.paymentMethod),
    hasFailedBefore: order.paymentStatus === "failed",
    customerName: order.address.fullName,
    customerPhone: order.address.phone,
  }
}

export function meta() {
  return [{ title: "Payment | Iqraa Mart" }]
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)
  const formData = await request.formData()
  const outcome = String(formData.get("outcome"))

  if (
    !order ||
    (order.paymentStatus !== "awaiting" && order.paymentStatus !== "failed")
  ) {
    return data({ error: "There is no payment waiting." }, { status: 400 })
  }

  let nextPath: string
  if (outcome === "success") {
    session.set("demoOrder", { ...order, paymentStatus: "paid" })
    clearCheckout(session)
    nextPath = "/payment/success"
  } else if (outcome === "pending") {
    session.set("demoOrder", { ...order, paymentStatus: "pending" })
    clearCheckout(session)
    nextPath = "/payment/pending"
  } else if (outcome === "failed") {
    session.set("demoOrder", { ...order, paymentStatus: "failed" })
    nextPath = "/payment/failed"
  } else {
    return data(
      { error: "Choose how the payment should end." },
      { status: 400 }
    )
  }

  return redirect(nextPath, {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

export default function Payment({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const submit = useSubmit()
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const isSubmitting = navigation.state !== "idle"
  const isBusy = isPaymentOpen || isSubmitting

  async function handlePayClick() {
    setErrorMessage("")
    setIsPaymentOpen(true)

    const isScriptLoaded = await loadRazorpayScript()
    if (!isScriptLoaded || !window.Razorpay) {
      setErrorMessage(
        "Could not load Razorpay. Check your internet connection and try again."
      )
      setIsPaymentOpen(false)
      return
    }

    let hasPaymentFailed = false

    const razorpay = new window.Razorpay({
      key: razorpayKeyId,
      amount: Math.round(loaderData.total * 100),
      currency: "INR",
      name: "Iqraa Mart",
      description: `Order ${loaderData.orderId}`,
      prefill: {
        name: loaderData.customerName,
        contact: loaderData.customerPhone,
        method: loaderData.paymentMethod,
      },
      handler: function () {
        submit({ outcome: "success" }, { method: "post" })
      },
      modal: {
        ondismiss: function () {
          if (hasPaymentFailed) {
            submit({ outcome: "failed" }, { method: "post" })
            return
          }
          setIsPaymentOpen(false)
        },
      },
    })

    razorpay.on("payment.failed", function () {
      hasPaymentFailed = true
    })

    razorpay.open()
  }

  let payButtonLabel = `Pay ${formatPrice(loaderData.total)}`
  if (isSubmitting) {
    payButtonLabel = "Confirming payment..."
  } else if (isPaymentOpen) {
    payButtonLabel = "Waiting for Razorpay..."
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 md:py-16">
      <div className="rounded-xl border bg-card text-card-foreground">
        <div className="flex items-center gap-2 border-b px-6 py-4 text-sm text-muted-foreground">
          <LockIcon aria-hidden="true" className="size-4" />
          Secure payment with Razorpay
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="text-sm text-muted-foreground">Amount to pay</h1>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
            {formatPrice(loaderData.total)}
          </p>
          <dl className="mt-4 grid gap-1 text-sm">
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Order ID:</dt>
              <dd className="font-medium tabular-nums">{loaderData.orderId}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Paying with:</dt>
              <dd className="font-medium">{loaderData.paymentMethodName}</dd>
            </div>
          </dl>

          {loaderData.hasFailedBefore && (
            <p
              role="alert"
              className="mt-5 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              Your last payment attempt failed. You were not charged.
            </p>
          )}

          <p className="mt-5 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            A Razorpay window will open to finish your payment. In test mode,
            use Razorpay test cards or UPI IDs. No real money is charged.
          </p>

          {!razorpayKeyId && (
            <p
              role="alert"
              className="mt-5 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              Payments are not set up yet. Add VITE_RAZORPAY_KEY_ID to your .env
              file and restart the dev server.
            </p>
          )}

          <Button
            type="button"
            onClick={handlePayClick}
            disabled={isBusy || !razorpayKeyId}
            className={cn(buttonSizeStyle, "mt-6 h-12 w-full text-base")}
          >
            <LockIcon aria-hidden="true" />
            {payButtonLabel}
          </Button>

          {errorMessage && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {errorMessage}
            </p>
          )}

          {actionData?.error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {actionData.error}
            </p>
          )}

          <Link
            to="/checkout?step=review"
            className="mt-5 inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
          >
            Cancel and go back to checkout
          </Link>
        </div>
      </div>
    </div>
  )
}
