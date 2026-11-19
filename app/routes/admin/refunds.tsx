import { CircleCheckIcon, InfoIcon, SearchIcon } from "lucide-react"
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
import { SummaryCard } from "~/components/shared/summary-card"
import { Badge } from "~/components/ui/badge"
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
import { refundList } from "~/lib/mock-data/refunds"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Refund, RefundStatus, RefundType } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/refunds"

const demoNoteId = "refund-demo-note"

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Waiting for review", value: "requested" },
  { label: "Approved", value: "approved" },
  { label: "Refunded", value: "refunded" },
  { label: "Declined", value: "declined" },
]

const savedMessageByKey: Record<string, string> = {
  approved: "Refund approved. It's ready to be issued.",
  declined: "Refund declined. The customer keeps their order.",
}

type RefundRow = {
  id: string
  orderId: string
  customerName: string
  type: RefundType
  reason: string
  amount: number
  method: string
  status: RefundStatus
  requestedOn: string
  resolvedOn: string | null
}

function getCustomerName(customerId: string) {
  const customer = customerList.find((customer) => customer.id === customerId)
  return customer ? customer.name : "Unknown customer"
}

function toRefundRow(refund: Refund) {
  const row: RefundRow = {
    id: refund.id,
    orderId: refund.orderId,
    customerName: getCustomerName(refund.customerId),
    type: refund.type,
    reason: refund.reason,
    amount: refund.amount,
    method: refund.method,
    status: refund.status,
    requestedOn: refund.requestedOn,
    resolvedOn: refund.resolvedOn,
  }
  return row
}

function matchesFilters(refund: Refund, searchText: string, status: string) {
  if (searchText !== "") {
    const orderMatches = refund.orderId.toLowerCase().includes(searchText)
    const customerMatches = getCustomerName(refund.customerId)
      .toLowerCase()
      .includes(searchText)
    if (!orderMatches && !customerMatches) {
      return false
    }
  }
  if (status !== "all" && refund.status !== status) {
    return false
  }
  return true
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const status = url.searchParams.get("status") ?? "all"

  const refundRows = refundList
    .filter((refund) => matchesFilters(refund, searchText, status))
    .sort((first, second) =>
      second.requestedOn.localeCompare(first.requestedOn)
    )
    .map(toRefundRow)

  let requestedCount = 0
  let requestedTotal = 0
  let approvedCount = 0
  let approvedTotal = 0
  let refundedTotal = 0
  for (const refund of refundList) {
    if (refund.status === "requested") {
      requestedCount += 1
      requestedTotal += refund.amount
    } else if (refund.status === "approved") {
      approvedCount += 1
      approvedTotal += refund.amount
    } else if (refund.status === "refunded") {
      refundedTotal += refund.amount
    }
  }

  const selectedId = url.searchParams.get("refund")
  const selectedRefund = refundList.find((refund) => refund.id === selectedId)

  return {
    refundRows,
    selectedRefund: selectedRefund ? toRefundRow(selectedRefund) : null,
    requestedCount,
    requestedTotal,
    approvedCount,
    approvedTotal,
    refundedTotal,
    allRefundCount: refundList.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const decision = String(formData.get("decision") ?? "")
  const refundId = String(formData.get("refundId") ?? "")

  const refund = refundList.find((refund) => refund.id === refundId)
  if (!refund) {
    throw data("Refund not found", { status: 404 })
  }
  if (refund.status !== "requested") {
    throw data("This refund has already been reviewed", { status: 409 })
  }
  if (decision !== "approve" && decision !== "decline") {
    throw data("Unknown decision", { status: 400 })
  }

  refund.status = decision === "approve" ? "approved" : "declined"
  refund.resolvedOn = new Date().toISOString().slice(0, 10)

  const url = new URL(request.url)
  url.searchParams.delete("refund")
  url.searchParams.set("saved", refund.status)
  return redirect(`/admin/refunds?${url.searchParams.toString()}`)
}

export function meta() {
  return [{ title: "Refunds | Iqraa Mart" }]
}

function getRefundLink(searchParams: URLSearchParams, refundId: string) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.set("refund", refundId)
  return `?${nextParams.toString()}`
}

function pluralize(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`
}

function getTypeLabel(type: RefundType) {
  if (type === "cancellation") {
    return "Cancellation"
  }
  return "Return"
}

const badgeSizeStyle = "h-6 px-2.5 text-xs"

function RefundStatusBadge({ status }: { status: RefundStatus }) {
  if (status === "requested") {
    return (
      <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
        Waiting for review
      </Badge>
    )
  }
  if (status === "approved") {
    return (
      <Badge variant="secondary" className={badgeSizeStyle}>
        Approved
      </Badge>
    )
  }
  if (status === "declined") {
    return (
      <Badge variant="outline" className={badgeSizeStyle}>
        Declined
      </Badge>
    )
  }
  return <Badge className={badgeSizeStyle}>Refunded</Badge>
}

function DemoNote() {
  return (
    <p
      id={demoNoteId}
      className="mt-6 flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground"
    >
      <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      Approving and declining update the sample records. Issuing a refund needs
      a payment provider, so that button is turned off in this demo.
    </p>
  )
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const status = searchParams.get("status")

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="refund-search" className="sr-only">
        Search refunds
      </label>
      <Input
        key={searchText}
        id="refund-search"
        name="q"
        type="search"
        defaultValue={searchText}
        placeholder="Search by order number or customer"
        className="h-11 min-w-0 flex-1 px-3 text-base md:text-sm"
      />
      {status && <input type="hidden" name="status" value={status} />}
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

const rowButtonStyle = "h-11 px-3 text-sm md:h-9"

function RefundAction({ refund }: { refund: RefundRow }) {
  const [searchParams] = useSearchParams()

  if (refund.status === "requested") {
    return (
      <Link
        to={getRefundLink(searchParams, refund.id)}
        preventScrollReset
        aria-label={`Review refund for ${refund.orderId}`}
        className={cn(buttonVariants(), rowButtonStyle)}
      >
        Review
      </Link>
    )
  }
  if (refund.status === "approved") {
    return (
      <Button
        variant="outline"
        disabled
        aria-describedby={demoNoteId}
        className={rowButtonStyle}
      >
        Issue refund
      </Button>
    )
  }
  return (
    <Link
      to={getRefundLink(searchParams, refund.id)}
      preventScrollReset
      aria-label={`View refund for ${refund.orderId}`}
      className={cn(buttonVariants({ variant: "ghost" }), rowButtonStyle)}
    >
      View
    </Link>
  )
}

function RefundTable({ refundRows }: { refundRows: RefundRow[] }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Order</TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Reason
            </TableHead>
            <TableHead className="h-11 text-right text-sm">Amount</TableHead>
            <TableHead className="hidden h-11 text-sm md:table-cell">
              Status
            </TableHead>
            <TableHead className="hidden h-11 text-right text-sm sm:table-cell">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {refundRows.map((refund) => (
            <TableRow key={refund.id}>
              <TableCell className="py-3">
                <Link
                  to={`/admin/orders/${refund.orderId}`}
                  className="text-sm font-medium underline-offset-4 hover:text-primary hover:underline"
                >
                  {refund.orderId}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {getTypeLabel(refund.type)} · {refund.customerName}
                </p>
                <p className="text-sm text-muted-foreground">
                  Requested {formatDate(refund.requestedOn)}
                </p>
                <div className="mt-2 md:hidden">
                  <RefundStatusBadge status={refund.status} />
                </div>
                <div className="mt-2 sm:hidden">
                  <RefundAction refund={refund} />
                </div>
              </TableCell>
              <TableCell className="hidden max-w-64 text-sm whitespace-normal text-muted-foreground lg:table-cell">
                {refund.reason}
              </TableCell>
              <TableCell className="text-right text-sm font-medium tabular-nums">
                {formatPrice(refund.amount)}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <RefundStatusBadge status={refund.status} />
              </TableCell>
              <TableCell className="hidden text-right sm:table-cell">
                <RefundAction refund={refund} />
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

function RefundDialog({ refund }: { refund: RefundRow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const isRequested = refund.status === "requested"

  function closeDialog() {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete("refund")
    nextParams.delete("saved")
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {getTypeLabel(refund.type)} refund for {refund.orderId}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {refund.reason}
          </DialogDescription>
        </DialogHeader>
        <dl className="divide-y text-sm">
          <DetailRow label="Status">
            <RefundStatusBadge status={refund.status} />
          </DetailRow>
          <DetailRow label="Customer">{refund.customerName}</DetailRow>
          <DetailRow label="Amount">{formatPrice(refund.amount)}</DetailRow>
          <DetailRow label="Refund to">{refund.method}</DetailRow>
          <DetailRow label="Requested">
            {formatDate(refund.requestedOn)}
          </DetailRow>
          {refund.resolvedOn && (
            <DetailRow label="Reviewed">
              {formatDate(refund.resolvedOn)}
            </DetailRow>
          )}
        </dl>
        {isRequested ? (
          <Form method="post" preventScrollReset>
            <input type="hidden" name="refundId" value={refund.id} />
            <DialogFooter className="gap-3">
              <Button
                type="submit"
                name="decision"
                value="decline"
                variant="outline"
                disabled={isSaving}
                className={buttonSizeStyle}
              >
                Decline
              </Button>
              <Button
                type="submit"
                name="decision"
                value="approve"
                disabled={isSaving}
                className={buttonSizeStyle}
              >
                {isSaving
                  ? "Saving..."
                  : `Approve ${formatPrice(refund.amount)}`}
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

function NoMatchingRefunds() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No refunds match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Check the order number or remove a filter.
      </p>
      <Link
        to="/admin/refunds"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

function NoRefundsYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No refund requests yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        When a customer asks to cancel or return an order, it shows up here.
      </p>
    </div>
  )
}

export default function AdminRefunds({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/refunds"
  const hasActiveFilters = searchParams.has("q") || searchParams.has("status")
  const savedMessage = savedMessageByKey[loaderData.savedKey]
  const refundCount = loaderData.refundRows.length

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Refunds
      </h1>
      <p className="mt-1 text-muted-foreground">
        Review cancellation and return requests from customers. Sample records.
      </p>

      {savedMessage && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {savedMessage}
        </p>
      )}

      {loaderData.allRefundCount === 0 ? (
        <NoRefundsYet />
      ) : (
        <>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <SummaryCard
              label="Waiting for review"
              value={formatPrice(loaderData.requestedTotal)}
              note={pluralize(loaderData.requestedCount, "request")}
            />
            <SummaryCard
              label="Approved, not yet issued"
              value={formatPrice(loaderData.approvedTotal)}
              note={pluralize(loaderData.approvedCount, "refund")}
            />
            <SummaryCard
              label="Refunded"
              value={formatPrice(loaderData.refundedTotal)}
              note="Sent back to customers"
            />
          </dl>

          <DemoNote />

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchForm />
            <FilterSelect
              label="Filter by status"
              paramName="status"
              options={statusOptions}
            />
          </div>

          <div className="mt-4 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p
              role="status"
              className="text-sm text-muted-foreground tabular-nums"
            >
              {pluralize(refundCount, "refund")}
            </p>
            {hasActiveFilters && (
              <Link
                to="/admin/refunds"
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
            {refundCount === 0 ? (
              <NoMatchingRefunds />
            ) : (
              <RefundTable refundRows={loaderData.refundRows} />
            )}
          </div>
        </>
      )}

      {loaderData.selectedRefund && (
        <RefundDialog refund={loaderData.selectedRefund} />
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load refunds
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
