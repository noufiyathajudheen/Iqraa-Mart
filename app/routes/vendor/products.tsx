import {
  CircleCheckIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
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
import { StockBadge } from "~/components/shared/stock-badge"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { categoryList } from "~/lib/mock-data/categories"
import { productList } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { findVendorProduct } from "~/lib/products.server"
import { requireDemoRole } from "~/lib/session.server"
import { getStockStatus, stockOptions } from "~/lib/stock"
import { buttonSizeStyle } from "~/lib/styles"
import type { Product } from "~/lib/types"
import { cn, formatDate, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/products"

const productsPerPage = 10
type ProductRow = {
  id: string
  slug: string
  name: string
  imageUrl: string
  categoryName: string
  price: number
  oldPrice: number | null
  stock: number
  soldCount: number
  addedOn: string
}

function getCategoryName(categorySlug: string) {
  const category = categoryList.find(
    (category) => category.slug === categorySlug
  )
  return category ? category.name : "Uncategorised"
}

function matchesFilters(
  product: Product,
  searchText: string,
  category: string,
  stock: string
) {
  if (searchText !== "" && !product.name.toLowerCase().includes(searchText)) {
    return false
  }
  if (category !== "all" && product.categorySlug !== category) {
    return false
  }
  if (stock !== "all" && getStockStatus(product.stock) !== stock) {
    return false
  }
  return true
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const vendor = vendorList.find((vendor) => vendor.id === demoUser.vendorId)
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }

  const url = new URL(request.url)
  const searchText = (url.searchParams.get("q") ?? "").trim().toLowerCase()
  const category = url.searchParams.get("category") ?? "all"
  const stock = url.searchParams.get("stock") ?? "all"

  const vendorProducts = productList.filter(
    (product) => product.vendorId === vendor.id
  )

  const categoryOptions = [{ label: "All categories", value: "all" }]
  for (const categoryItem of categoryList) {
    const hasProducts = vendorProducts.some(
      (product) => product.categorySlug === categoryItem.slug
    )
    if (hasProducts) {
      categoryOptions.push({
        label: categoryItem.name,
        value: categoryItem.slug,
      })
    }
  }

  const matchingProducts = vendorProducts
    .filter((product) => matchesFilters(product, searchText, category, stock))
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

  const productRows = pageProducts.map((product) => {
    const row: ProductRow = {
      id: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      categoryName: getCategoryName(product.categorySlug),
      price: product.price,
      oldPrice: product.oldPrice,
      stock: product.stock,
      soldCount: product.soldCount,
      addedOn: product.addedOn,
    }
    return row
  })

  return {
    productRows,
    categoryOptions,
    totalCount,
    vendorProductCount: vendorProducts.length,
    page,
    pageCount,
    firstItemNumber: start + 1,
    lastItemNumber: start + pageProducts.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

export async function action({ request }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const formData = await request.formData()
  const intent = String(formData.get("intent") ?? "")
  const productId = String(formData.get("productId") ?? "")

  if (intent !== "delete-product") {
    throw data("Unknown action", { status: 400 })
  }

  const product = findVendorProduct(productId, demoUser.vendorId)
  const productIndex = productList.indexOf(product)
  productList.splice(productIndex, 1)

  return redirect("/vendor/products?saved=deleted")
}

export function meta() {
  return [{ title: "Products | Iqraa Mart" }]
}

const savedMessageByKey: Record<string, string> = {
  added: "Product added. It will show in your store once an admin approves it.",
  updated: "Product updated.",
  deleted: "Product deleted.",
}

function SearchForm() {
  const [searchParams] = useSearchParams()
  const searchText = searchParams.get("q") ?? ""
  const category = searchParams.get("category")
  const stock = searchParams.get("stock")

  return (
    <Form
      method="get"
      role="search"
      preventScrollReset
      className="flex flex-1 gap-2"
    >
      <label htmlFor="product-search" className="sr-only">
        Search your products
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
      {category && <input type="hidden" name="category" value={category} />}
      {stock && <input type="hidden" name="stock" value={stock} />}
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

function DeleteProductDialog({ product }: { product: ProductRow }) {
  const navigation = useNavigation()
  const isDeleting =
    navigation.state === "submitting" &&
    navigation.formData?.get("productId") === product.id

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Delete ${product.name}`}
            className="size-11 p-0 text-destructive md:size-9"
          />
        }
      >
        <Trash2Icon aria-hidden="true" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Delete {product.name}?
          </DialogTitle>
          <DialogDescription className="text-sm">
            Shoppers will no longer see this product in your store. This can't
            be undone.
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="delete-product" />
          <input type="hidden" name="productId" value={product.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Keep product
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={isDeleting}
              className={buttonSizeStyle}
            >
              {isDeleting ? "Deleting..." : "Delete product"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function ProductTableRow({ product }: { product: ProductRow }) {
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
            <Link
              to={`/product/${product.slug}`}
              className="text-sm font-medium whitespace-normal underline-offset-4 hover:text-primary hover:underline"
            >
              {product.name}
            </Link>
            <p className="text-sm text-muted-foreground md:hidden">
              {product.categoryName}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
        {product.categoryName}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums">
        <span className="font-medium">{formatPrice(product.price)}</span>
        {product.oldPrice && (
          <span className="block text-muted-foreground line-through">
            {formatPrice(product.oldPrice)}
          </span>
        )}
      </TableCell>
      <TableCell>
        <StockBadge stock={product.stock} />
      </TableCell>
      <TableCell className="hidden text-right text-sm tabular-nums lg:table-cell">
        {product.soldCount.toLocaleString("en-IN")}
      </TableCell>
      <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
        {formatDate(product.addedOn)}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          <Link
            to={`/vendor/products/${product.id}/edit`}
            aria-label={`Edit ${product.name}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "size-11 p-0 md:size-9"
            )}
          >
            <PencilIcon aria-hidden="true" />
          </Link>
          <DeleteProductDialog product={product} />
        </div>
      </TableCell>
    </TableRow>
  )
}

function ProductTable({ productRows }: { productRows: ProductRow[] }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Product</TableHead>
            <TableHead className="hidden h-11 text-sm md:table-cell">
              Category
            </TableHead>
            <TableHead className="h-11 text-right text-sm">Price</TableHead>
            <TableHead className="h-11 text-sm">Stock</TableHead>
            <TableHead className="hidden h-11 text-right text-sm lg:table-cell">
              Sold
            </TableHead>
            <TableHead className="hidden h-11 text-sm lg:table-cell">
              Added
            </TableHead>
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

function NoProductsYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <PackageIcon
        aria-hidden="true"
        className="mx-auto size-8 text-muted-foreground"
      />
      <h2 className="mt-3 text-lg font-medium">No products yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Add your first product so shoppers can find it in your store.
      </p>
      <Link
        to="/vendor/products/new"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        <PlusIcon aria-hidden="true" />
        Add product
      </Link>
    </div>
  )
}

function NoMatchingProducts() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No products match your search</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different name or remove a filter.
      </p>
      <Link
        to="/vendor/products"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear search and filters
      </Link>
    </div>
  )
}

export default function VendorProducts({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/vendor/products"

  const hasActiveFilters =
    searchParams.has("q") ||
    searchParams.has("category") ||
    searchParams.has("stock")
  const productWord = loaderData.totalCount === 1 ? "product" : "products"
  const savedMessage = savedMessageByKey[loaderData.savedKey]

  let resultText = `${loaderData.totalCount} ${productWord}`
  if (loaderData.totalCount > 0) {
    resultText = `Showing ${loaderData.firstItemNumber}–${loaderData.lastItemNumber} of ${loaderData.totalCount} ${productWord}`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Products
          </h1>
          <p className="mt-1 text-muted-foreground">
            Add, edit and remove the products in your store.
          </p>
        </div>
        <Link
          to="/vendor/products/new"
          className={cn(buttonVariants(), buttonSizeStyle, "self-start")}
        >
          <PlusIcon aria-hidden="true" />
          Add product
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

      {loaderData.vendorProductCount === 0 ? (
        <NoProductsYet />
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchForm />
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <FilterSelect
                label="Filter by category"
                paramName="category"
                options={loaderData.categoryOptions}
              />
              <FilterSelect
                label="Filter by stock"
                paramName="stock"
                options={stockOptions}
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
                to="/vendor/products"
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
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your products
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
