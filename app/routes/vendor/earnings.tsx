import { ArrowRightIcon } from "lucide-react"
import { Link } from "react-router"

import { SummaryCard } from "~/components/shared/summary-card"
import { buttonVariants } from "~/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { vendorSalesByMonth, vendorStatsList } from "~/lib/mock-data/dashboard"
import { requireVendor } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/earnings"

type MonthRow = {
  month: string
  orders: number
  sales: number
  commission: number
  earnings: number
}

function getCommission(sales: number, rate: number) {
  return Math.round((sales * rate) / 100)
}

export async function loader({ request }: Route.LoaderArgs) {
  const vendor = await requireVendor(request)
  const stats = vendorStatsList.find((stats) => stats.vendorId === vendor.id)
  const totalSales = stats ? stats.totalSales : 0
  const totalCommission = getCommission(totalSales, vendor.commissionRate)

  const monthRows: MonthRow[] = []
  for (const month of vendorSalesByMonth) {
    if (month.vendorId !== vendor.id) {
      continue
    }
    const commission = getCommission(month.sales, vendor.commissionRate)
    monthRows.push({
      month: month.month,
      orders: month.orders,
      sales: month.sales,
      commission,
      earnings: month.sales - commission,
    })
  }

  let periodSales = 0
  let periodOrders = 0
  let periodCommission = 0
  for (const row of monthRows) {
    periodSales += row.sales
    periodOrders += row.orders
    periodCommission += row.commission
  }

  return {
    commissionRate: vendor.commissionRate,
    totalSales,
    totalCommission,
    totalEarnings: totalSales - totalCommission,
    pendingPayout: stats ? stats.pendingPayout : 0,
    monthRows: monthRows.reverse(),
    periodSales,
    periodOrders,
    periodCommission,
    periodEarnings: periodSales - periodCommission,
  }
}

export function meta() {
  return [{ title: "Earnings | Iqraa Mart" }]
}

function formatMonth(month: string) {
  return new Date(`${month}-01`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}

function isCurrentMonth(month: string) {
  return new Date().toISOString().slice(0, 7) === month
}

export default function VendorEarnings({ loaderData }: Route.ComponentProps) {
  const latestMonth = loaderData.monthRows[0]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Earnings
      </h1>
      <p className="mt-1 text-muted-foreground">
        {`What you've sold and what you keep after the ${loaderData.commissionRate}% commission. Sample figures for the demo.`}
      </p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Total sales"
          value={formatPrice(loaderData.totalSales)}
          note="All time"
        />
        <SummaryCard
          label="Commission"
          value={formatPrice(loaderData.totalCommission)}
          note={`${loaderData.commissionRate}% of total sales`}
        />
        <SummaryCard
          label="Your earnings"
          value={formatPrice(loaderData.totalEarnings)}
          note="Total sales minus commission"
        />
        <SummaryCard
          label="Waiting to be paid"
          value={formatPrice(loaderData.pendingPayout)}
          note="Sent in your next payouts"
        />
      </dl>

      <section aria-labelledby="monthly-heading" className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="monthly-heading" className="text-lg font-semibold">
              Monthly breakdown
            </h2>
            <p className="text-sm text-muted-foreground">
              Last {loaderData.monthRows.length} months, newest first
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/vendor/commission"
              className={cn(
                buttonVariants({ variant: "outline" }),
                buttonSizeStyle
              )}
            >
              Commission details
            </Link>
            <Link
              to="/vendor/payouts"
              className={cn(
                buttonVariants({ variant: "outline" }),
                buttonSizeStyle
              )}
            >
              Payouts
              <ArrowRightIcon aria-hidden="true" />
            </Link>
          </div>
        </div>

        {latestMonth ? (
          <div className="rounded-xl border bg-card text-card-foreground">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-11 text-sm">Month</TableHead>
                  <TableHead className="hidden h-11 text-right text-sm sm:table-cell">
                    Orders
                  </TableHead>
                  <TableHead className="h-11 text-right text-sm">
                    Sales
                  </TableHead>
                  <TableHead className="hidden h-11 text-right text-sm md:table-cell">
                    Commission
                  </TableHead>
                  <TableHead className="h-11 text-right text-sm">
                    You earn
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loaderData.monthRows.map((row) => (
                  <TableRow key={row.month}>
                    <TableCell className="py-3 text-sm">
                      <span className="font-medium">
                        {formatMonth(row.month)}
                      </span>
                      {isCurrentMonth(row.month) && (
                        <span className="block text-muted-foreground">
                          So far
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-right text-sm tabular-nums sm:table-cell">
                      {row.orders}
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      {formatPrice(row.sales)}
                    </TableCell>
                    <TableCell className="hidden text-right text-sm text-muted-foreground tabular-nums md:table-cell">
                      −{formatPrice(row.commission)}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium tabular-nums">
                      {formatPrice(row.earnings)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="py-3 text-sm font-semibold">
                    Total
                  </TableCell>
                  <TableCell className="hidden text-right text-sm font-semibold tabular-nums sm:table-cell">
                    {loaderData.periodOrders}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold tabular-nums">
                    {formatPrice(loaderData.periodSales)}
                  </TableCell>
                  <TableCell className="hidden text-right text-sm font-semibold tabular-nums md:table-cell">
                    −{formatPrice(loaderData.periodCommission)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold tabular-nums">
                    {formatPrice(loaderData.periodEarnings)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <h3 className="text-lg font-medium">No sales yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Your monthly earnings will show here after your first sale.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your earnings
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
