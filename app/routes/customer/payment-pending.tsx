import { Form, Link, redirect, useNavigation } from "react-router"

import { PaymentResult } from "~/components/shared/payment-result"
import { Button, buttonVariants } from "~/components/ui/button"
import { getPaymentMethodName } from "~/lib/cart"
import {
  commitShopperSession,
  getDemoOrder,
  getShopperSession,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/payment-pending"

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)

  if (!order || order.paymentStatus !== "pending") {
    throw redirect("/")
  }

  return {
    orderId: order.id,
    total: order.total,
    paymentMethodName: getPaymentMethodName(order.paymentMethod),
  }
}

export function meta() {
  return [{ title: "Payment pending | Iqraa Mart" }]
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getShopperSession(request)
  const order = getDemoOrder(session)

  if (!order || order.paymentStatus !== "pending") {
    throw redirect("/")
  }

  session.set("demoOrder", { ...order, paymentStatus: "paid" })
  return redirect("/payment/success", {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

export default function PaymentPending({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation()
  const isChecking = navigation.state !== "idle"

  return (
    <PaymentResult
      tone="pending"
      title="Payment pending"
      description="Your order is placed. We're waiting for your bank to confirm the payment, which can take a few minutes."
      orderId={loaderData.orderId}
      total={loaderData.total}
      paymentMethodName={loaderData.paymentMethodName}
    >
      <Form method="post">
        <Button
          type="submit"
          disabled={isChecking}
          className={cn(buttonSizeStyle, "w-full")}
        >
          {isChecking ? "Checking..." : "Check payment status"}
        </Button>
      </Form>
      <Link
        to={`/order/${loaderData.orderId}`}
        className={cn(buttonVariants({ variant: "outline" }), buttonSizeStyle)}
      >
        View order
      </Link>
    </PaymentResult>
  )
}
