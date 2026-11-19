import { CircleCheckIcon, WarehouseIcon } from "lucide-react"
import { data, Link, useFetcher, useNavigation } from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { StockBadge } from "~/components/shared/stock-badge"
import { SummaryCard } from "~/components/shared/summary-card"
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
import { categoryList } from "~/lib/mock-data/categories"
import { productList } from "~/lib/mock-data/products"
import { getStockError, maxStock } from "~/lib/product-form"
import { findVendorProduct } from "~/lib/products.server"
import { requireDemoRole } from "~/lib/session.server"
import { getStockStatus, lowStockLimit, stockOptions } from "~/lib/stock"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/inventory"

type InventoryRow = {
  id: string
  name: string
  imageUrl: string
  categoryName: string
  stock: number
}

function getCategoryName(categorySlug: string) {
  const category = categoryList.find(
    (category) => category.slug === categorySlug
  )
  return category ? category.name : "Uncategorised"
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const url = new URL(request.url)
  const stockFilter = url.searchParams.get("stock") ?? "all"

  const vendorProducts = productList.filter(
    (product) => product.vendorId === demoUser.vendorId
  )

  let inStockCount = 0
  let lowStockCount = 0
  let outOfStockCount = 0
  for (const product of vendorProducts) {
    const status = getStockStatus(product.stock)
    if (status === "out-of-stock") {
      outOfStockCount += 1
    } else if (status === "low-stock") {
      lowStockCount += 1
    } else {
      inStockCount += 1
    }
  }

  const inventoryRows = vendorProducts
    .filter((product) => {
      if (stockFilter === "all") {
        return true
      }
      return getStockStatus(product.stock) === stockFilter
    })
    .sort((first, second) => first.stock - second.stock)
    .map((product) => {
      const row: InventoryRow = {
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        categoryName: getCategoryName(product.categorySlug),
        stock: product.stock,
      }
      return row
    })

  return {
    inventoryRows,
    vendorProductCount: vendorProducts.length,
    inStockCount,
    lowStockCount,
    outOfStockCount,
  }
}

export async function action({ request }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "vendor")
  const formData = await request.formData()
  const productId = String(formData.get("productId") ?? "")
  const stock = String(formData.get("stock") ?? "").trim()

  const product = findVendorProduct(productId, demoUser.vendorId)

  const stockError = getStockError(stock)
  if (stockError) {
    return data({ error: stockError }, { status: 400 })
  }

  product.stock = Number(stock)
  return { error: null }
}

export function meta() {
  return [{ title: "Inventory | Iqraa Mart" }]
}

function StockForm({ product }: { product: InventoryRow }) {
  const fetcher = useFetcher<typeof action>()
  const isSaving = fetcher.state !== "idle"
  const error = fetcher.data ? fetcher.data.error : null
  const isSaved = fetcher.state === "idle" && fetcher.data && !error

  const inputId = `stock-${product.id}`
  const errorId = `${inputId}-error`

  return (
    <fetcher.Form method="post" className="flex flex-col items-end gap-1">
      <input type="hidden" name="productId" value={product.id} />
      <div className="flex items-center gap-2">
        <label htmlFor={inputId} className="sr-only">
          Stock for {product.name}
        </label>
        <Input
          key={product.stock}
          id={inputId}
          name="stock"
          type="number"
          min={0}
          max={maxStock}
          step={1}
          inputMode="numeric"
          defaultValue={product.stock}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-11 w-20 px-3 text-right text-base tabular-nums md:text-sm"
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={isSaving}
          className={buttonSizeStyle}
        >
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {isSaved && (
        <p
          role="status"
          className="flex items-center gap-1 text-sm text-muted-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4" />
          Saved
        </p>
      )}
    </fetcher.Form>
  )
}

function InventoryTableRow({ product }: { product: InventoryRow }) {
  return (
    <TableRow>
      <TableCell className="py-3 align-top">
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
            <p className="text-sm text-muted-foreground">
              {product.categoryName}
            </p>
            <div className="mt-1 sm:hidden">
              <StockBadge stock={product.stock} />
            </div>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden py-3 align-top sm:table-cell">
        <StockBadge stock={product.stock} />
      </TableCell>
      <TableCell className="py-3 align-top">
        <StockForm product={product} />
      </TableCell>
    </TableRow>
  )
}

function InventoryTable({ inventoryRows }: { inventoryRows: InventoryRow[] }) {
  return (
    <div className="rounded-xl border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Product</TableHead>
            <TableHead className="hidden h-11 text-sm sm:table-cell">
              Status
            </TableHead>
            <TableHead className="h-11 text-right text-sm">
              Units in stock
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {inventoryRows.map((product) => (
            <InventoryTableRow key={product.id} product={product} />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function NoProductsYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <WarehouseIcon
        aria-hidden="true"
        className="mx-auto size-8 text-muted-foreground"
      />
      <h2 className="mt-3 text-lg font-medium">Nothing to track yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Add a product and its stock will show up here.
      </p>
      <Link
        to="/vendor/products/new"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Add product
      </Link>
    </div>
  )
}

function NoMatchingProducts() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No products at this stock level</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose a different stock level to see more products.
      </p>
      <Link
        to="/vendor/inventory"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Show all products
      </Link>
    </div>
  )
}

export default function VendorInventory({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/vendor/inventory"

  const productCount = loaderData.inventoryRows.length
  const productWord = productCount === 1 ? "product" : "products"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Inventory
      </h1>
      <p className="mt-1 text-muted-foreground">
        Keep stock up to date so shoppers only buy what you can send.
      </p>

      {loaderData.vendorProductCount === 0 ? (
        <NoProductsYet />
      ) : (
        <>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <SummaryCard
              label="In stock"
              value={String(loaderData.inStockCount)}
              note={`More than ${lowStockLimit} units`}
            />
            <SummaryCard
              label="Low stock"
              value={String(loaderData.lowStockCount)}
              note={`${lowStockLimit} units or fewer`}
            />
            <SummaryCard
              label="Out of stock"
              value={String(loaderData.outOfStockCount)}
              note="Needs restocking"
            />
          </dl>

          <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-3">
            <p
              role="status"
              className="text-sm text-muted-foreground tabular-nums"
            >
              {productCount} {productWord}, lowest stock first
            </p>
            <FilterSelect
              label="Filter by stock"
              paramName="stock"
              options={stockOptions}
            />
          </div>

          <div
            aria-busy={isUpdating}
            className={cn("transition-opacity", isUpdating && "opacity-60")}
          >
            {productCount === 0 ? (
              <NoMatchingProducts />
            ) : (
              <InventoryTable inventoryRows={loaderData.inventoryRows} />
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your inventory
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
