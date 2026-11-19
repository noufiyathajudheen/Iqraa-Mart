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
import { commissionList } from "~/lib/mock-data/payouts"
import { requireVendor } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/commission"

const exampleSale = 1000

export async function loader({ request }: Route.LoaderArgs) {
  const vendor = await requireVendor(request)

  const commissionRows = commissionList
    .filter((commission) => commission.vendorId === vendor.id)
    .sort((first, second) => second.createdOn.localeCompare(first.createdOn))

  let totalSales = 0
  let totalCommission = 0
  for (const commission of commissionRows) {
    totalSales += commission.saleAmount
    totalCommission += commission.amount
  }

  return {
    commissionRate: vendor.commissionRate,
    commissionRows,
    totalSales,
    totalCommission,
    totalKept: totalSales - totalCommission,
  }
}

export function meta() {
  return [{ title: "Commission | Iqraa Mart" }]
}

export default function VendorCommission({ loaderData }: Route.ComponentProps) {
  const rate = loaderData.commissionRate
  const exampleCommission = Math.round((exampleSale * rate) / 100)
  const rowCount = loaderData.commissionRows.length
  const orderWord = rowCount === 1 ? "order" : "orders"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Commission
      </h1>
      <p className="mt-1 text-muted-foreground">
        The marketplace fee taken from each sale. Sample figures for the demo.
      </p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Your rate"
          value={`${rate}%`}
          note="Of the price of every item you sell"
        />
        <SummaryCard
          label="Commission on recent orders"
          value={formatPrice(loaderData.totalCommission)}
          note={`From ${rowCount} ${orderWord} below`}
        />
        <SummaryCard
          label="You kept"
          value={formatPrice(loaderData.totalKept)}
          note="From the same orders"
        />
      </dl>

      <section
        aria-labelledby="how-heading"
        className="mt-6 rounded-xl border bg-secondary p-5 text-secondary-foreground"
      >
        <h2 id="how-heading" className="text-base font-semibold">
          How commission works
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>
            Commission is {rate}% of the item price. Shipping is not included.
          </li>
          <li>
            On a {formatPrice(exampleSale)} sale, the fee is{" "}
            {formatPrice(exampleCommission)} and you keep{" "}
            {formatPrice(exampleSale - exampleCommission)}.
          </li>
          <li>Cancelled and refunded orders are not charged.</li>
          <li>The fee is taken before your payout is sent.</li>
        </ul>
      </section>

      <section aria-labelledby="history-heading" className="mt-8">
        <h2 id="history-heading" className="mb-3 text-lg font-semibold">
          Commission by order
        </h2>
        {rowCount === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <h3 className="text-lg font-medium">No commission yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Each order you sell will show its fee here.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border bg-card text-card-foreground">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-11 text-sm">Order</TableHead>
                  <TableHead className="hidden h-11 text-sm sm:table-cell">
                    Date
                  </TableHead>
                  <TableHead className="h-11 text-right text-sm">
                    Sale
                  </TableHead>
                  <TableHead className="h-11 text-right text-sm">
                    Commission
                  </TableHead>
                  <TableHead className="hidden h-11 text-right text-sm md:table-cell">
                    You keep
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loaderData.commissionRows.map((commission) => (
                  <TableRow key={commission.id}>
                    <TableCell className="py-3 text-sm">
                      <Link
                        to={`/vendor/orders/${commission.orderId}`}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {commission.orderId}
                      </Link>
                      <span className="block text-muted-foreground sm:hidden">
                        {formatDate(commission.createdOn)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                      {formatDate(commission.createdOn)}
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      {formatPrice(commission.saleAmount)}
                    </TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      {formatPrice(commission.amount)}
                      <span className="block text-muted-foreground">
                        {commission.rate}%
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-right text-sm font-medium tabular-nums md:table-cell">
                      {formatPrice(commission.saleAmount - commission.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="py-3 text-sm font-semibold">
                    Total
                  </TableCell>
                  <TableCell className="hidden sm:table-cell" />
                  <TableCell className="text-right text-sm font-semibold tabular-nums">
                    {formatPrice(loaderData.totalSales)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold tabular-nums">
                    {formatPrice(loaderData.totalCommission)}
                  </TableCell>
                  <TableCell className="hidden text-right text-sm font-semibold tabular-nums md:table-cell">
                    {formatPrice(loaderData.totalKept)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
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
        We couldn't load your commission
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
