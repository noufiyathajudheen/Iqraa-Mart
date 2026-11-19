import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ClockIcon,
  PackageXIcon,
  StoreIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react"
import { Link } from "react-router"

import { OrderStatusBadge } from "~/components/shared/order-status-badge"
import { buttonVariants } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip"
import { categoryList } from "~/lib/mock-data/categories"
import { customerList } from "~/lib/mock-data/customers"
import {
  adminStats,
  platformSalesByMonth,
  salesByCategory,
} from "~/lib/mock-data/dashboard"
import { orderList } from "~/lib/mock-data/orders"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { lowStockLimit } from "~/lib/stock"
import { buttonSizeStyle } from "~/lib/styles"
import type { OrderStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/dashboard"

type MonthBar = {
  month: string
  label: string
  sales: number
  orders: number
  isInProgress: boolean
}

type CategoryBar = {
  name: string
  sales: number
}

type RecentOrder = {
  id: string
  customerName: string
  placedOn: string
  total: number
  status: OrderStatus
}

type AttentionItem = {
  count: number
  title: string
  detail: string
  clearText: string
  linkTo: string
  linkLabel: string
  icon: LucideIcon
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const pendingVendors = vendorList.filter(
    (vendor) => vendor.status === "pending"
  )

  const openOrders = orderList.filter(
    (order) => order.status === "pending" || order.status === "processing"
  )

  let outOfStockCount = 0
  let lowStockCount = 0
  for (const product of productList) {
    if (product.stock === 0) {
      outOfStockCount += 1
    } else if (product.stock <= lowStockLimit) {
      lowStockCount += 1
    }
  }

  const currentMonth = new Date().toISOString().slice(0, 7)
  const monthBars: MonthBar[] = platformSalesByMonth.map((month) => ({
    month: month.month,
    label: formatMonth(month.month),
    sales: month.sales,
    orders: month.orders,
    isInProgress: month.month === currentMonth,
  }))

  const categoryBars: CategoryBar[] = salesByCategory.map((item) => {
    const category = categoryList.find(
      (category) => category.slug === item.categorySlug
    )
    return {
      name: category ? category.name : item.categorySlug,
      sales: item.sales,
    }
  })

  const newestOrders = [...orderList].sort((first, second) =>
    second.placedOn.localeCompare(first.placedOn)
  )
  const recentOrders: RecentOrder[] = newestOrders.slice(0, 5).map((order) => {
    const customer = customerList.find(
      (customer) => customer.id === order.customerId
    )
    return {
      id: order.id,
      customerName: customer ? customer.name : "Unknown customer",
      placedOn: order.placedOn,
      total: order.total,
      status: order.status,
    }
  })

  return {
    stats: adminStats,
    pendingVendorNames: pendingVendors.map((vendor) => vendor.name),
    openOrderCount: openOrders.length,
    outOfStockCount,
    lowStockCount,
    monthBars,
    categoryBars,
    recentOrders,
  }
}

export function meta() {
  return [{ title: "Admin dashboard | Iqraa Mart" }]
}

const compactRupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
})

function formatCompactPrice(price: number) {
  return compactRupeeFormat.format(price)
}

function formatMonth(month: string) {
  return new Date(`${month}-01`).toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  })
}

function formatCount(count: number) {
  return count.toLocaleString("en-IN")
}

function getLargestSales(salesList: number[]) {
  let largest = 0
  for (const sales of salesList) {
    if (sales > largest) {
      largest = sales
    }
  }
  return largest
}

function getBarPercent(sales: number, largest: number) {
  if (largest === 0) {
    return 0
  }
  return Math.round((sales / largest) * 100)
}

function getFullMonths(monthBars: MonthBar[]) {
  return monthBars.filter((month) => !month.isInProgress)
}

function AttentionRow({ item }: { item: AttentionItem }) {
  const Icon = item.icon

  if (item.count === 0) {
    return (
      <li className="flex items-center gap-3 py-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
        >
          <CheckCircle2Icon className="size-5" />
        </span>
        <p className="text-sm text-muted-foreground">{item.clearText}</p>
      </li>
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground"
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">
          <span className="tabular-nums">{formatCount(item.count)}</span>{" "}
          {item.title}
        </p>
        <p className="text-sm text-muted-foreground">{item.detail}</p>
      </div>
      <Link
        to={item.linkTo}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-11 gap-1 px-3 text-sm md:h-9"
        )}
      >
        {item.linkLabel}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </li>
  )
}

function NeedsAttention({
  pendingVendorNames,
  openOrderCount,
  outOfStockCount,
  lowStockCount,
}: {
  pendingVendorNames: string[]
  openOrderCount: number
  outOfStockCount: number
  lowStockCount: number
}) {
  const attentionList: AttentionItem[] = [
    {
      count: pendingVendorNames.length,
      title:
        pendingVendorNames.length === 1
          ? "shop waiting for approval"
          : "shops waiting for approval",
      detail: pendingVendorNames.join(", "),
      clearText: "No shops waiting for approval",
      linkTo: "/admin/vendors?status=pending",
      linkLabel: "Review",
      icon: StoreIcon,
    },
    {
      count: openOrderCount,
      title: openOrderCount === 1 ? "open order" : "open orders",
      detail: "Pending or being processed by shops",
      clearText: "No open orders",
      linkTo: "/admin/orders",
      linkLabel: "View",
      icon: ClockIcon,
    },
    {
      count: outOfStockCount,
      title:
        outOfStockCount === 1
          ? "product out of stock"
          : "products out of stock",
      detail: "Shoppers can't buy these right now",
      clearText: "No products out of stock",
      linkTo: "/admin/products",
      linkLabel: "View",
      icon: PackageXIcon,
    },
    {
      count: lowStockCount,
      title:
        lowStockCount === 1 ? "product low on stock" : "products low on stock",
      detail: `${lowStockLimit} or fewer left`,
      clearText: "No products low on stock",
      linkTo: "/admin/products",
      linkLabel: "View",
      icon: TriangleAlertIcon,
    },
  ]

  return (
    <Card className="lg:col-span-3">
      <CardHeader>
        <CardTitle className="text-base">Needs attention</CardTitle>
        <CardDescription>Things waiting on you today</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {attentionList.map((item) => (
            <AttentionRow key={item.clearText} item={item} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function RecentOrders({ recentOrders }: { recentOrders: RecentOrder[] }) {
  return (
    <Card className="lg:col-span-4">
      <CardHeader>
        <CardTitle className="text-base">Recent orders</CardTitle>
        <CardDescription>The latest orders across all shops</CardDescription>
        <CardAction>
          <Link
            to="/admin/orders"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 gap-1 px-3 text-sm md:h-9"
            )}
          >
            All orders
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {recentOrders.length === 0 ? (
          <p className="rounded-lg bg-muted px-4 py-8 text-center text-sm text-muted-foreground">
            No orders yet. New orders will show up here.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead className="hidden sm:table-cell">Customer</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {order.id}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(order.placedOn)}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {order.customerName}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatPrice(order.total)}
                  </TableCell>
                  <TableCell className="text-right">
                    <OrderStatusBadge status={order.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

function SalesFigure({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note: string
}) {
  return (
    <div className="py-3 sm:px-5 sm:py-0 sm:first:pl-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
      <dd className="text-xs text-muted-foreground">{note}</dd>
    </div>
  )
}

function MonthChange({ monthBars }: { monthBars: MonthBar[] }) {
  const fullMonths = getFullMonths(monthBars)
  if (fullMonths.length < 2) {
    return null
  }

  const lastMonth = fullMonths[fullMonths.length - 1]
  const monthBefore = fullMonths[fullMonths.length - 2]
  if (monthBefore.sales === 0) {
    return null
  }

  const change =
    ((lastMonth.sales - monthBefore.sales) / monthBefore.sales) * 100
  const isUp = change >= 0
  const Icon = isUp ? TrendingUpIcon : TrendingDownIcon

  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Icon
        aria-hidden="true"
        className={cn("size-4", isUp ? "text-chart-1" : "text-destructive")}
      />
      <span>
        {lastMonth.label} sales {isUp ? "up" : "down"}{" "}
        <span className="font-medium text-foreground tabular-nums">
          {Math.abs(change).toFixed(1)}%
        </span>{" "}
        on {monthBefore.label}
      </span>
    </p>
  )
}

function MonthlySalesChart({ monthBars }: { monthBars: MonthBar[] }) {
  if (monthBars.length === 0) {
    return (
      <p className="flex h-56 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
        No sales yet. Monthly totals will show up here.
      </p>
    )
  }

  const largest = getLargestSales(monthBars.map((month) => month.sales))

  return (
    <ul
      aria-label="Sales by month"
      className="flex h-60 items-end gap-2 border-b sm:gap-4"
    >
      {monthBars.map((month) => (
        <li
          key={month.month}
          className="mx-auto flex h-full w-full max-w-16 flex-col"
        >
          <span className="text-center text-xs text-muted-foreground tabular-nums">
            {formatCompactPrice(month.sales)}
          </span>
          <Tooltip>
            <TooltipTrigger
              aria-label={`${month.label}: ${formatPrice(month.sales)} from ${formatCount(month.orders)} orders`}
              className="group mt-1 flex flex-1 items-end rounded-t-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  "w-full rounded-t-sm transition-opacity group-hover:opacity-80",
                  month.isInProgress ? "bg-chart-1/40" : "bg-chart-1"
                )}
                style={{ height: `${getBarPercent(month.sales, largest)}%` }}
              />
            </TooltipTrigger>
            <TooltipContent>
              <span className="font-medium">{month.label}</span>
              <span className="tabular-nums">
                {formatPrice(month.sales)} · {formatCount(month.orders)} orders
              </span>
            </TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  )
}

function MonthLabels({ monthBars }: { monthBars: MonthBar[] }) {
  return (
    <div aria-hidden="true" className="mt-2 flex gap-2 sm:gap-4">
      {monthBars.map((month) => (
        <span
          key={month.month}
          className="mx-auto w-full max-w-16 text-center text-xs text-muted-foreground"
        >
          {month.isInProgress ? `${month.label} so far` : month.label}
        </span>
      ))}
    </div>
  )
}

function SalesOverview({
  stats,
  monthBars,
}: {
  stats: typeof adminStats
  monthBars: MonthBar[]
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sales</CardTitle>
        <CardDescription>
          <MonthChange monthBars={monthBars} />
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid grid-cols-2 divide-border sm:flex sm:divide-x">
          <SalesFigure
            label="Total sales"
            value={formatPrice(stats.totalSales)}
            note="All shops, all time"
          />
          <SalesFigure
            label="Commission"
            value={formatPrice(stats.commissionEarned)}
            note="Platform share"
          />
          <SalesFigure
            label="Orders"
            value={formatCount(stats.orderCount)}
            note="All time"
          />
          <SalesFigure
            label="Customers"
            value={formatCount(stats.customerCount)}
            note={`Buying from ${formatCount(stats.vendorCount)} shops`}
          />
        </dl>
        <div>
          <MonthlySalesChart monthBars={monthBars} />
          {monthBars.length > 0 && <MonthLabels monthBars={monthBars} />}
        </div>
      </CardContent>
    </Card>
  )
}

function CategorySales({ categoryBars }: { categoryBars: CategoryBar[] }) {
  const largest = getLargestSales(categoryBars.map((item) => item.sales))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sales by category</CardTitle>
        <CardDescription>Total sales in each category</CardDescription>
      </CardHeader>
      <CardContent>
        {categoryBars.length === 0 ? (
          <p className="rounded-lg bg-muted px-4 py-8 text-center text-sm text-muted-foreground">
            No category sales yet.
          </p>
        ) : (
          <ul
            aria-label="Sales by category"
            className="grid gap-x-10 gap-y-4 md:grid-cols-2"
          >
            {categoryBars.map((item) => (
              <li key={item.name}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span>{item.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatPrice(item.sales)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-sm bg-muted">
                  <div
                    className="h-full rounded-sm bg-chart-1"
                    style={{ width: `${getBarPercent(item.sales, largest)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export default function AdminDashboard({ loaderData }: Route.ComponentProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 md:py-8">
      <div className="mb-2">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Dashboard
        </h1>
        <p className="mt-1 text-muted-foreground">
          What needs your attention, and how the marketplace is selling.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <NeedsAttention
          pendingVendorNames={loaderData.pendingVendorNames}
          openOrderCount={loaderData.openOrderCount}
          outOfStockCount={loaderData.outOfStockCount}
          lowStockCount={loaderData.lowStockCount}
        />
        <RecentOrders recentOrders={loaderData.recentOrders} />
      </div>

      <SalesOverview
        stats={loaderData.stats}
        monthBars={loaderData.monthBars}
      />
      <CategorySales categoryBars={loaderData.categoryBars} />
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load the dashboard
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
