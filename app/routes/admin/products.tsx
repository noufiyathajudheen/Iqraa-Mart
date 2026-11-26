import {
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  EllipsisIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react"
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
import { categoryList } from "~/lib/mock-data/categories"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Product, ProductStatus } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/products"
import { PageHeader } from "~/components/shared/page-header"

const productsPerPage = 10

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Pending review", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
]

const savedMessageByKey: Record<string, string> = {
  approved: "Product approved. It's now visible in the store.",
  rejected: "Product rejected. It's hidden from shoppers.",
  updated: "Product details saved.",
  added: "Product added. It's now live in the store.",
}

const menuItemStyle = "min-h-11 text-sm md:min-h-9"

type ReviewChange = "approve" | "reject"

type ProductRow = {
  id: string
  slug: string
  name: string
  description: string
  imageUrl: string
  categoryName: string
  shopName: string
  price: number
  oldPrice: number | null
  stock: number
  status: ProductStatus
  addedOn: string
}

function toProductRow(product: Product) {
  const category = categoryList.find(
    (category) => category.slug === product.categorySlug
  )
  const shop = vendorList.find((vendor) => vendor.id === product.vendorId)
  const row: ProductRow = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    imageUrl: product.imageUrl,
    categoryName: category ? category.name : "Uncategorised",
    shopName: shop ? shop.name : "Unknown shop",
    price: product.price,
    oldPrice: product.oldPrice,
    stock: product.stock,
    status: product.status,
    addedOn: product.addedOn,
  }
  return row
}

function matchesFilters(
  product: Product,
  searchText: string,
  status: string,
  category: string,
  shop: string
) {
  if (searchText !== "" && !product.name.toLowerCase().includes(searchText)) {
    return false
  }
  if (status !== "all" && product.status !== status) {
    return false
  }
  if (category !== "all" && product.categorySlug !== category) {
    return false
  }
  if (shop !== "all" && product.vendorId !== shop) {
    return false
  }
  return true
}

function getAllowedChanges(status: ProductStatus) {
  const allowedChanges: ReviewChange[] = []
  if (status !== "approved") {
    allowedChanges.push("approve")
  }
  if (status !== "rejected") {
    allowedChanges.push("reject")
  }
  return allowedChanges
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const status = url.searchParams.get("status") ?? "all"
  const category = url.searchParams.get("category") ?? "all"
  const shop = url.searchParams.get("shop") ?? "all"

  const matchingProducts = productList
    .filter((product) =>
      matchesFilters(product, searchText, status, category, shop)
    )
    .sort((first, second) => second.addedOn.localeCompare(first.addedOn))

  const totalCount = matchingProducts.length
  const pageCount = Math.max(1, Math.ceil(totalCount / productsPerPage))

  let page = Number(url.searchParams.get("page") ?? 1)
  if (!Number.isInteger(page) || page < 1) {
    page = 1
  }
  if (page > pageCount) {
    page = pageCount
  }

  const start = (page - 1) * productsPerPage
  const pageProducts = matchingProducts.slice(start, start + productsPerPage)

  const selectedId = url.searchParams.get("product")
  const selectedProduct = productList.find(
    (product) => product.id === selectedId
  )

  const pendingCount = productList.filter(
    (product) => product.status === "pending"
  ).length

  const categoryOptions = [{ label: "All categories", value: "all" }]
  for (const categoryItem of categoryList) {
    categoryOptions.push({ label: categoryItem.name, value: categoryItem.slug })
  }

  const shopOptions = [{ label: "All shops", value: "all" }]
  for (const vendor of vendorList) {
    shopOptions.push({ label: vendor.name, value: vendor.id })
  }

  return {
    productRows: pageProducts.map(toProductRow),
    selectedProduct: selectedProduct ? toProductRow(selectedProduct) : null,
    dialog: url.searchParams.get("dialog") ?? "",
    categoryOptions,
    shopOptions,
    pendingCount,
    totalCount,
    allProductCount: productList.length,
    page,
    pageCount,
    firstItemNumber: start + 1,
    lastItemNumber: start + pageProducts.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

function getListUrl(request: Request, savedKey: string) {
  const url = new URL(request.url)
  url.searchParams.delete("product")
  url.searchParams.delete("dialog")
  url.searchParams.set("saved", savedKey)
  return `/admin/products?${url.searchParams.toString()}`
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const change = String(formData.get("change") ?? "")
  const productId = String(formData.get("productId") ?? "")

  const product = productList.find((product) => product.id === productId)
  if (!product) {
    throw data("Product not found", { status: 404 })
  }

  const allowedChanges: string[] = getAllowedChanges(product.status)
  if (!allowedChanges.includes(change)) {
    throw data("This change isn't allowed for the product's current status", {
      status: 409,
    })
  }

  if (change === "approve") {
    product.status = "approved"
    return redirect(getListUrl(request, "approved"))
  }
  product.status = "rejected"
  return redirect(getListUrl(request, "rejected"))
}

export function meta() {
  return [{ title: "Products | Iqraa Mart" }]
}

function getDialogLink(
  searchParams: URLSearchParams,
  productId: string,
  dialog: string
) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.set("product", productId)
  nextParams.set("dialog", dialog)
  return `?${nextParams.toString()}`
}

function getClosedDialogParams(searchParams: URLSearchParams) {
  const nextParams = new URLSearchParams(searchParams)
  nextParams.delete("saved")
  nextParams.delete("product")
  nextParams.delete("dialog")
  return nextParams
}

function getChangeLabel(change: ReviewChange) {
  if (change === "approve") {
    return "Approve product"
  }
  return "Reject product"
}

function ChangeIcon({ change }: { change: ReviewChange }) {
  if (change === "approve") {
    return <CircleCheckIcon aria-hidden="true" />
  }
  return <CircleXIcon aria-hidden="true" />
}

const badgeSizeStyle = "h-6 px-2.5 text-xs"

function ProductStatusBadge({ status }: { status: ProductStatus }) {
  if (status === "pending") {
    return (
      <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
        Pending review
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
      Approved
    </Badge>
  )
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const hiddenParamNames = ["status", "category", "shop"]

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="product-search" className="sr-only">
        Search products
      </label>
      <Input
        key={searchText}
        id="product-search"
        name="q"
        type="search"
        defaultValue={searchText}
        placeholder="Search by product name"
        className="h-11 min-w-0 flex-1 px-3 text-base md:text-sm"
      />
      {hiddenParamNames.map((paramName) => {
        const value = searchParams.get(paramName)
        if (!value) {
          return null
        }
        return (
          <input key={paramName} type="hidden" name={paramName} value={value} />
        )
      })}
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

  let message = `${pendingCount} products are waiting for your review.`
  if (pendingCount === 1) {
    message = "1 product is waiting for your review."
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
        to="/admin/products?status=pending"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-11 px-3 text-sm md:h-9"
        )}
      >
        Show pending products
      </Link>
    </div>
  )
}

function ProductActionsMenu({ product }: { product: ProductRow }) {
  const [searchParams] = useSearchParams()
  const allowedChanges = getAllowedChanges(product.status)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Actions for ${product.name}`}
            className="size-11 p-0 md:size-9"
          />
        }
      >
        <EllipsisIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          className={menuItemStyle}
          render={
            <Link to={getDialogLink(searchParams, product.id, "review")} />
          }
        >
          <EyeIcon aria-hidden="true" />
          Review details
        </DropdownMenuItem>
        <DropdownMenuItem
          className={menuItemStyle}
          render={<Link to={`/admin/products/${product.id}/edit`} />}
        >
          <PencilIcon aria-hidden="true" />
          Edit product
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {allowedChanges.map((change) => (
          <DropdownMenuItem
            key={change}
            variant={change === "reject" ? "destructive" : "default"}
            className={menuItemStyle}
            render={
              <Link to={getDialogLink(searchParams, product.id, change)} />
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

function ProductTableRow({ product }: { product: ProductRow }) {
  const [searchParams] = useSearchParams()

  return (
    <TableRow>
      <TableCell className="py-3">
        <div className="flex items-center gap-3">
          <img
            src={product.imageUrl}
            alt=""
            width={48}
            height={48}
            loading="lazy"
            className="size-12 shrink-0 rounded-md bg-muted object-cover"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium whitespace-normal">
              {product.name}
            </p>
            <p className="text-sm whitespace-normal text-muted-foreground">
              {product.shopName}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
        {product.categoryName}
      </TableCell>
      <TableCell className="hidden text-right text-sm font-medium tabular-nums sm:table-cell">
        {formatPrice(product.price)}
      </TableCell>
      <TableCell className="hidden text-right text-sm tabular-nums md:table-cell">
        {product.stock}
      </TableCell>
      <TableCell>
        <ProductStatusBadge status={product.status} />
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-2">
          {product.status === "pending" && (
            <Link
              to={getDialogLink(searchParams, product.id, "review")}
              aria-label={`Review ${product.name}`}
              className={cn(
                buttonVariants(),
                "hidden h-9 px-3 text-sm md:inline-flex"
              )}
            >
              Review
            </Link>
          )}
          <ProductActionsMenu product={product} />
        </div>
      </TableCell>
    </TableRow>
  )
}

function ProductTable({ productRows }: { productRows: ProductRow[] }) {
  return (
    <div className="rounded-lg border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Product</TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Category
            </TableHead>
            <TableHead className="hidden h-11 text-right text-sm sm:table-cell">
              Price
            </TableHead>
            <TableHead className="hidden h-11 text-right text-sm md:table-cell">
              Stock
            </TableHead>
            <TableHead className="h-11 text-sm">Status</TableHead>
            <TableHead className="h-11 text-right text-sm">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {productRows.map((product) => (
            <ProductTableRow key={product.id} product={product} />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function ReviewDialog({ product }: { product: ProductRow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const allowedChanges = getAllowedChanges(product.status)

  function closeDialog() {
    setSearchParams(getClosedDialogParams(searchParams), {
      preventScrollReset: true,
    })
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {product.name}
          </DialogTitle>
          <DialogDescription className="text-sm">
            Sold by {product.shopName} · Added {formatDate(product.addedOn)}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 sm:flex-row">
          <img
            src={product.imageUrl}
            alt={product.name}
            width={160}
            height={160}
            className="aspect-square w-full rounded-lg bg-muted object-cover sm:size-40 sm:shrink-0"
          />
          <dl className="flex-1 divide-y text-sm">
            <div className="flex justify-between gap-4 pb-2">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <ProductStatusBadge status={product.status} />
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-muted-foreground">Category</dt>
              <dd className="font-medium">{product.categoryName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-muted-foreground">Price</dt>
              <dd className="text-right font-medium tabular-nums">
                {formatPrice(product.price)}
                {product.oldPrice && (
                  <span className="ml-2 font-normal text-muted-foreground line-through">
                    {formatPrice(product.oldPrice)}
                  </span>
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-muted-foreground">Stock</dt>
              <dd className="font-medium tabular-nums">{product.stock}</dd>
            </div>
          </dl>
        </div>
        <div>
          <h3 className="text-sm font-medium">Description</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {product.description}
          </p>
        </div>
        <DialogFooter className="gap-3">
          <Link
            to={`/admin/products/${product.id}/edit`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              buttonSizeStyle,
              "sm:mr-auto"
            )}
          >
            <PencilIcon aria-hidden="true" />
            Edit
          </Link>
          {allowedChanges.map((change) => (
            <Link
              key={change}
              to={getDialogLink(searchParams, product.id, change)}
              preventScrollReset
              className={cn(
                buttonVariants({
                  variant: change === "reject" ? "outline" : "default",
                }),
                buttonSizeStyle
              )}
            >
              <ChangeIcon change={change} />
              {change === "approve" ? "Approve" : "Reject"}
            </Link>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ConfirmChangeDialog({
  product,
  change,
}: {
  product: ProductRow
  change: ReviewChange
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"

  let title = `Approve ${product.name}?`
  let description =
    "The product goes live right away and shoppers can buy it from the store."
  if (change === "reject") {
    title = `Reject ${product.name}?`
    description =
      "The product is hidden from shoppers. You can approve it later if the shop fixes it."
  }

  function closeDialog() {
    setSearchParams(getClosedDialogParams(searchParams), {
      preventScrollReset: true,
    })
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
          <input type="hidden" name="change" value={change} />
          <input type="hidden" name="productId" value={product.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              variant={change === "reject" ? "destructive" : "default"}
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

function SelectedProductDialog({
  product,
  dialog,
}: {
  product: ProductRow | null
  dialog: string
}) {
  if (!product) {
    return null
  }
  if (dialog === "review") {
    return <ReviewDialog product={product} />
  }
  const change = getAllowedChanges(product.status).find(
    (allowedChange) => allowedChange === dialog
  )
  if (change) {
    return <ConfirmChangeDialog product={product} change={change} />
  }
  return null
}

function NoMatchingProducts() {
  return (
    <div className="border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No products match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different name or remove a filter.
      </p>
      <Link
        to="/admin/products"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

function NoProductsYet() {
  return (
    <div className="mt-6 border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No products yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        When shops add products, they will show up here for review.
      </p>
    </div>
  )
}

export default function AdminProducts({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/products"

  const hasActiveFilters =
    searchParams.has("q") ||
    searchParams.has("status") ||
    searchParams.has("category") ||
    searchParams.has("shop")
  const productWord = loaderData.totalCount === 1 ? "product" : "products"
  const savedMessage = savedMessageByKey[loaderData.savedKey]

  let resultText = `${loaderData.totalCount} ${productWord}`
  if (loaderData.totalCount > 0) {
    resultText = `Showing ${loaderData.firstItemNumber}–${loaderData.lastItemNumber} of ${loaderData.totalCount} ${productWord}`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <PageHeader
        title="Products"
        description="Review new products and decide what shoppers can see."
      >
        <Link
          to="/admin/products/new"
          className={cn(buttonVariants(), buttonSizeStyle, "self-start")}
        >
          <PlusIcon aria-hidden="true" />
          Add product
        </Link>
      </PageHeader>

      {savedMessage && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {savedMessage}
        </p>
      )}

      {loaderData.allProductCount === 0 ? (
        <NoProductsYet />
      ) : (
        <>
          <PendingNotice pendingCount={loaderData.pendingCount} />

          <div className="mt-6 flex flex-col gap-3 xl:flex-row xl:items-center">
            <SearchForm />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:flex">
              <FilterSelect
                label="Filter by status"
                paramName="status"
                options={statusOptions}
              />
              <FilterSelect
                label="Filter by category"
                paramName="category"
                options={loaderData.categoryOptions}
              />
              <FilterSelect
                label="Filter by shop"
                paramName="shop"
                options={loaderData.shopOptions}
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
                to="/admin/products"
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
            {loaderData.productRows.length === 0 ? (
              <NoMatchingProducts />
            ) : (
              <ProductTable productRows={loaderData.productRows} />
            )}
          </div>

          <ListingPagination
            page={loaderData.page}
            pageCount={loaderData.pageCount}
          />
        </>
      )}

      <SelectedProductDialog
        product={loaderData.selectedProduct}
        dialog={loaderData.dialog}
      />
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load products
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
