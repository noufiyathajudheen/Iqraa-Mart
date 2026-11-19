import { CircleCheckIcon, InfoIcon } from "lucide-react"
import type { ReactNode } from "react"
import {
  data,
  Form,
  Link,
  redirect,
  useNavigation,
  useSearchParams,
} from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { PayoutStatusBadge } from "~/components/shared/payout-status-badge"
import { SummaryCard } from "~/components/shared/summary-card"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { payoutList } from "~/lib/mock-data/payouts"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Payout, PayoutStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/payouts"

const demoNoteId = "payout-demo-note"

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Processing", value: "processing" },
  { label: "Paid", value: "paid" },
]

const savedMessageByKey: Record<string, string> = {
  started: "Payout started. It's now processing.",
  paid: "Payout marked as paid. The shop sees it on their Payouts page.",
}

type PayoutRow = {
  id: string
  shopName: string
  periodStart: string
  periodEnd: string
  amount: number
  method: string
  status: PayoutStatus
  reference: string | null
  paidOn: string | null
  isPeriodOver: boolean
}

function getToday() {
  return new Date().toISOString().slice(0, 10)
}

function toPayoutRow(payout: Payout) {
  const shop = vendorList.find((vendor) => vendor.id === payout.vendorId)
  const row: PayoutRow = {
    id: payout.id,
    shopName: shop ? shop.name : "Unknown shop",
    periodStart: payout.periodStart,
    periodEnd: payout.periodEnd,
    amount: payout.amount,
    method: payout.method,
    status: payout.status,
    reference: payout.reference,
    paidOn: payout.paidOn,
    isPeriodOver: payout.periodEnd < getToday(),
  }
  return row
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const status = url.searchParams.get("status") ?? "all"
  const shop = url.searchParams.get("shop") ?? "all"

  const payoutRows = payoutList
    .filter((payout) => status === "all" || payout.status === status)
    .filter((payout) => shop === "all" || payout.vendorId === shop)
    .sort((first, second) => second.periodEnd.localeCompare(first.periodEnd))
    .map(toPayoutRow)

  let pendingTotal = 0
  let readyCount = 0
  let processingTotal = 0
  let paidTotal = 0
  for (const payout of payoutList) {
    if (payout.status === "pending") {
      pendingTotal += payout.amount
      if (payout.periodEnd < getToday()) {
        readyCount += 1
      }
    } else if (payout.status === "processing") {
      processingTotal += payout.amount
    } else {
      paidTotal += payout.amount
    }
  }

  const shopOptions = [{ label: "All shops", value: "all" }]
  for (const vendor of vendorList) {
    const hasPayouts = payoutList.some(
      (payout) => payout.vendorId === vendor.id
    )
    if (hasPayouts) {
      shopOptions.push({ label: vendor.name, value: vendor.id })
    }
  }

  const selectedId = url.searchParams.get("payout")
  const selectedPayout = payoutList.find((payout) => payout.id === selectedId)

  return {
    payoutRows,
    selectedPayout: selectedPayout ? toPayoutRow(selectedPayout) : null,
    shopOptions,
    pendingTotal,
    readyCount,
    processingTotal,
    paidTotal,
    allPayoutCount: payoutList.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

function makeReference(payout: Payout) {
  const datePart = getToday().slice(2).replaceAll("-", "")
  return `PO-${datePart}-${payout.vendorId.toUpperCase()}`
}

function getListUrl(request: Request, savedKey: string) {
  const url = new URL(request.url)
  url.searchParams.delete("payout")
  url.searchParams.set("saved", savedKey)
  return `/admin/payouts?${url.searchParams.toString()}`
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const step = String(formData.get("step") ?? "")
  const payoutId = String(formData.get("payoutId") ?? "")

  const payout = payoutList.find((payout) => payout.id === payoutId)
  if (!payout) {
    throw data("Payout not found", { status: 404 })
  }

  if (step === "start" && payout.status === "pending") {
    if (payout.periodEnd >= getToday()) {
      throw data("This payout's sales period hasn't ended yet", {
        status: 409,
      })
    }
    payout.status = "processing"
    payout.reference = makeReference(payout)
    return redirect(getListUrl(request, "started"))
  }

  if (step === "paid" && payout.status === "processing") {
    payout.status = "paid"
    payout.paidOn = getToday()
    return redirect(getListUrl(request, "paid"))
  }

  throw data("This payout can't be changed that way", { status: 409 })
}

export function meta() {
  return [{ title: "Payouts | Iqraa Mart" }]
}

function formatPeriod(periodStart: string) {
  return new Date(periodStart).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}

function getPayoutLink(searchParams: URLSearchParams, payoutId: string) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.set("payout", payoutId)
  return `?${nextParams.toString()}`
}

const rowButtonStyle = "h-11 px-3 text-sm md:h-9"

function PayoutAction({ payout }: { payout: PayoutRow }) {
  const [searchParams] = useSearchParams()

  if (payout.status === "paid") {
    return (
      <span className="text-sm text-muted-foreground">
        {payout.paidOn ? `Paid ${formatDate(payout.paidOn)}` : "Paid"}
      </span>
    )
  }
  if (payout.status === "pending" && !payout.isPeriodOver) {
    return (
      <span className="text-sm text-muted-foreground">
        Ready after {formatDate(payout.periodEnd)}
      </span>
    )
  }
  let actionLabel = "Mark as paid"
  if (payout.status === "pending") {
    actionLabel = "Start payout"
  }

  return (
    <Link
      to={getPayoutLink(searchParams, payout.id)}
      preventScrollReset
      aria-label={`${actionLabel} for ${payout.shopName}`}
      className={cn(
        buttonVariants({
          variant: payout.status === "pending" ? "default" : "outline",
        }),
        rowButtonStyle
      )}
    >
      {actionLabel}
    </Link>
  )
}

function PayoutTable({ payoutRows }: { payoutRows: PayoutRow[] }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Shop</TableHead>
            <TableHead className="h-11 text-right text-sm">Amount</TableHead>
            <TableHead className="hidden h-11 text-sm sm:table-cell">
              Status
            </TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Reference
            </TableHead>
            <TableHead className="hidden h-11 text-right text-sm sm:table-cell">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payoutRows.map((payout) => (
            <TableRow key={payout.id}>
              <TableCell className="py-3">
                <p className="text-sm font-medium">{payout.shopName}</p>
                <p className="text-sm whitespace-normal text-muted-foreground">
                  {formatPeriod(payout.periodStart)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 sm:hidden">
                  <PayoutStatusBadge status={payout.status} />
                  <PayoutAction payout={payout} />
                </div>
              </TableCell>
              <TableCell className="text-right text-sm font-medium tabular-nums">
                {formatPrice(payout.amount)}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <PayoutStatusBadge status={payout.status} />
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground tabular-nums lg:table-cell">
                {payout.reference ?? "Not started"}
              </TableCell>
              <TableCell className="hidden text-right sm:table-cell">
                <PayoutAction payout={payout} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function DetailRow({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

function PayoutDialog({ payout }: { payout: PayoutRow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"

  function closeDialog() {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete("payout")
    nextParams.delete("saved")
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  const canStart = payout.status === "pending" && payout.isPeriodOver
  const canMarkPaid = payout.status === "processing"

  let submitLabel = canStart ? "Start payout" : "Mark as paid"
  if (isSaving) {
    submitLabel = "Saving..."
  }

  let title = `${payout.shopName} payout`
  let description = "This payout is complete."
  if (canStart) {
    title = `Start payout to ${payout.shopName}?`
    description =
      "This marks the payout as processing and gives it a reference. No money moves in the demo."
  } else if (canMarkPaid) {
    title = `Mark ${payout.shopName} payout as paid?`
    description =
      "Do this once the bank confirms the transfer. The shop will see it as paid."
  } else if (payout.status === "pending") {
    description = "This payout can start once its sales period has ended."
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
          <DialogDescription className="text-sm">
            {description}
          </DialogDescription>
        </DialogHeader>
        <dl className="divide-y text-sm">
          <DetailRow label="Amount">{formatPrice(payout.amount)}</DetailRow>
          <DetailRow label="Sales period">
            {formatPeriod(payout.periodStart)}
          </DetailRow>
          <DetailRow label="Method">{payout.method}</DetailRow>
          {payout.reference && (
            <DetailRow label="Reference">{payout.reference}</DetailRow>
          )}
        </dl>
        {canStart || canMarkPaid ? (
          <Form method="post" preventScrollReset>
            <input type="hidden" name="payoutId" value={payout.id} />
            <input
              type="hidden"
              name="step"
              value={canStart ? "start" : "paid"}
            />
            <DialogFooter className="gap-3">
              <DialogClose
                render={
                  <Button variant="outline" className={buttonSizeStyle} />
                }
              >
                Cancel
              </DialogClose>
              <Button
                type="submit"
                disabled={isSaving}
                className={buttonSizeStyle}
              >
                {submitLabel}
              </Button>
            </DialogFooter>
          </Form>
        ) : (
          <DialogFooter>
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Close
            </DialogClose>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

function NoMatchingPayouts() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No payouts match these filters</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different shop or status.
      </p>
      <Link
        to="/admin/payouts"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear filters
      </Link>
    </div>
  )
}

function NoPayoutsYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No payouts yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Shops are paid once a month. Their payouts will show up here.
      </p>
    </div>
  )
}

export default function AdminPayouts({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/payouts"
  const hasActiveFilters =
    searchParams.has("status") || searchParams.has("shop")
  const savedMessage = savedMessageByKey[loaderData.savedKey]
  const payoutCount = loaderData.payoutRows.length

  let readyNote = "None ready to start yet"
  if (loaderData.readyCount === 1) {
    readyNote = "1 ready to start"
  } else if (loaderData.readyCount > 1) {
    readyNote = `${loaderData.readyCount} ready to start`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Payouts
          </h1>
          <p className="mt-1 text-muted-foreground">
            Monthly payments to shops after commission. Sample records.
          </p>
        </div>
        <Button
          disabled
          aria-describedby={demoNoteId}
          className={cn(buttonSizeStyle, "self-start sm:self-auto")}
        >
          Pay all ready payouts
        </Button>
      </div>

      {savedMessage && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {savedMessage}
        </p>
      )}

      {loaderData.allPayoutCount === 0 ? (
        <NoPayoutsYet />
      ) : (
        <>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <SummaryCard
              label="Pending"
              value={formatPrice(loaderData.pendingTotal)}
              note={readyNote}
            />
            <SummaryCard
              label="Processing"
              value={formatPrice(loaderData.processingTotal)}
              note="Waiting for the bank to confirm"
            />
            <SummaryCard
              label="Paid out"
              value={formatPrice(loaderData.paidTotal)}
              note="All shops, all time"
            />
          </dl>

          <p
            id={demoNoteId}
            className="mt-6 flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground"
          >
            <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Starting a payout and marking it paid update the sample records.
            Sending bank transfers needs a payment provider, so paying
            everything at once is turned off in this demo.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:flex">
            <FilterSelect
              label="Filter by status"
              paramName="status"
              options={statusOptions}
            />
            <FilterSelect
              label="Filter by shop"
              paramName="shop"
              options={loaderData.shopOptions}
            />
          </div>

          <div className="mt-4 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p
              role="status"
              className="text-sm text-muted-foreground tabular-nums"
            >
              {payoutCount} {payoutCount === 1 ? "payout" : "payouts"}
            </p>
            {hasActiveFilters && (
              <Link
                to="/admin/payouts"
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
            {payoutCount === 0 ? (
              <NoMatchingPayouts />
            ) : (
              <PayoutTable payoutRows={loaderData.payoutRows} />
            )}
          </div>
        </>
      )}

      {loaderData.selectedPayout && (
        <PayoutDialog payout={loaderData.selectedPayout} />
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load payouts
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
