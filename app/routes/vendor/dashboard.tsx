import {
  ArrowRightIcon,
  ClockIcon,
  IndianRupeeIcon,
  PackageIcon,
  ReceiptTextIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"
import { data, Link } from "react-router"

import { buttonVariants } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { vendorSalesByMonth, vendorStatsList } from "~/lib/mock-data/dashboard"
import { orderList } from "~/lib/mock-data/orders"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { lowStockLimit } from "~/lib/stock"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/dashboard"

function formatCount(count: number) {
  return count.toLocaleString("en-IN")
}

function pluralize(count: number, word: string) {
  if (count === 1) {
    return `1 ${word}`
  }
  return `${formatCount(count)} ${word}s`
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const vendor = vendorList.find((vendor) => vendor.id === demoUser.vendorId)
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }

  const stats = vendorStatsList.find((stats) => stats.vendorId === vendor.id)
  const totalSales = stats ? stats.totalSales : 0
  const orderCount = stats ? stats.orderCount : 0
  const pendingPayout = stats ? stats.pendingPayout : 0

  const monthlySales = vendorSalesByMonth.filter(
    (month) => month.vendorId === vendor.id
  )
  const latestMonth = monthlySales[monthlySales.length - 1]

  const vendorProducts = productList.filter(
    (product) => product.vendorId === vendor.id
  )
  let outOfStockCount = 0
  let lowStockCount = 0
  for (const product of vendorProducts) {
    if (product.stock === 0) {
      outOfStockCount += 1
    } else if (product.stock <= lowStockLimit) {
      lowStockCount += 1
    }
  }

  const pendingOrders = orderList.filter((order) => {
    const isOpen = order.status === "pending" || order.status === "processing"
    const hasVendorItem = order.items.some(
      (item) => item.vendorId === vendor.id
    )
    return isOpen && hasVendorItem
  })

  const commissionShare = vendor.commissionRate / 100
  const earnings = Math.round(totalSales * (1 - commissionShare))

  return {
    ownerFirstName: vendor.ownerName.split(" ")[0],
    shopName: vendor.name,
    commissionRate: vendor.commissionRate,
    totalSales,
    orderCount,
    salesThisMonth: latestMonth ? latestMonth.sales : 0,
    ordersThisMonth: latestMonth ? latestMonth.orders : 0,
    productCount: vendorProducts.length,
    outOfStockCount,
    lowStockCount,
    pendingOrderCount: pendingOrders.length,
    earnings,
    pendingPayout,
  }
}

export function meta() {
  return [{ title: "Vendor dashboard | Iqraa Mart" }]
}

type StatCardProps = {
  label: string
  value: string
  note: string
  icon: LucideIcon
  isHighlighted?: boolean
  linkTo?: string
  linkLabel?: string
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  isHighlighted = false,
  linkTo,
  linkLabel,
}: StatCardProps) {
  return (
    <Card className="h-full gap-3">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <CardAction>
          <span
            aria-hidden="true"
            className={cn(
              "flex size-9 items-center justify-center rounded-md",
              isHighlighted
                ? "bg-accent text-accent-foreground"
                : "bg-secondary text-secondary-foreground"
            )}
          >
            <Icon className="size-5" />
          </span>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{note}</p>
        {linkTo && linkLabel && (
          <Link
            to={linkTo}
            className="mt-auto inline-flex min-h-11 items-center gap-1 self-start pt-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {linkLabel}
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        )}
      </CardContent>
    </Card>
  )
}

function getStockNote(outOfStockCount: number, lowStockCount: number) {
  if (outOfStockCount === 0 && lowStockCount === 0) {
    return "All products are in stock"
  }
  const noteList: string[] = []
  if (outOfStockCount > 0) {
    noteList.push(`${formatCount(outOfStockCount)} out of stock`)
  }
  if (lowStockCount > 0) {
    noteList.push(`${formatCount(lowStockCount)} low on stock`)
  }
  return noteList.join(", ")
}

export default function VendorDashboard({ loaderData }: Route.ComponentProps) {
  const hasPendingOrders = loaderData.pendingOrderCount > 0

  let pendingNote = "You're all caught up"
  if (hasPendingOrders) {
    pendingNote = "Waiting to be packed or shipped"
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Welcome back, {loaderData.ownerFirstName}
      </h1>
      <p className="mt-1 text-muted-foreground">
        Here's how {loaderData.shopName} is doing.
      </p>

      <ul
        aria-label="Shop summary"
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5"
      >
        <li>
          <StatCard
            label="Total sales"
            value={formatPrice(loaderData.totalSales)}
            note={`${formatPrice(loaderData.salesThisMonth)} so far this month`}
            icon={IndianRupeeIcon}
          />
        </li>
        <li>
          <StatCard
            label="Orders"
            value={formatCount(loaderData.orderCount)}
            note={`${pluralize(loaderData.ordersThisMonth, "order")} so far this month`}
            icon={ReceiptTextIcon}
            linkTo="/vendor/orders"
            linkLabel="View orders"
          />
        </li>
        <li>
          <StatCard
            label="Products"
            value={formatCount(loaderData.productCount)}
            note={getStockNote(
              loaderData.outOfStockCount,
              loaderData.lowStockCount
            )}
            icon={PackageIcon}
            linkTo="/vendor/products"
            linkLabel="Manage products"
          />
        </li>
        <li>
          <StatCard
            label="Pending orders"
            value={formatCount(loaderData.pendingOrderCount)}
            note={pendingNote}
            icon={ClockIcon}
            isHighlighted={hasPendingOrders}
            linkTo={hasPendingOrders ? "/vendor/orders" : undefined}
            linkLabel="Review pending orders"
          />
        </li>
        <li>
          <StatCard
            label="Earnings"
            value={formatPrice(loaderData.earnings)}
            note={`After ${loaderData.commissionRate}% commission. ${formatPrice(loaderData.pendingPayout)} waiting to be paid out.`}
            icon={WalletIcon}
          />
        </li>
      </ul>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your dashboard
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link to="/" className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}>
        Back to store
      </Link>
    </div>
  )
}
