import { ArrowRightIcon } from "lucide-react"
import { data, Link } from "react-router"

import { PageHeader } from "~/components/shared/page-header"
import { Receipt, ReceiptRow, ReceiptTotal } from "~/components/shared/receipt"
import { buttonVariants } from "~/components/ui/button"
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

type StatItemProps = {
  label: string
  value: string
  note: string
  isHighlighted?: boolean
  linkTo?: string
  linkLabel?: string
}

function StatItem({
  label,
  value,
  note,
  isHighlighted = false,
  linkTo,
  linkLabel,
}: StatItemProps) {
  return (
    <li className="relative flex flex-col border-t py-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring">
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {isHighlighted && (
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-foreground"
          />
        )}
        {linkTo && linkLabel ? (
          <Link
            to={linkTo}
            className="font-medium text-primary outline-none after:absolute after:inset-0 pointer-fine:hover:underline"
          >
            {label}
          </Link>
        ) : (
          label
        )}
        {linkTo && (
          <ArrowRightIcon
            aria-hidden="true"
            className="size-3.5 text-primary"
          />
        )}
      </p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>
    </li>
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
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-8">
      <PageHeader
        title={`Welcome back, ${loaderData.ownerFirstName}`}
        description={`Here's how ${loaderData.shopName} is doing.`}
      />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_22rem] lg:gap-10">
        <Receipt title="Money so far" className="lg:col-start-2">
          <dl>
            <ReceiptRow
              label="Total sales"
              value={formatPrice(loaderData.totalSales)}
            />
            <ReceiptRow
              label={`Commission (${loaderData.commissionRate}%)`}
              value={`−${formatPrice(loaderData.totalSales - loaderData.earnings)}`}
            />
            <ReceiptTotal
              label="Your earnings"
              value={formatPrice(loaderData.earnings)}
            />
            <ReceiptRow
              label="Waiting to be paid out"
              value={formatPrice(loaderData.pendingPayout)}
            />
          </dl>
          <Link
            to="/vendor/payouts"
            className={cn(
              buttonVariants({ variant: "outline" }),
              buttonSizeStyle,
              "mt-5 w-full"
            )}
          >
            View payouts
          </Link>
        </Receipt>
        <ul
          aria-label="Shop summary"
          className="grid grid-cols-2 gap-x-6 lg:order-first"
        >
          <StatItem
            label="Orders"
            value={formatCount(loaderData.orderCount)}
            note={`${pluralize(loaderData.ordersThisMonth, "order")} so far this month`}
            linkTo="/vendor/orders"
            linkLabel="View orders"
          />
          <StatItem
            label="Pending orders"
            value={formatCount(loaderData.pendingOrderCount)}
            note={pendingNote}
            isHighlighted={hasPendingOrders}
            linkTo={hasPendingOrders ? "/vendor/orders" : undefined}
            linkLabel="Review pending orders"
          />
          <StatItem
            label="Products"
            value={formatCount(loaderData.productCount)}
            note={getStockNote(
              loaderData.outOfStockCount,
              loaderData.lowStockCount
            )}
            linkTo="/vendor/products"
            linkLabel="Manage products"
          />
          <StatItem
            label="Sales this month"
            value={formatPrice(loaderData.salesThisMonth)}
            note="Before commission"
            linkTo="/vendor/earnings"
            linkLabel="See earnings"
          />
        </ul>
      </div>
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
