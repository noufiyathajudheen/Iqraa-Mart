import { ReceiptTextIcon, SearchIcon } from "lucide-react"
import { data, Form, Link, useNavigation, useSearchParams } from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { OrderStatusBadge } from "~/components/shared/order-status-badge"
import { PaymentStatusBadge } from "~/components/shared/payment-status-badge"
import { Button, buttonVariants } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { customerList } from "~/lib/mock-data/customers"
import { orderList } from "~/lib/mock-data/orders"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Order, OrderItem, OrderStatus, PaymentStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/orders"
import { PageHeader } from "~/components/shared/page-header"

const oneDayInMs = 24 * 60 * 60 * 1000

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Processing", value: "processing" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
]

const dateOptions = [
  { label: "All time", value: "all" },
  { label: "Last 7 days", value: "7" },
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
]

type OrderRow = {
  id: string
  placedOn: string
  customerName: string
  items: OrderItem[]
  itemCount: number
  vendorTotal: number
  status: OrderStatus
  paymentStatus: PaymentStatus
}

function getCustomerName(customerId: string) {
  const customer = customerList.find((customer) => customer.id === customerId)
  return customer ? customer.name : "Guest"
}

function isWithinDays(placedOn: string, dayCount: string) {
  if (dayCount === "all") {
    return true
  }
  const days = Number(dayCount)
  if (!Number.isInteger(days) || days < 1) {
    return true
  }
  const cutoff = Date.now() - days * oneDayInMs
  return new Date(placedOn).getTime() >= cutoff
}

function toOrderRow(order: Order, vendorId: string) {
  const vendorItems = order.items.filter((item) => item.vendorId === vendorId)

  let vendorTotal = 0
  let itemCount = 0
  for (const item of vendorItems) {
    vendorTotal += item.price * item.quantity
    itemCount += item.quantity
  }

  const row: OrderRow = {
    id: order.id,
    placedOn: order.placedOn,
    customerName: getCustomerName(order.customerId),
    items: vendorItems,
    itemCount,
    vendorTotal,
    status: order.status,
    paymentStatus: order.paymentStatus,
  }
  return row
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const vendor = vendorList.find((vendor) => vendor.id === demoUser.vendorId)
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const status = url.searchParams.get("status") ?? "all"
  const dateRange = url.searchParams.get("date") ?? "all"

  const vendorOrders = orderList.filter((order) =>
    order.items.some((item) => item.vendorId === vendor.id)
  )

  const orderRows = vendorOrders
    .map((order) => toOrderRow(order, vendor.id))
    .filter((row) => {
      const searchableText = `${row.id} ${row.customerName}`.toLowerCase()
      if (searchText !== "" && !searchableText.includes(searchText)) {
        return false
      }
      if (status !== "all" && row.status !== status) {
        return false
      }
      return isWithinDays(row.placedOn, dateRange)
    })
    .sort((first, second) => second.placedOn.localeCompare(first.placedOn))

  return {
    orderRows,
    vendorOrderCount: vendorOrders.length,
  }
}

export function meta() {
  return [{ title: "Orders | Iqraa Mart" }]
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const status = searchParams.get("status")
  const dateRange = searchParams.get("date")

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="order-search" className="sr-only">
        Search your orders
      </label>
      <Input
        key={searchText}
        id="order-search"
        name="q"
        type="search"
        defaultValue={searchText}
        placeholder="Search by order number or customer"
        className="h-11 min-w-0 flex-1 px-3 text-base md:text-sm"
      />
      {status && <input type="hidden" name="status" value={status} />}
      {dateRange && <input type="hidden" name="date" value={dateRange} />}
      <Button
        type="submit"
        variant="secondary"
        aria-label="Search"
        className={buttonSizeStyle}
      >
        <SearchIcon aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
      </Button>
    </Form>
  )
}

function ItemSummary({ items }: { items: OrderItem[] }) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => (
        <li key={item.productId} className="text-sm whitespace-normal">
          {item.productName}
          <span className="text-muted-foreground"> × {item.quantity}</span>
        </li>
      ))}
    </ul>
  )
}

function OrderTableRow({ order }: { order: OrderRow }) {
  const itemWord = order.itemCount === 1 ? "item" : "items"

  return (
    <TableRow className="relative cursor-pointer pointer-fine:hover:bg-muted/50">
      <TableCell className="py-3 align-top">
        <Link
          to={`/vendor/orders/${order.id}`}
          aria-label={`View order ${order.id}`}
          className="text-sm font-medium text-primary underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
        >
          {order.id}
        </Link>
        <p className="text-sm text-muted-foreground">
          {formatDate(order.placedOn)}
        </p>
        <p className="text-sm text-muted-foreground md:hidden">
          {order.customerName}
        </p>
      </TableCell>
      <TableCell className="hidden py-3 align-top text-sm md:table-cell">
        {order.customerName}
      </TableCell>
      <TableCell className="hidden py-3 align-top lg:table-cell">
        <ItemSummary items={order.items} />
      </TableCell>
      <TableCell className="py-3 text-right align-top text-sm tabular-nums">
        <p className="font-medium">{formatPrice(order.vendorTotal)}</p>
        <p className="text-muted-foreground lg:hidden">
          {order.itemCount} {itemWord}
        </p>
      </TableCell>
      <TableCell className="hidden py-3 align-top sm:table-cell">
        <PaymentStatusBadge status={order.paymentStatus} />
      </TableCell>
      <TableCell className="py-3 align-top">
        <OrderStatusBadge status={order.status} />
      </TableCell>
    </TableRow>
  )
}

function OrderTable({ orderRows }: { orderRows: OrderRow[] }) {
  return (
    <div className="rounded-lg border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Order</TableHead>
            <TableHead className="hidden h-11 text-sm md:table-cell">
              Customer
            </TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Your items
            </TableHead>
            <TableHead className="h-11 text-right text-sm">
              Your total
            </TableHead>
            <TableHead className="hidden h-11 text-sm sm:table-cell">
              Payment
            </TableHead>
            <TableHead className="h-11 text-sm">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orderRows.map((order) => (
            <OrderTableRow key={order.id} order={order} />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function NoOrdersYet() {
  return (
    <div className="mt-6 border border-dashed px-6 py-12 text-center">
      <ReceiptTextIcon
        aria-hidden="true"
        className="mx-auto size-8 text-muted-foreground"
      />
      <h2 className="mt-3 text-lg font-medium">No orders yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        When shoppers buy your products, their orders will show up here.
      </p>
    </div>
  )
}

function NoMatchingOrders() {
  return (
    <div className="border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No orders match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different order number or remove a filter.
      </p>
      <Link
        to="/vendor/orders"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

export default function VendorOrders({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/vendor/orders"

  const hasActiveFilters =
    searchParams.has("q") ||
    searchParams.has("status") ||
    searchParams.has("date")
  const orderCount = loaderData.orderRows.length
  const orderWord = orderCount === 1 ? "order" : "orders"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <PageHeader
        title="Orders"
        description="Orders that include products from your store."
      />

      {loaderData.vendorOrderCount === 0 ? (
        <NoOrdersYet />
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchForm />
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <FilterSelect
                label="Filter by status"
                paramName="status"
                options={statusOptions}
              />
              <FilterSelect
                label="Filter by date"
                paramName="date"
                options={dateOptions}
              />
            </div>
          </div>

          <div className="mt-4 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p
              role="status"
              className="text-sm text-muted-foreground tabular-nums"
            >
              {orderCount} {orderWord}
            </p>
            {hasActiveFilters && (
              <Link
                to="/vendor/orders"
                className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Clear all
              </Link>
            )}
          </div>

          <div
            aria-busy={isUpdating}
            className={cn("transition-opacity", isUpdating && "opacity-60")}
          >
            {orderCount === 0 ? (
              <NoMatchingOrders />
            ) : (
              <OrderTable orderRows={loaderData.orderRows} />
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your orders
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link
        to="/vendor/dashboard"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to dashboard
      </Link>
    </div>
  )
}
