import { ChevronRightIcon, PackageIcon } from "lucide-react"
import { Link } from "react-router"

import { AccountNav } from "~/components/shared/account-nav"
import { OrderStatusBadge } from "~/components/shared/order-status-badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { buttonVariants } from "~/components/ui/button"
import { orderList } from "~/lib/mock-data/orders"
import { findProductById } from "~/lib/mock-data/products"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { OrderStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/orders"
import { PageHeader } from "~/components/shared/page-header"

type ItemPreview = {
  productId: string
  name: string
  imageUrl: string
}

type OrderSummary = {
  id: string
  placedOn: string
  status: OrderStatus
  total: number
  itemCount: number
  itemNames: string
  previewList: ItemPreview[]
}

const maxPreviewCount = 3

function describeItems(nameList: string[]) {
  if (nameList.length === 1) {
    return nameList[0]
  }
  const otherCount = nameList.length - 1
  return `${nameList[0]} and ${otherCount} more`
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "customer")

  const customerOrders = orderList.filter(
    (order) => order.customerId === demoUser.id
  )
  const newestFirst = [...customerOrders].sort((first, second) =>
    second.placedOn.localeCompare(first.placedOn)
  )

  const orderSummaryList: OrderSummary[] = newestFirst.map((order) => {
    let itemCount = 0
    const previewList: ItemPreview[] = []
    for (const item of order.items) {
      itemCount += item.quantity
      const product = findProductById(item.productId)
      if (product && previewList.length < maxPreviewCount) {
        previewList.push({
          productId: product.id,
          name: item.productName,
          imageUrl: product.imageUrl,
        })
      }
    }

    return {
      id: order.id,
      placedOn: order.placedOn,
      status: order.status,
      total: order.total,
      itemCount,
      itemNames: describeItems(order.items.map((item) => item.productName)),
      previewList,
    }
  })

  return { orderSummaryList }
}

export function meta() {
  return [{ title: "My orders | Iqraa Mart" }]
}

function OrderCard({ order }: { order: OrderSummary }) {
  const detailsUrl = `/account/orders/${order.id}`
  let itemCountText = `${order.itemCount} items`
  if (order.itemCount === 1) {
    itemCountText = "1 item"
  }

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
              {order.id}
            </Link>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Placed on {formatDate(order.placedOn)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="flex shrink-0 -space-x-3">
          {order.previewList.map((preview) => (
            <img
              key={preview.productId}
              src={preview.imageUrl}
              alt=""
              loading="lazy"
              className="size-12 rounded-sm border-2 border-card bg-muted object-cover sm:size-14"
            />
          ))}
        </div>
        <p className="min-w-0 text-sm">
          <span className="line-clamp-2">{order.itemNames}</span>
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-dashed pt-3 text-sm">
        <p className="text-muted-foreground">
          {itemCountText} ·{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {formatPrice(order.total)}
          </span>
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
    <div className="flex flex-col items-center border border-dashed px-6 py-16 text-center">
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

export default function Orders({ loaderData }: Route.ComponentProps) {
  const { orderSummaryList } = loaderData

  let countText = `${orderSummaryList.length} orders`
  if (orderSummaryList.length === 1) {
    countText = "1 order"
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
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

      <PageHeader
        title="My orders"
        description={orderSummaryList.length > 0 ? countText : undefined}
        className="mt-4"
      />

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[15rem_1fr]">
        <AccountNav activePage="orders" />
        <div className="min-w-0">
          {orderSummaryList.length === 0 ? (
            <EmptyOrders />
          ) : (
            <ul className="grid gap-4 lg:grid-cols-2">
              {orderSummaryList.map((order) => (
                <li
                  key={order.id}
                  className="overflow-hidden rounded-lg border"
                >
                  <OrderCard order={order} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your orders
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link to="/" className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}>
        Back to home
      </Link>
    </div>
  )
}
