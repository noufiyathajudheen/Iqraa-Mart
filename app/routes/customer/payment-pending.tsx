import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { PaymentResult } from "~/components/shared/payment-result"
import { buttonVariants } from "~/components/ui/button"
import { toNumber } from "~/lib/api/client"
import { orderQuery } from "~/lib/api/orders"
import { endPaymentCheck, hasPaymentCheck } from "~/lib/payment-check"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

const checkEveryMilliseconds = 5000

export function meta() {
  return [{ title: "Payment pending | Iqraa Mart" }]
}

export default function PaymentPending() {
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)
  const [searchParams] = useSearchParams()
  const orderReference = searchParams.get("order") ?? ""
  const orderResult = useQuery({
    ...orderQuery(orderReference),
    enabled: user !== null && orderReference !== "",
    refetchInterval: checkEveryMilliseconds,
  })

  const paymentStatus = orderResult.data
    ? orderResult.data.payment_status.toUpperCase()
    : ""

  useEffect(() => {
    if (paymentStatus === "PAID") {
      endPaymentCheck(orderReference)
      navigate(`/payment/success?order=${orderReference}`, { replace: true })
    } else if (paymentStatus === "FAILED" && !hasPaymentCheck(orderReference)) {
      navigate(`/payment/failed?order=${orderReference}`, { replace: true })
    }
  }, [paymentStatus, orderReference, navigate])

  let total: number | null = null
  if (orderResult.data) {
    total = toNumber(orderResult.data.grand_total)
  }

  return (
    <PaymentResult
      tone="pending"
      title="We're checking your payment"
      description="It isn't confirmed yet, so please don't pay again. This page checks every few seconds, and you can also come back later from your orders."
      orderId={orderReference}
      total={total}
    >
      <Link
        to={`/account/orders/${orderReference}`}
        className={cn(buttonVariants(), buttonSizeStyle)}
      >
        View order
      </Link>
      <Link
        to="/shop"
        className={cn(buttonVariants({ variant: "outline" }), buttonSizeStyle)}
      >
        Continue shopping
      </Link>
    </PaymentResult>
  )
}
