import {
  BanIcon,
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  EllipsisIcon,
  EyeIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react"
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
import { ListingPagination } from "~/components/shared/product-listing"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Input } from "~/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { vendorStatsList } from "~/lib/mock-data/dashboard"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Vendor, VendorStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/vendors"

const vendorsPerPage = 10

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Pending review", value: "pending" },
  { label: "Active", value: "active" },
  { label: "Suspended", value: "suspended" },
  { label: "Rejected", value: "rejected" },
]

const savedMessageByKey: Record<string, string> = {
  added: "Vendor added. Their owner account is on the Users page.",
  approved: "Shop approved. It's now live in the store.",
  rejected: "Application rejected. The shop won't appear in the store.",
  suspended: "Shop suspended. It's hidden from shoppers until reactivated.",
  reactivated: "Shop reactivated. It's live in the store again.",
}

const menuItemStyle = "min-h-11 text-sm md:min-h-9"

type StatusChange = "approve" | "reject" | "suspend" | "reactivate"

type VendorRow = {
  id: string
  slug: string
  name: string
  description: string
  ownerName: string
  email: string
  location: string
  status: VendorStatus
  commissionRate: number
  rating: number
  joinedOn: string
  productCount: number
  totalSales: number
}

function toVendorRow(vendor: Vendor) {
  const stats = vendorStatsList.find((stats) => stats.vendorId === vendor.id)
  const vendorProducts = productList.filter(
    (product) => product.vendorId === vendor.id
  )
  const row: VendorRow = {
    id: vendor.id,
    slug: vendor.slug,
    name: vendor.name,
    description: vendor.description,
    ownerName: vendor.ownerName,
    email: vendor.email,
    location: vendor.location,
    status: vendor.status,
    commissionRate: vendor.commissionRate,
    rating: vendor.rating,
    joinedOn: vendor.joinedOn,
    productCount: vendorProducts.length,
    totalSales: stats ? stats.totalSales : 0,
  }
  return row
}

function matchesFilters(vendor: Vendor, searchText: string, status: string) {
  if (searchText !== "") {
    const shopMatches = vendor.name.toLowerCase().includes(searchText)
    const ownerMatches = vendor.ownerName.toLowerCase().includes(searchText)
    const emailMatches = vendor.email.toLowerCase().includes(searchText)
    if (!shopMatches && !ownerMatches && !emailMatches) {
      return false
    }
  }
  if (status !== "all" && vendor.status !== status) {
    return false
  }
  return true
}

function getAllowedChanges(status: VendorStatus) {
  const allowedChanges: StatusChange[] = []
  if (status === "pending") {
    allowedChanges.push("approve", "reject")
  }
  if (status === "rejected") {
    allowedChanges.push("approve")
  }
  if (status === "active") {
    allowedChanges.push("suspend")
  }
  if (status === "suspended") {
    allowedChanges.push("reactivate")
  }
  return allowedChanges
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const status = url.searchParams.get("status") ?? "all"

  const matchingVendors = vendorList
    .filter((vendor) => matchesFilters(vendor, searchText, status))
    .sort((first, second) => second.joinedOn.localeCompare(first.joinedOn))

  const totalCount = matchingVendors.length
  const pageCount = Math.max(1, Math.ceil(totalCount / vendorsPerPage))

  let page = Number(url.searchParams.get("page") ?? 1)
  if (!Number.isInteger(page) || page < 1) {
    page = 1
  }
  if (page > pageCount) {
    page = pageCount
  }

  const start = (page - 1) * vendorsPerPage
  const pageVendors = matchingVendors.slice(start, start + vendorsPerPage)

  const selectedId = url.searchParams.get("vendor")
  const selectedVendor = vendorList.find((vendor) => vendor.id === selectedId)

  const pendingCount = vendorList.filter(
    (vendor) => vendor.status === "pending"
  ).length

  return {
    vendorRows: pageVendors.map(toVendorRow),
    selectedVendor: selectedVendor ? toVendorRow(selectedVendor) : null,
    dialog: url.searchParams.get("dialog") ?? "",
    pendingCount,
    totalCount,
    allVendorCount: vendorList.length,
    page,
    pageCount,
    firstItemNumber: start + 1,
    lastItemNumber: start + pageVendors.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

function getListUrl(request: Request, savedKey: string) {
  const url = new URL(request.url)
  url.searchParams.delete("vendor")
  url.searchParams.delete("dialog")
  url.searchParams.set("saved", savedKey)
  return `/admin/vendors?${url.searchParams.toString()}`
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const change = String(formData.get("change") ?? "")
  const vendorId = String(formData.get("vendorId") ?? "")

  const vendor = vendorList.find((vendor) => vendor.id === vendorId)
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }

  const allowedChanges: string[] = getAllowedChanges(vendor.status)
  if (!allowedChanges.includes(change)) {
    throw data("This change isn't allowed for the shop's current status", {
      status: 409,
    })
  }

  if (change === "approve") {
    vendor.status = "active"
    return redirect(getListUrl(request, "approved"))
  }
  if (change === "reject") {
    vendor.status = "rejected"
    return redirect(getListUrl(request, "rejected"))
  }
  if (change === "suspend") {
    vendor.status = "suspended"
    return redirect(getListUrl(request, "suspended"))
  }
  vendor.status = "active"
  return redirect(getListUrl(request, "reactivated"))
}

export function meta() {
  return [{ title: "Vendors | Iqraa Mart" }]
}

function getDialogLink(
  searchParams: URLSearchParams,
  vendorId: string,
  dialog: string
) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.set("vendor", vendorId)
  nextParams.set("dialog", dialog)
  return `?${nextParams.toString()}`
}

function getClosedDialogParams(searchParams: URLSearchParams) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.delete("vendor")
  nextParams.delete("dialog")
  return nextParams
}

function getChangeLabel(change: StatusChange) {
  if (change === "approve") {
    return "Approve shop"
  }
  if (change === "reject") {
    return "Reject application"
  }
  if (change === "suspend") {
    return "Suspend shop"
  }
  return "Reactivate shop"
}

function ChangeIcon({ change }: { change: StatusChange }) {
  if (change === "approve") {
    return <CircleCheckIcon aria-hidden="true" />
  }
  if (change === "reject") {
    return <CircleXIcon aria-hidden="true" />
  }
  if (change === "suspend") {
    return <BanIcon aria-hidden="true" />
  }
  return <RotateCcwIcon aria-hidden="true" />
}

function isDestructiveChange(change: StatusChange) {
  return change === "reject" || change === "suspend"
}

const badgeSizeStyle = "h-6 px-2.5 text-xs"

function VendorStatusBadge({ status }: { status: VendorStatus }) {
  if (status === "pending") {
    return (
      <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
        Pending review
      </Badge>
    )
  }
  if (status === "suspended") {
    return (
      <Badge variant="destructive" className={badgeSizeStyle}>
        Suspended
      </Badge>
    )
  }
  if (status === "rejected") {
    return (
      <Badge variant="outline" className={badgeSizeStyle}>
        Rejected
      </Badge>
    )
  }
  return (
    <Badge variant="secondary" className={badgeSizeStyle}>
      Active
    </Badge>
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
      <label htmlFor="vendor-search" className="sr-only">
        Search shops
      </label>
      <Input
        key={searchText}
        id="vendor-search"
        name="q"
        type="search"
        defaultValue={searchText}
        placeholder="Search by shop, owner or email"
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

function PendingNotice({ pendingCount }: { pendingCount: number }) {
  const [searchParams] = useSearchParams()
  if (pendingCount === 0 || searchParams.get("status") === "pending") {
    return null
  }

  let message = `${pendingCount} shops are waiting for your review.`
  if (pendingCount === 1) {
    message = "1 shop is waiting for your review."
  }

  return (
    <div className="mt-6 flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 text-card-foreground sm:flex-row sm:items-center">
      <div className="flex flex-1 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground"
        >
          <ClockIcon className="size-4" />
        </span>
        <p className="text-sm font-medium">{message}</p>
      </div>
      <Link
        to="/admin/vendors?status=pending"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-11 px-3 text-sm md:h-9"
        )}
      >
        Show pending shops
      </Link>
    </div>
  )
}

function VendorActionsMenu({ vendor }: { vendor: VendorRow }) {
  const [searchParams] = useSearchParams()
  const allowedChanges = getAllowedChanges(vendor.status)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Actions for ${vendor.name}`}
            className="size-11 p-0 md:size-9"
          />
        }
      >
        <EllipsisIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          className={menuItemStyle}
          render={<Link to={getDialogLink(searchParams, vendor.id, "view")} />}
        >
          <EyeIcon aria-hidden="true" />
          View details
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {allowedChanges.map((change) => (
          <DropdownMenuItem
            key={change}
            variant={isDestructiveChange(change) ? "destructive" : "default"}
            className={menuItemStyle}
            render={
              <Link to={getDialogLink(searchParams, vendor.id, change)} />
            }
          >
            <ChangeIcon change={change} />
            {getChangeLabel(change)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ReviewButtons({ vendor }: { vendor: VendorRow }) {
  const [searchParams] = useSearchParams()

  return (
    <div className="flex justify-end gap-2">
      <Link
        to={getDialogLink(searchParams, vendor.id, "reject")}
        aria-label={`Reject ${vendor.name}`}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "hidden h-9 px-3 text-sm md:inline-flex"
        )}
      >
        Reject
      </Link>
      <Link
        to={getDialogLink(searchParams, vendor.id, "approve")}
        aria-label={`Approve ${vendor.name}`}
        className={cn(
          buttonVariants(),
          "hidden h-9 px-3 text-sm md:inline-flex"
        )}
      >
        Approve
      </Link>
      <VendorActionsMenu vendor={vendor} />
    </div>
  )
}

function VendorTable({ vendorRows }: { vendorRows: VendorRow[] }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Shop</TableHead>
            <TableHead className="hidden h-11 text-sm md:table-cell">
              Owner
            </TableHead>
            <TableHead className="h-11 text-sm">Status</TableHead>
            <TableHead className="hidden h-11 text-right text-sm lg:table-cell">
              Products
            </TableHead>
            <TableHead className="hidden h-11 text-right text-sm lg:table-cell">
              Sales
            </TableHead>
            <TableHead className="hidden h-11 text-sm xl:table-cell">
              Joined
            </TableHead>
            <TableHead className="h-11 text-right text-sm">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vendorRows.map((vendor) => (
            <TableRow key={vendor.id}>
              <TableCell className="py-3">
                <p className="text-sm font-medium whitespace-normal">
                  {vendor.name}
                </p>
                <p className="text-sm whitespace-normal text-muted-foreground">
                  {vendor.location}
                </p>
                <p className="text-sm text-muted-foreground md:hidden">
                  {vendor.ownerName}
                </p>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <p className="text-sm">{vendor.ownerName}</p>
                <p className="text-sm text-muted-foreground">{vendor.email}</p>
              </TableCell>
              <TableCell>
                <VendorStatusBadge status={vendor.status} />
              </TableCell>
              <TableCell className="hidden text-right text-sm tabular-nums lg:table-cell">
                {vendor.productCount}
              </TableCell>
              <TableCell className="hidden text-right text-sm tabular-nums lg:table-cell">
                {formatPrice(vendor.totalSales)}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                {formatDate(vendor.joinedOn)}
              </TableCell>
              <TableCell className="text-right">
                {vendor.status === "pending" ? (
                  <ReviewButtons vendor={vendor} />
                ) : (
                  <VendorActionsMenu vendor={vendor} />
                )}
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
      <dd className="text-right font-medium break-all">{children}</dd>
    </div>
  )
}

function ViewVendorDialog({ vendor }: { vendor: VendorRow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const allowedChanges = getAllowedChanges(vendor.status)
  const destructiveChanges = allowedChanges.filter(isDestructiveChange)
  const otherChanges = allowedChanges.filter(
    (change) => !isDestructiveChange(change)
  )
  const footerChanges = [...destructiveChanges, ...otherChanges]

  function closeDialog() {
    setSearchParams(getClosedDialogParams(searchParams), {
      preventScrollReset: true,
    })
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {vendor.name}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {vendor.description}
          </DialogDescription>
        </DialogHeader>
        <dl className="divide-y text-sm">
          <DetailRow label="Status">
            <VendorStatusBadge status={vendor.status} />
          </DetailRow>
          <DetailRow label="Owner">{vendor.ownerName}</DetailRow>
          <DetailRow label="Email">{vendor.email}</DetailRow>
          <DetailRow label="Location">{vendor.location}</DetailRow>
          <DetailRow label="Commission">{vendor.commissionRate}%</DetailRow>
          <DetailRow label="Products">{vendor.productCount}</DetailRow>
          <DetailRow label="Total sales">
            {formatPrice(vendor.totalSales)}
          </DetailRow>
          <DetailRow label="Joined">{formatDate(vendor.joinedOn)}</DetailRow>
          {vendor.status === "active" && (
            <DetailRow label="Store page">
              <Link
                to={`/store/${vendor.slug}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                Open store
              </Link>
            </DetailRow>
          )}
        </dl>
        <DialogFooter className="gap-3">
          <DialogClose
            render={<Button variant="outline" className={buttonSizeStyle} />}
          >
            Close
          </DialogClose>
          {footerChanges.map((change) => (
            <Link
              key={change}
              to={getDialogLink(searchParams, vendor.id, change)}
              preventScrollReset
              className={cn(
                buttonVariants({
                  variant: isDestructiveChange(change) ? "outline" : "default",
                }),
                buttonSizeStyle
              )}
            >
              <ChangeIcon change={change} />
              {getChangeLabel(change)}
            </Link>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function getConfirmText(change: StatusChange, shopName: string) {
  if (change === "approve") {
    return {
      title: `Approve ${shopName}?`,
      description:
        "The shop goes live right away. Shoppers can find it and buy its products.",
    }
  }
  if (change === "reject") {
    return {
      title: `Reject ${shopName}?`,
      description:
        "The shop won't open in the store. You can still approve it later if they reapply.",
    }
  }
  if (change === "suspend") {
    return {
      title: `Suspend ${shopName}?`,
      description:
        "The shop is hidden from shoppers until you reactivate it. Existing orders are kept.",
    }
  }
  return {
    title: `Reactivate ${shopName}?`,
    description: "The shop goes live again and shoppers can buy from it.",
  }
}

function ConfirmChangeDialog({
  vendor,
  change,
}: {
  vendor: VendorRow
  change: StatusChange
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const confirmText = getConfirmText(change, vendor.name)

  function closeDialog() {
    setSearchParams(getClosedDialogParams(searchParams), {
      preventScrollReset: true,
    })
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {confirmText.title}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {confirmText.description}
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="change" value={change} />
          <input type="hidden" name="vendorId" value={vendor.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              variant={isDestructiveChange(change) ? "destructive" : "default"}
              disabled={isSaving}
              className={buttonSizeStyle}
            >
              {isSaving ? "Saving..." : getChangeLabel(change)}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function SelectedVendorDialog({
  vendor,
  dialog,
}: {
  vendor: VendorRow | null
  dialog: string
}) {
  if (!vendor) {
    return null
  }
  if (dialog === "view") {
    return <ViewVendorDialog vendor={vendor} />
  }
  const change = getAllowedChanges(vendor.status).find(
    (allowedChange) => allowedChange === dialog
  )
  if (change) {
    return <ConfirmChangeDialog vendor={vendor} change={change} />
  }
  return null
}

function NoMatchingVendors() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No shops match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different name or remove a filter.
      </p>
      <Link
        to="/admin/vendors"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

function NoVendorsYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No shops yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        When someone applies to sell, their shop shows up here. You can also add
        one with Add vendor.
      </p>
    </div>
  )
}

export default function AdminVendors({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/vendors"

  const hasActiveFilters = searchParams.has("q") || searchParams.has("status")
  const shopWord = loaderData.totalCount === 1 ? "shop" : "shops"
  const savedMessage = savedMessageByKey[loaderData.savedKey]

  let resultText = `${loaderData.totalCount} ${shopWord}`
  if (loaderData.totalCount > 0) {
    resultText = `Showing ${loaderData.firstItemNumber}–${loaderData.lastItemNumber} of ${loaderData.totalCount} ${shopWord}`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Vendors
          </h1>
          <p className="mt-1 text-muted-foreground">
            Review new shops and control which ones are live in the store.
          </p>
        </div>
        <Link
          to="/admin/vendors/new"
          className={cn(buttonVariants(), buttonSizeStyle, "self-start")}
        >
          <PlusIcon aria-hidden="true" />
          Add vendor
        </Link>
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

      {loaderData.allVendorCount === 0 ? (
        <NoVendorsYet />
      ) : (
        <>
          <PendingNotice pendingCount={loaderData.pendingCount} />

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
              {resultText}
            </p>
            {hasActiveFilters && (
              <Link
                to="/admin/vendors"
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
            {loaderData.vendorRows.length === 0 ? (
              <NoMatchingVendors />
            ) : (
              <VendorTable vendorRows={loaderData.vendorRows} />
            )}
          </div>

          <ListingPagination
            page={loaderData.page}
            pageCount={loaderData.pageCount}
          />
        </>
      )}

      <SelectedVendorDialog
        vendor={loaderData.selectedVendor}
        dialog={loaderData.dialog}
      />
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load vendors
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
