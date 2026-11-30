import { useQuery } from "@tanstack/react-query"
import { CircleCheckIcon, ClockIcon } from "lucide-react"
import { Link, Navigate } from "react-router"

import {
  DeliveryInfo,
  OrderTotals,
  SellerOrderCard,
} from "~/components/shared/order-parts"
import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import { buttonVariants } from "~/components/ui/button"
import { canPayOrder, isOrderCancelled, orderQuery } from "~/lib/api/orders"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { useAppSelector } from "~/store/store"
import type { Route } from "./+types/order-confirmation"

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Order ${params.orderId} | Iqraa Mart` }]
}

function ConfirmationContent({ orderReference }: { orderReference: string }) {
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
  if (isOrderCancelled(order)) {
    return <Navigate to={`/account/orders/${order.order_reference}`} replace />
  }

  const isUnpaid = canPayOrder(order)
  let title = "Thank you, your order is placed"
  let message = "We'll let you know when each shop ships your items."
  if (isUnpaid) {
    title = "Your order is waiting for payment"
    message = "Pay now to confirm it with the shops."
  } else if (order.payment_method === "COD") {
    message = "Please keep the amount ready to pay when it arrives."
  }

  return (
    <>
      <div className="flex flex-col items-center text-center">
        {isUnpaid ? (
          <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <ClockIcon aria-hidden="true" className="size-7" />
          </span>
        ) : (
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <CircleCheckIcon aria-hidden="true" className="size-7" />
          </span>
        )}
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance md:text-5xl">
          {title}
        </h1>
        <p role="status" className="mt-2 max-w-md text-muted-foreground">
          Order {order.order_reference}. {message}
        </p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-4">
          {order.seller_orders.map((sellerOrder) => (
            <SellerOrderCard
              key={sellerOrder.seller_name}
              sellerOrder={sellerOrder}
            />
          ))}
          <DeliveryInfo order={order} />
        </div>
        <div className="flex flex-col gap-3">
          <OrderTotals order={order} />
          {isUnpaid && (
            <Link
              to={`/payment?order=${order.order_reference}`}
              className={cn(buttonVariants(), buttonSizeStyle, "w-full")}
            >
              Pay now
            </Link>
          )}
          <Link
            to={`/account/orders/${order.order_reference}`}
            className={cn(
              buttonVariants({ variant: isUnpaid ? "outline" : "default" }),
              buttonSizeStyle,
              "w-full"
            )}
          >
            Track this order
          </Link>
          <Link
            to="/shop"
            className={cn(
              buttonVariants({ variant: "outline" }),
              buttonSizeStyle,
              "w-full"
            )}
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </>
  )
}

export default function OrderConfirmation({ params }: Route.ComponentProps) {
  const user = useAppSelector((state) => state.auth.user)

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:py-14">
      {user ? (
        <ConfirmationContent orderReference={params.orderId} />
      ) : (
        <SignInPrompt
          title="Sign in to see your order"
          description="Orders are only visible to the account that placed them."
        />
      )}
    </div>
  )
}
