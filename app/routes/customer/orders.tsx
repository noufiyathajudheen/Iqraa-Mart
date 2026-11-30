import { useQuery } from "@tanstack/react-query"
import { ChevronRightIcon, PackageIcon } from "lucide-react"
import { Link, useSearchParams } from "react-router"

import { AccountNav } from "~/components/shared/account-nav"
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
import { buttonVariants } from "~/components/ui/button"
import { toNumber } from "~/lib/api/client"
import { orderListQuery } from "~/lib/api/orders"
import type { ApiOrderSummary } from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate, formatPrice, toDisplayName } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

export function meta() {
  return [{ title: "My orders | Iqraa Mart" }]
}

function OrderCard({ order }: { order: ApiOrderSummary }) {
  const detailsUrl = `/account/orders/${order.order_reference}`
  const previewList = order.preview_images.slice(0, 3)
  const itemWord = order.item_count === 1 ? "item" : "items"

  return (
    <article className="relative h-full bg-card p-4 text-card-foreground outline-offset-[-2px] outline-ring transition-colors has-[a:focus-visible]:outline-2 sm:p-5 pointer-fine:hover:bg-muted/60">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold tabular-nums">
            <Link
              to={detailsUrl}
              className="outline-none after:absolute after:inset-0"
            >
              <span className="sr-only">View order </span>
              {order.order_reference}
            </Link>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Placed on {formatDate(order.created_at)}
          </p>
        </div>
        <ApiStatusBadge status={order.status} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        {previewList.length > 0 && (
          <div className="flex shrink-0 -space-x-3">
            {previewList.map((imageUrl) => (
              <img
                key={imageUrl}
                src={imageUrl}
                alt=""
                className="size-20 rounded-lg border-2 border-card bg-muted object-cover"
              />
            ))}
          </div>
        )}
        <div className="min-w-0 text-sm">
          <p className="line-clamp-2 text-base font-medium">
            {order.item_names.map(toDisplayName).join(", ")}
          </p>
          <p className="text-muted-foreground">
            {order.item_count} {itemWord}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4 text-sm">
        <p className="flex items-center gap-2 text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">
            {formatPrice(toNumber(order.grand_total))}
          </span>
          <ApiStatusBadge status={order.payment_status} />
        </p>
        <span
          aria-hidden="true"
          className="flex items-center gap-1 font-medium text-primary"
        >
          View details
          <ChevronRightIcon className="size-4" />
        </span>
      </div>
    </article>
  )
}

function EmptyOrders() {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center">
      <PackageIcon
        aria-hidden="true"
        className="size-10 text-muted-foreground"
      />
      <h2 className="mt-4 text-xl font-semibold">No orders yet</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        When you place an order, it will show up here so you can track it.
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Start shopping
      </Link>
    </div>
  )
}

type OrderPaginationProps = {
  page: number
  hasPrevious: boolean
  hasNext: boolean
}

function OrderPagination({ page, hasPrevious, hasNext }: OrderPaginationProps) {
  if (!hasPrevious && !hasNext) {
    return null
  }

  const linkStyle = cn(buttonVariants({ variant: "outline" }), buttonSizeStyle)

  return (
    <nav
      aria-label="Order pages"
      className="mt-8 flex items-center justify-center gap-4"
    >
      {hasPrevious && (
        <Link to={`/account/orders?page=${page - 1}`} className={linkStyle}>
          Previous
        </Link>
      )}
      <span className="text-sm text-muted-foreground tabular-nums">
        Page {page}
      </span>
      {hasNext && (
        <Link to={`/account/orders?page=${page + 1}`} className={linkStyle}>
          Next
        </Link>
      )}
    </nav>
  )
}

function OrderList() {
  const [searchParams] = useSearchParams()
  let page = Number(searchParams.get("page") ?? 1)
  if (!Number.isInteger(page) || page < 1) {
    page = 1
  }
  const orderResult = useQuery(orderListQuery(page))

  if (orderResult.isPending) {
    return <LoadingState label="Loading your orders" />
  }

  if (orderResult.isError) {
    return (
      <ErrorState
        title="We couldn't load your orders"
        error={orderResult.error}
        onRetry={() => orderResult.refetch()}
      />
    )
  }

  const orderPage = orderResult.data
  if (orderPage.results.length === 0) {
    return <EmptyOrders />
  }

  return (
    <>
      <ul className="grid gap-4">
        {orderPage.results.map((order) => (
          <li
            key={order.order_reference}
            className="overflow-hidden rounded-xl border"
          >
            <OrderCard order={order} />
          </li>
        ))}
      </ul>
      <OrderPagination
        page={page}
        hasPrevious={orderPage.previous !== null}
        hasNext={orderPage.next !== null}
      />
    </>
  )
}

export default function Orders() {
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
            <BreadcrumbLink render={<Link to="/account" />}>
              My account
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>My orders</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageHeader isLarge title="My orders" className="mt-4" />

      <div className="mt-8 flex flex-col gap-8 md:gap-10">
        <AccountNav activePage="orders" />
        <div className="min-w-0">
          {user ? (
            <OrderList />
          ) : (
            <SignInPrompt
              title="Sign in to see your orders"
              description="Your order history and invoices are saved to your account."
            />
          )}
        </div>
      </div>
    </div>
  )
}
