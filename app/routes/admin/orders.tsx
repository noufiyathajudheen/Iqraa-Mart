import { ChevronRightIcon, SearchIcon } from "lucide-react"
import { Form, Link, useNavigation, useSearchParams } from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { OrderStatusBadge } from "~/components/shared/order-status-badge"
import { PaymentStatusBadge } from "~/components/shared/payment-status-badge"
import { ListingPagination } from "~/components/shared/product-listing"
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
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Order, OrderStatus, PaymentStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/orders"

const ordersPerPage = 10

const statusOptions = [
  { label: "All order statuses", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Processing", value: "processing" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
]

const paymentOptions = [
  { label: "All payments", value: "all" },
  { label: "Paid", value: "paid" },
  { label: "Pending", value: "pending" },
  { label: "Refunded", value: "refunded" },
  { label: "Failed", value: "failed" },
]

type OrderRow = {
  id: string
  placedOn: string
  customerName: string
  itemCount: number
  shopCount: number
  total: number
  status: OrderStatus
  paymentStatus: PaymentStatus
}

function getCustomerName(customerId: string) {
  const customer = customerList.find((customer) => customer.id === customerId)
  return customer ? customer.name : "Unknown customer"
}

function toOrderRow(order: Order) {
  let itemCount = 0
  const shopIds: string[] = []
  for (const item of order.items) {
    itemCount += item.quantity
    if (!shopIds.includes(item.vendorId)) {
      shopIds.push(item.vendorId)
    }
  }
  const row: OrderRow = {
    id: order.id,
    placedOn: order.placedOn,
    customerName: getCustomerName(order.customerId),
    itemCount,
    shopCount: shopIds.length,
    total: order.total,
    status: order.status,
    paymentStatus: order.paymentStatus,
  }
  return row
}

function matchesFilters(
  order: Order,
  searchText: string,
  status: string,
  payment: string
) {
  if (searchText !== "") {
    const idMatches = order.id.toLowerCase().includes(searchText)
    const customerMatches = getCustomerName(order.customerId)
      .toLowerCase()
      .includes(searchText)
    if (!idMatches && !customerMatches) {
      return false
    }
  }
  if (status !== "all" && order.status !== status) {
    return false
  }
  if (payment !== "all" && order.paymentStatus !== payment) {
    return false
  }
  return true
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const status = url.searchParams.get("status") ?? "all"
  const payment = url.searchParams.get("payment") ?? "all"

  const matchingOrders = orderList
    .filter((order) => matchesFilters(order, searchText, status, payment))
    .sort((first, second) => second.placedOn.localeCompare(first.placedOn))

  const totalCount = matchingOrders.length
  const pageCount = Math.max(1, Math.ceil(totalCount / ordersPerPage))

  let page = Number(url.searchParams.get("page") ?? 1)
  if (!Number.isInteger(page) || page < 1) {
    page = 1
  }
  if (page > pageCount) {
    page = pageCount
  }

  const start = (page - 1) * ordersPerPage
  const pageOrders = matchingOrders.slice(start, start + ordersPerPage)

  return {
    orderRows: pageOrders.map(toOrderRow),
    totalCount,
    allOrderCount: orderList.length,
    page,
    pageCount,
    firstItemNumber: start + 1,
    lastItemNumber: start + pageOrders.length,
  }
}

export function meta() {
  return [{ title: "Orders | Iqraa Mart" }]
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const status = searchParams.get("status")
  const payment = searchParams.get("payment")

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="order-search" className="sr-only">
        Search orders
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
      {payment && <input type="hidden" name="payment" value={payment} />}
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

function OrderTable({ orderRows }: { orderRows: OrderRow[] }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Order</TableHead>
            <TableHead className="hidden h-11 text-sm md:table-cell">
              Customer
            </TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Items
            </TableHead>
            <TableHead className="h-11 text-right text-sm">Total</TableHead>
            <TableHead className="hidden h-11 text-sm sm:table-cell">
              Payment
            </TableHead>
            <TableHead className="h-11 text-sm">Status</TableHead>
            <TableHead className="h-11 text-right text-sm">
              <span className="sr-only">Details</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orderRows.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="py-3">
                <Link
                  to={`/admin/orders/${order.id}`}
                  className="text-sm font-medium underline-offset-4 hover:text-primary hover:underline"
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
              <TableCell className="hidden text-sm md:table-cell">
                {order.customerName}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                {order.itemCount} {order.itemCount === 1 ? "item" : "items"}{" "}
                from {order.shopCount}{" "}
                {order.shopCount === 1 ? "shop" : "shops"}
              </TableCell>
              <TableCell className="text-right text-sm font-medium tabular-nums">
                {formatPrice(order.total)}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <PaymentStatusBadge status={order.paymentStatus} />
              </TableCell>
              <TableCell>
                <OrderStatusBadge status={order.status} />
              </TableCell>
              <TableCell className="text-right">
                <Link
                  to={`/admin/orders/${order.id}`}
                  aria-label={`View order ${order.id}`}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "size-11 p-0 md:size-9"
                  )}
                >
                  <ChevronRightIcon aria-hidden="true" />
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function NoMatchingOrders() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No orders match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Check the order number or remove a filter.
      </p>
      <Link
        to="/admin/orders"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

function NoOrdersYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No orders yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Orders from every shop will show up here once shoppers start buying.
      </p>
    </div>
  )
}

export default function AdminOrders({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/orders"

  const hasActiveFilters =
    searchParams.has("q") ||
    searchParams.has("status") ||
    searchParams.has("payment")
  const orderWord = loaderData.totalCount === 1 ? "order" : "orders"

  let resultText = `${loaderData.totalCount} ${orderWord}`
  if (loaderData.totalCount > 0) {
    resultText = `Showing ${loaderData.firstItemNumber}–${loaderData.lastItemNumber} of ${loaderData.totalCount} ${orderWord}`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Orders
      </h1>
      <p className="mt-1 text-muted-foreground">
        Every order across the marketplace, with payment and delivery status.
      </p>

      {loaderData.allOrderCount === 0 ? (
        <NoOrdersYet />
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchForm />
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <FilterSelect
                label="Filter by order status"
                paramName="status"
                options={statusOptions}
              />
              <FilterSelect
                label="Filter by payment"
                paramName="payment"
                options={paymentOptions}
              />
            </div>
          </div>

          <div className="mt-4 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p
              role="status"
              className="text-sm text-muted-foreground tabular-nums"
            >
              {resultText}
            </p>
            {hasActiveFilters && (
              <Link
                to="/admin/orders"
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
            {loaderData.orderRows.length === 0 ? (
              <NoMatchingOrders />
            ) : (
              <OrderTable orderRows={loaderData.orderRows} />
            )}
          </div>

          <ListingPagination
            page={loaderData.page}
            pageCount={loaderData.pageCount}
          />
        </>
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load orders
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link
        to="/admin/dashboard"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to dashboard
      </Link>
    </div>
  )
}
