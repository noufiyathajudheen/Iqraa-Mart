import { Link } from "react-router"

import { PayoutStatusBadge } from "~/components/shared/payout-status-badge"
import { SummaryCard } from "~/components/shared/summary-card"
import { buttonVariants } from "~/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { payoutList } from "~/lib/mock-data/payouts"
import { requireVendor } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/payouts"

export async function loader({ request }: Route.LoaderArgs) {
  const vendor = await requireVendor(request)

  const payoutRows = payoutList
    .filter((payout) => payout.vendorId === vendor.id)
    .sort((first, second) =>
      second.periodStart.localeCompare(first.periodStart)
    )

  let paidTotal = 0
  let processingTotal = 0
  let pendingTotal = 0
  let lastPaidOn: string | null = null
  for (const payout of payoutRows) {
    if (payout.status === "paid") {
      paidTotal += payout.amount
      if (payout.paidOn && (!lastPaidOn || payout.paidOn > lastPaidOn)) {
        lastPaidOn = payout.paidOn
      }
    } else if (payout.status === "processing") {
      processingTotal += payout.amount
    } else {
      pendingTotal += payout.amount
    }
  }

  return {
    payoutRows,
    paidTotal,
    processingTotal,
    pendingTotal,
    lastPaidOn,
  }
}

export function meta() {
  return [{ title: "Payouts | Iqraa Mart" }]
}

function formatPeriod(periodStart: string, periodEnd: string) {
  return `${formatDate(periodStart)} – ${formatDate(periodEnd)}`
}

export default function VendorPayouts({ loaderData }: Route.ComponentProps) {
  let lastPaidNote = "No payouts sent yet"
  if (loaderData.lastPaidOn) {
    lastPaidNote = `Last paid on ${formatDate(loaderData.lastPaidOn)}`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Payouts
      </h1>
      <p className="mt-1 text-muted-foreground">
        Your earnings are sent by bank transfer once a month, after commission.
        Sample figures for the demo.
      </p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Paid out"
          value={formatPrice(loaderData.paidTotal)}
          note={lastPaidNote}
        />
        <SummaryCard
          label="Processing"
          value={formatPrice(loaderData.processingTotal)}
          note="On its way to your bank"
        />
        <SummaryCard
          label="Pending"
          value={formatPrice(loaderData.pendingTotal)}
          note="Sent after the month ends"
        />
      </dl>

      <section aria-labelledby="history-heading" className="mt-8">
        <h2 id="history-heading" className="mb-3 text-lg font-semibold">
          Payout history
        </h2>
        {loaderData.payoutRows.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <h3 className="text-lg font-medium">No payouts yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Your first payout will show here after your first month of sales.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border bg-card text-card-foreground">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-11 text-sm">Sales period</TableHead>
                  <TableHead className="h-11 text-right text-sm">
                    Amount
                  </TableHead>
                  <TableHead className="h-11 text-sm">Status</TableHead>
                  <TableHead className="hidden h-11 text-sm md:table-cell">
                    Reference
                  </TableHead>
                  <TableHead className="hidden h-11 text-sm sm:table-cell">
                    Paid on
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loaderData.payoutRows.map((payout) => (
                  <TableRow key={payout.id}>
                    <TableCell className="py-3 text-sm whitespace-normal">
                      {formatPeriod(payout.periodStart, payout.periodEnd)}
                      <span className="block text-muted-foreground">
                        {payout.method}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium tabular-nums">
                      {formatPrice(payout.amount)}
                    </TableCell>
                    <TableCell>
                      <PayoutStatusBadge status={payout.status} />
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground tabular-nums md:table-cell">
                      {payout.reference ?? "Not issued yet"}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                      {payout.paidOn ? formatDate(payout.paidOn) : "Not yet"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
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
        We couldn't load your payouts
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
