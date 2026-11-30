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
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

const pageStyle = "mx-auto max-w-xl px-4 py-10 md:py-16"

export function meta() {
  return [{ title: "Payment failed | Iqraa Mart" }]
}

export default function PaymentFailed() {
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
  const retryUrl = `/payment?order=${orderReference}`

  if (isOrderPaid(order)) {
    return <Navigate to={`/payment/success?order=${orderReference}`} replace />
  }
  if (!canPayOrder(order)) {
    return <Navigate to={orderUrl} replace />
  }

  const total = toNumber(order.grand_total)

  return (
    <>
      <PaymentResultDialog
        tone="failed"
        title="Payment failed"
        description="The payment didn't go through. Your order is saved, so you can try again."
        total={total}
        actionLabel="Try again"
        actionTo={retryUrl}
      />
      <PaymentResult
        tone="failed"
        title="Payment failed"
        description="The payment didn't go through. Your order is saved, so you can try again."
        orderId={orderReference}
        total={total}
      >
        <Link to={retryUrl} className={cn(buttonVariants(), buttonSizeStyle)}>
          Try again
        </Link>
        <Link
          to={orderUrl}
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle
          )}
        >
          View order
        </Link>
      </PaymentResult>
    </>
  )
}
