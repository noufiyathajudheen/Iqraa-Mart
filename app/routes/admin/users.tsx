import {
  CircleCheckIcon,
  EllipsisIcon,
  EyeIcon,
  PencilIcon,
  RotateCcwIcon,
  SearchIcon,
  UserXIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import {
  data,
  Form,
  Link,
  redirect,
  useActionData,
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { orderList } from "~/lib/mock-data/orders"
import { platformUserList } from "~/lib/mock-data/users"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { PlatformUser, UserRole, UserStatus } from "~/lib/types"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/users"

const usersPerPage = 10
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const roleOptions = [
  { label: "All roles", value: "all" },
  { label: "Customers", value: "customer" },
  { label: "Vendors", value: "vendor" },
  { label: "Admins", value: "admin" },
]

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Active", value: "active" },
  { label: "Suspended", value: "suspended" },
]

const savedMessageByKey: Record<string, string> = {
  updated: "User details saved.",
  suspended: "User suspended. They can no longer sign in.",
  reactivated: "User reactivated. They can sign in again.",
}

const menuItemStyle = "min-h-11 text-sm md:min-h-9"

type UserRow = {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
  joinedOn: string
  shopName: string | null
  shopSlug: string | null
  orderCount: number
}

type FieldErrors = {
  name?: string
  email?: string
  phone?: string
}

type EditValues = {
  name: string
  email: string
  phone: string
}

function toUserRow(user: PlatformUser) {
  const shop = vendorList.find((vendor) => vendor.id === user.vendorId)
  const userOrders = orderList.filter((order) => order.customerId === user.id)
  const row: UserRow = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    joinedOn: user.joinedOn,
    shopName: shop ? shop.name : null,
    shopSlug: shop ? shop.slug : null,
    orderCount: userOrders.length,
  }
  return row
}

function matchesFilters(
  user: PlatformUser,
  searchText: string,
  role: string,
  status: string
) {
  if (searchText !== "") {
    const nameMatches = user.name.toLowerCase().includes(searchText)
    const emailMatches = user.email.toLowerCase().includes(searchText)
    if (!nameMatches && !emailMatches) {
      return false
    }
  }
  if (role !== "all" && user.role !== role) {
    return false
  }
  if (status !== "all" && user.status !== status) {
    return false
  }
  return true
}

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const role = url.searchParams.get("role") ?? "all"
  const status = url.searchParams.get("status") ?? "all"

  const matchingUsers = platformUserList
    .filter((user) => matchesFilters(user, searchText, role, status))
    .sort((first, second) => second.joinedOn.localeCompare(first.joinedOn))

  const totalCount = matchingUsers.length
  const pageCount = Math.max(1, Math.ceil(totalCount / usersPerPage))

  let page = Number(url.searchParams.get("page") ?? 1)
  if (!Number.isInteger(page) || page < 1) {
    page = 1
  }
  if (page > pageCount) {
    page = pageCount
  }

  const start = (page - 1) * usersPerPage
  const pageUsers = matchingUsers.slice(start, start + usersPerPage)

  const selectedId = url.searchParams.get("user")
  const selectedUser = platformUserList.find((user) => user.id === selectedId)

  return {
    userRows: pageUsers.map(toUserRow),
    selectedUser: selectedUser ? toUserRow(selectedUser) : null,
    dialog: url.searchParams.get("dialog") ?? "",
    currentAdminId: admin.id,
    totalCount,
    allUserCount: platformUserList.length,
    page,
    pageCount,
    firstItemNumber: start + 1,
    lastItemNumber: start + pageUsers.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function getEditErrors(values: EditValues, userId: string) {
  const fieldErrors: FieldErrors = {}

  if (values.name.length < 2) {
    fieldErrors.name = "Enter a full name, at least 2 characters."
  } else if (values.name.length > 60) {
    fieldErrors.name = "Keep the name under 60 characters."
  }

  const otherUserWithEmail = platformUserList.find(
    (user) => user.email === values.email && user.id !== userId
  )
  if (!emailPattern.test(values.email)) {
    fieldErrors.email = "Enter a valid email, like name@example.com."
  } else if (otherUserWithEmail) {
    fieldErrors.email = "This email is already used by another account."
  }

  const phoneDigits = values.phone.replace(/\D/g, "")
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    fieldErrors.phone = "Enter a phone number with 7 to 15 digits."
  } else if (/[^\d\s()+-]/.test(values.phone)) {
    fieldErrors.phone = "Use only digits, spaces, brackets, + and -."
  }

  return fieldErrors
}

function getListUrl(request: Request, savedKey: string) {
  const url = new URL(request.url)
  url.searchParams.delete("user")
  url.searchParams.delete("dialog")
  url.searchParams.set("saved", savedKey)
  return `/admin/users?${url.searchParams.toString()}`
}

export async function action({ request }: Route.ActionArgs) {
  const admin = await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const intent = readText(formData, "intent")
  const userId = readText(formData, "userId")

  const user = platformUserList.find((user) => user.id === userId)
  if (!user) {
    throw data("User not found", { status: 404 })
  }

  if (intent === "update-user") {
    const values: EditValues = {
      name: readText(formData, "name"),
      email: readText(formData, "email").toLowerCase(),
      phone: readText(formData, "phone"),
    }
    const fieldErrors = getEditErrors(values, user.id)
    if (Object.keys(fieldErrors).length > 0) {
      return data({ userId: user.id, fieldErrors, values }, { status: 400 })
    }
    user.name = values.name
    user.email = values.email
    user.phone = values.phone
    return redirect(getListUrl(request, "updated"))
  }

  if (intent === "suspend-user" || intent === "reactivate-user") {
    if (user.id === admin.id) {
      throw data("You can't change your own account status", { status: 403 })
    }
    if (intent === "suspend-user") {
      user.status = "suspended"
      return redirect(getListUrl(request, "suspended"))
    }
    user.status = "active"
    return redirect(getListUrl(request, "reactivated"))
  }

  throw data("Unknown action", { status: 400 })
}

export function meta() {
  return [{ title: "Users | Iqraa Mart" }]
}

function getRoleLabel(role: UserRole) {
  if (role === "admin") {
    return "Admin"
  }
  if (role === "vendor") {
    return "Vendor"
  }
  return "Customer"
}

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <Badge variant="outline" className="h-6 px-2.5 text-xs">
      {getRoleLabel(role)}
    </Badge>
  )
}

function StatusBadge({ status }: { status: UserStatus }) {
  if (status === "suspended") {
    return (
      <Badge variant="destructive" className="h-6 px-2.5 text-xs">
        Suspended
      </Badge>
    )
  }
  return (
    <Badge variant="secondary" className="h-6 px-2.5 text-xs">
      Active
    </Badge>
  )
}

function getDialogLink(
  searchParams: URLSearchParams,
  userId: string,
  dialog: string
) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.set("user", userId)
  nextParams.set("dialog", dialog)
  return `?${nextParams.toString()}`
}

function getClosedDialogParams(searchParams: URLSearchParams) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.delete("user")
  nextParams.delete("dialog")
  return nextParams
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const role = searchParams.get("role")
  const status = searchParams.get("status")

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="user-search" className="sr-only">
        Search users
      </label>
      <Input
        key={searchText}
        id="user-search"
        name="q"
        type="search"
        defaultValue={searchText}
        placeholder="Search by name or email"
        className="h-11 min-w-0 flex-1 px-3 text-base md:text-sm"
      />
      {role && <input type="hidden" name="role" value={role} />}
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

function UserActionsMenu({
  user,
  isCurrentAdmin,
}: {
  user: UserRow
  isCurrentAdmin: boolean
}) {
  const [searchParams] = useSearchParams()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Actions for ${user.name}`}
            className="size-11 p-0 md:size-9"
          />
        }
      >
        <EllipsisIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          className={menuItemStyle}
          render={<Link to={getDialogLink(searchParams, user.id, "view")} />}
        >
          <EyeIcon aria-hidden="true" />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem
          className={menuItemStyle}
          render={<Link to={getDialogLink(searchParams, user.id, "edit")} />}
        >
          <PencilIcon aria-hidden="true" />
          Edit details
        </DropdownMenuItem>
        {!isCurrentAdmin && (
          <>
            <DropdownMenuSeparator />
            {user.status === "active" ? (
              <DropdownMenuItem
                variant="destructive"
                className={menuItemStyle}
                render={
                  <Link to={getDialogLink(searchParams, user.id, "status")} />
                }
              >
                <UserXIcon aria-hidden="true" />
                Suspend user
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                className={menuItemStyle}
                render={
                  <Link to={getDialogLink(searchParams, user.id, "status")} />
                }
              >
                <RotateCcwIcon aria-hidden="true" />
                Reactivate user
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function UserTable({
  userRows,
  currentAdminId,
}: {
  userRows: UserRow[]
  currentAdminId: string
}) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">User</TableHead>
            <TableHead className="hidden h-11 text-sm sm:table-cell">
              Role
            </TableHead>
            <TableHead className="h-11 text-sm">Status</TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Joined
            </TableHead>
            <TableHead className="h-11 text-right text-sm">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {userRows.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="py-3">
                <p className="text-sm font-medium whitespace-normal">
                  {user.name}
                  {user.id === currentAdminId && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (you)
                    </span>
                  )}
                </p>
                <p className="text-sm break-all whitespace-normal text-muted-foreground">
                  {user.email}
                </p>
                <p className="text-sm text-muted-foreground sm:hidden">
                  {getRoleLabel(user.role)}
                </p>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <RoleBadge role={user.role} />
              </TableCell>
              <TableCell>
                <StatusBadge status={user.status} />
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                {formatDate(user.joinedOn)}
              </TableCell>
              <TableCell className="text-right">
                <UserActionsMenu
                  user={user}
                  isCurrentAdmin={user.id === currentAdminId}
                />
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

function ViewUserDialog({ user }: { user: UserRow }) {
  const [searchParams, setSearchParams] = useSearchParams()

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
            {user.name}
          </DialogTitle>
          <DialogDescription className="text-sm">
            Account details
          </DialogDescription>
        </DialogHeader>
        <dl className="divide-y text-sm">
          <DetailRow label="Email">{user.email}</DetailRow>
          <DetailRow label="Phone">{user.phone}</DetailRow>
          <DetailRow label="Role">{getRoleLabel(user.role)}</DetailRow>
          <DetailRow label="Status">
            <StatusBadge status={user.status} />
          </DetailRow>
          <DetailRow label="Joined">{formatDate(user.joinedOn)}</DetailRow>
          {user.role === "customer" && (
            <DetailRow label="Orders">{user.orderCount}</DetailRow>
          )}
          {user.shopName && user.shopSlug && (
            <DetailRow label="Shop">
              <Link
                to={`/store/${user.shopSlug}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {user.shopName}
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
          <Link
            to={getDialogLink(searchParams, user.id, "edit")}
            preventScrollReset
            className={cn(buttonVariants(), buttonSizeStyle)}
          >
            <PencilIcon aria-hidden="true" />
            Edit details
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type EditFieldProps = {
  name: keyof EditValues
  label: string
  type: string
  autoComplete: string
  defaultValue: string
  error?: string
}

function EditField({
  name,
  label,
  type,
  autoComplete,
  defaultValue,
  error,
}: EditFieldProps) {
  const inputId = `edit-user-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-11 px-3 text-base md:text-sm"
      />
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

function EditUserDialog({ user }: { user: UserRow }) {
  const [searchParams, setSearchParams] = useSearchParams()

  function closeDialog() {
    setSearchParams(getClosedDialogParams(searchParams), {
      preventScrollReset: true,
    })
  }
  const actionData = useActionData<typeof action>()
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"

  let fieldErrors: FieldErrors = {}
  let values: EditValues = {
    name: user.name,
    email: user.email,
    phone: user.phone,
  }
  if (actionData && actionData.userId === user.id) {
    fieldErrors = actionData.fieldErrors
    values = actionData.values
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Edit {user.name}
          </DialogTitle>
          <DialogDescription className="text-sm">
            Changes are saved to the demo data until the server restarts.
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset noValidate>
          <input type="hidden" name="intent" value="update-user" />
          <input type="hidden" name="userId" value={user.id} />
          <FieldGroup className="gap-4">
            <EditField
              name="name"
              label="Full name"
              type="text"
              autoComplete="off"
              defaultValue={values.name}
              error={fieldErrors.name}
            />
            <EditField
              name="email"
              label="Email"
              type="email"
              autoComplete="off"
              defaultValue={values.email}
              error={fieldErrors.email}
            />
            <EditField
              name="phone"
              label="Phone"
              type="tel"
              autoComplete="off"
              defaultValue={values.phone}
              error={fieldErrors.phone}
            />
          </FieldGroup>
          <DialogFooter className="mt-6 gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={isSaving}
              className={buttonSizeStyle}
            >
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function StatusDialog({ user }: { user: UserRow }) {
  const [searchParams, setSearchParams] = useSearchParams()

  function closeDialog() {
    setSearchParams(getClosedDialogParams(searchParams), {
      preventScrollReset: true,
    })
  }
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const isSuspending = user.status === "active"

  let title = `Reactivate ${user.name}?`
  let description = "They will be able to sign in and use their account again."
  let confirmLabel = "Reactivate user"
  if (isSuspending) {
    title = `Suspend ${user.name}?`
    description =
      "They won't be able to sign in until you reactivate them. Their orders and data are kept."
    confirmLabel = "Suspend user"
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
        <Form method="post" preventScrollReset>
          <input
            type="hidden"
            name="intent"
            value={isSuspending ? "suspend-user" : "reactivate-user"}
          />
          <input type="hidden" name="userId" value={user.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              variant={isSuspending ? "destructive" : "default"}
              disabled={isSaving}
              className={buttonSizeStyle}
            >
              {isSaving ? "Saving..." : confirmLabel}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function NoMatchingUsers() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No users match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different name or email, or remove a filter.
      </p>
      <Link
        to="/admin/users"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

function NoUsersYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No users yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        People who create an account or open a shop will show up here.
      </p>
    </div>
  )
}

function SelectedUserDialog({
  user,
  dialog,
  currentAdminId,
}: {
  user: UserRow | null
  dialog: string
  currentAdminId: string
}) {
  if (!user) {
    return null
  }
  if (dialog === "view") {
    return <ViewUserDialog user={user} />
  }
  if (dialog === "edit") {
    return <EditUserDialog user={user} />
  }
  if (dialog === "status" && user.id !== currentAdminId) {
    return <StatusDialog user={user} />
  }
  return null
}

export default function AdminUsers({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/users"

  const hasActiveFilters =
    searchParams.has("q") ||
    searchParams.has("role") ||
    searchParams.has("status")
  const userWord = loaderData.totalCount === 1 ? "user" : "users"
  const savedMessage = savedMessageByKey[loaderData.savedKey]

  let resultText = `${loaderData.totalCount} ${userWord}`
  if (loaderData.totalCount > 0) {
    resultText = `Showing ${loaderData.firstItemNumber}–${loaderData.lastItemNumber} of ${loaderData.totalCount} ${userWord}`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Users
      </h1>
      <p className="mt-1 text-muted-foreground">
        Find accounts, update their details and suspend access.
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

      {loaderData.allUserCount === 0 ? (
        <NoUsersYet />
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchForm />
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <FilterSelect
                label="Filter by role"
                paramName="role"
                options={roleOptions}
              />
              <FilterSelect
                label="Filter by status"
                paramName="status"
                options={statusOptions}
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
                to="/admin/users"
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
            {loaderData.userRows.length === 0 ? (
              <NoMatchingUsers />
            ) : (
              <UserTable
                userRows={loaderData.userRows}
                currentAdminId={loaderData.currentAdminId}
              />
            )}
          </div>

          <ListingPagination
            page={loaderData.page}
            pageCount={loaderData.pageCount}
          />
        </>
      )}

      <SelectedUserDialog
        user={loaderData.selectedUser}
        dialog={loaderData.dialog}
        currentAdminId={loaderData.currentAdminId}
      />
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load users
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
