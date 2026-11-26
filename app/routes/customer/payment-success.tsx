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
import type { Route } from "./+types/payment-success"

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)

  if (!order || order.paymentStatus !== "paid") {
    throw redirect("/")
  }

  return {
    orderId: order.id,
    total: order.total,
    paymentMethodName: getPaymentMethodName(order.paymentMethod),
  }
}

export function meta() {
  return [{ title: "Payment successful | Iqraa Mart" }]
}

export default function PaymentSuccess({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <PaymentResultDialog
        tone="success"
        title="Payment successful"
        description={`Your order ${loaderData.orderId} is confirmed.`}
        total={loaderData.total}
        actionLabel="View order"
        actionTo={`/order/${loaderData.orderId}`}
      />
      <PaymentResult
        tone="success"
        title="Payment successful"
        description="We received your payment and your order is confirmed."
        orderId={loaderData.orderId}
        total={loaderData.total}
        paymentMethodName={loaderData.paymentMethodName}
      >
        <Link
          to={`/order/${loaderData.orderId}`}
          className={cn(buttonVariants(), buttonSizeStyle)}
        >
          View order confirmation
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
