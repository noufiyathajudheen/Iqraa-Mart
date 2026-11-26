import { Link, redirect } from "react-router"

import {
  PaymentResult,
  PaymentResultDialog,
} from "~/components/shared/payment-result"
import { buttonVariants } from "~/components/ui/button"
import { getPaymentMethodName } from "~/lib/cart"
import { getDemoOrder, getShopperSession } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/payment-failed"

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)

  if (!order || order.paymentStatus !== "failed") {
    throw redirect("/cart")
  }

  return {
    orderId: order.id,
    total: order.total,
    paymentMethodName: getPaymentMethodName(order.paymentMethod),
  }
}

export function meta() {
  return [{ title: "Payment failed | Iqraa Mart" }]
}

export default function PaymentFailed({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <PaymentResultDialog
        tone="failed"
        title="Payment failed"
        description="The payment didn't go through. Your cart is still saved."
        total={loaderData.total}
        actionLabel="Try again"
        actionTo="/payment"
      />
      <PaymentResult
        tone="failed"
        title="Payment failed"
        description="Your bank declined the payment. You were not charged, and your cart is still saved."
        orderId={loaderData.orderId}
        total={loaderData.total}
        paymentMethodName={loaderData.paymentMethodName}
      >
        <Link to="/payment" className={cn(buttonVariants(), buttonSizeStyle)}>
          Try again
        </Link>
        <Link
          to="/checkout?step=payment"
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle
          )}
        >
          Use another payment method
        </Link>
      </PaymentResult>
    </>
  )
}
