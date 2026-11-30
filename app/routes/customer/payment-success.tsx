import { useQuery } from "@tanstack/react-query"
import { Link, Navigate, useSearchParams } from "react-router"

import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import {
  PaymentResult,
  PaymentResultDialog,
} from "~/components/shared/payment-result"
import { buttonVariants } from "~/components/ui/button"
import { toNumber } from "~/lib/api/client"
import { canPayOrder, isOrderPaid, orderQuery } from "~/lib/api/orders"
import { hasPaymentCheck } from "~/lib/payment-check"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

const pageStyle = "mx-auto max-w-xl px-4 py-10 md:py-16"

export function meta() {
  return [{ title: "Payment successful | Iqraa Mart" }]
}

export default function PaymentSuccess() {
  const user = useAppSelector((state) => state.auth.user)
  const [searchParams] = useSearchParams()
  const orderReference = searchParams.get("order") ?? ""
  const orderResult = useQuery({
    ...orderQuery(orderReference),
    enabled: user !== null && orderReference !== "",
    refetchOnMount: "always",
  })

  if (!user) {
    return (
      <div className={pageStyle}>
        <SignInPrompt
          title="Sign in to see this payment"
          description="Sign in to the account that placed this order."
        />
      </div>
    )
  }

  if (orderReference === "") {
    return <Navigate to="/account/orders" replace />
  }

  if (orderResult.isError) {
    return (
      <div className={pageStyle}>
        <ErrorState
          title="We couldn't check this payment"
          error={orderResult.error}
          onRetry={() => orderResult.refetch()}
        />
      </div>
    )
  }

  if (orderResult.isPending || orderResult.isFetching) {
    return (
      <div className={pageStyle}>
        <LoadingState label="Checking your payment" />
      </div>
    )
  }

  const order = orderResult.data
  const orderUrl = `/account/orders/${orderReference}`

  if (!isOrderPaid(order)) {
    const paymentStatus = order.payment_status.toUpperCase()
    let nextUrl = orderUrl
    if (hasPaymentCheck(orderReference)) {
      nextUrl = `/payment/pending?order=${orderReference}`
    } else if (canPayOrder(order)) {
      nextUrl =
        paymentStatus === "FAILED"
          ? `/payment/failed?order=${orderReference}`
          : `/order/${orderReference}`
    }
    return <Navigate to={nextUrl} replace />
  }

  const total = toNumber(order.grand_total)

  return (
    <>
      <PaymentResultDialog
        tone="success"
        title="Payment successful"
        description={`Your order ${orderReference} is confirmed.`}
        total={total}
        actionLabel="View order"
        actionTo={orderUrl}
      />
      <PaymentResult
        tone="success"
        title="Payment successful"
        description="We received your payment and your order is confirmed."
        orderId={orderReference}
        total={total}
      >
        <Link to={orderUrl} className={cn(buttonVariants(), buttonSizeStyle)}>
          View order
        </Link>
        <Link
          to="/shop"
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle
          )}
        >
          Continue shopping
        </Link>
      </PaymentResult>
    </>
  )
}
