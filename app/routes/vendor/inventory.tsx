import {
  ChevronRightIcon,
  CircleCheckIcon,
  CircleXIcon,
  PackageCheckIcon,
  PackageIcon,
  TriangleAlertIcon,
  WarehouseIcon,
  type LucideIcon,
} from "lucide-react"
import { useState } from "react"
import { data, Link, useFetcher, useNavigation } from "react-router"

import { StockBadge } from "~/components/shared/stock-badge"
import { Badge } from "~/components/ui/badge"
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
import { getStockStatus, lowStockLimit } from "~/lib/stock"
import { buttonSizeStyle } from "~/lib/styles"
import type { Product } from "~/lib/types"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/inventory"
import { PageHeader } from "~/components/shared/page-header"

type VariantStock = {
  name: string
  stock: number
}

type InventoryRow = {
  id: string
  name: string
  imageUrl: string
  categoryName: string
  stock: number
  variants: VariantStock[]
}

function getCategoryName(categorySlug: string) {
  const category = categoryList.find(
    (category) => category.slug === categorySlug
  )
  return category ? category.name : "Uncategorised"
}

function getLowestStock(product: Product) {
  let lowestStock = product.stock
  for (const variant of product.variants) {
    lowestStock = Math.min(lowestStock, variant.stock)
  }
  return lowestStock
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
    const status = getStockStatus(getLowestStock(product))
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
      return getStockStatus(getLowestStock(product)) === stockFilter
    })
    .sort((first, second) => getLowestStock(first) - getLowestStock(second))
    .map((product) => {
      const row: InventoryRow = {
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        categoryName: getCategoryName(product.categorySlug),
        stock: product.stock,
        variants: product.variants.map((variant) => ({
          name: variant.name,
          stock: variant.stock,
        })),
      }
      return row
    })

  return {
    inventoryRows,
    stockFilter,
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
  const variantName = String(formData.get("variantName") ?? "")
  const stock = String(formData.get("stock") ?? "").trim()

  const product = findVendorProduct(productId, demoUser.vendorId)

  const stockError = getStockError(stock)
  if (stockError) {
    return data({ error: stockError }, { status: 400 })
  }

  if (product.variants.length === 0) {
    product.stock = Number(stock)
    return { error: null }
  }

  const variant = product.variants.find((item) => item.name === variantName)
  if (!variant) {
    return data(
      { error: "This variant no longer exists. Refresh the page." },
      { status: 400 }
    )
  }

  variant.stock = Number(stock)
  let totalStock = 0
  for (const item of product.variants) {
    totalStock += item.stock
  }
  product.stock = totalStock
  return { error: null }
}

export function meta() {
  return [{ title: "Inventory | Iqraa Mart" }]
}

type StockFormProps = {
  productId: string
  variantName: string
  inputId: string
  label: string
  stock: number
}

function StockForm({
  productId,
  variantName,
  inputId,
  label,
  stock,
}: StockFormProps) {
  const fetcher = useFetcher<typeof action>()
  const [value, setValue] = useState(String(stock))
  const isSaving = fetcher.state !== "idle"
  const isChanged = value !== String(stock)
  const error = fetcher.data ? fetcher.data.error : null
  const isSaved = fetcher.state === "idle" && fetcher.data && !error
  const errorId = `${inputId}-error`

  return (
    <fetcher.Form method="post" className="flex flex-col items-end gap-1">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="variantName" value={variantName} />
      <div className="flex items-center gap-2">
        {isSaved && !isChanged && (
          <CircleCheckIcon aria-hidden="true" className="size-4 text-primary" />
        )}
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <Input
          id={inputId}
          name="stock"
          type="number"
          min={0}
          max={maxStock}
          step={1}
          inputMode="numeric"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-11 w-20 px-3 text-right text-base tabular-nums md:text-sm"
        />
        <Button
          type="submit"
          disabled={isSaving || !isChanged}
          className={cn(buttonSizeStyle, "w-20", !isChanged && "invisible")}
        >
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p role="status" className="sr-only">
        {isSaved && !isChanged ? "Stock saved" : ""}
      </p>
    </fetcher.Form>
  )
}

function getVariantCounts(variants: VariantStock[]) {
  let outOfStockCount = 0
  let lowStockCount = 0
  for (const variant of variants) {
    const status = getStockStatus(variant.stock)
    if (status === "out-of-stock") {
      outOfStockCount += 1
    } else if (status === "low-stock") {
      lowStockCount += 1
    }
  }
  return { outOfStockCount, lowStockCount }
}

function VariantStatusBadge({ variants }: { variants: VariantStock[] }) {
  const { outOfStockCount, lowStockCount } = getVariantCounts(variants)

  if (outOfStockCount > 0) {
    const variantWord = outOfStockCount === 1 ? "variant" : "variants"
    return (
      <Badge variant="destructive">
        {outOfStockCount} {variantWord} out
      </Badge>
    )
  }
  if (lowStockCount > 0) {
    const variantWord = lowStockCount === 1 ? "variant" : "variants"
    return (
      <Badge className="bg-accent text-accent-foreground">
        {lowStockCount} {variantWord} low
      </Badge>
    )
  }
  return <Badge variant="secondary">All in stock</Badge>
}

function ProductInfo({
  product,
  isOpen,
}: {
  product: InventoryRow
  isOpen: boolean
}) {
  const hasVariants = product.variants.length > 0
  const variantWord = product.variants.length === 1 ? "variant" : "variants"

  return (
    <>
      <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
        {hasVariants && (
          <ChevronRightIcon
            aria-hidden="true"
            className={cn(
              "size-4 transition-transform duration-150",
              isOpen && "rotate-90"
            )}
          />
        )}
      </span>
      <img
        src={product.imageUrl}
        alt=""
        width={48}
        height={48}
        loading="lazy"
        className="size-12 shrink-0 rounded-sm bg-muted object-cover"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium whitespace-normal">
          {product.name}
        </span>
        <span className="block text-sm text-muted-foreground">
          {product.categoryName}
          {hasVariants && ` · ${product.variants.length} ${variantWord}`}
        </span>
      </span>
    </>
  )
}

function ProductStatus({ product }: { product: InventoryRow }) {
  if (product.variants.length > 0) {
    return <VariantStatusBadge variants={product.variants} />
  }
  return <StockBadge stock={product.stock} />
}

function InventoryProductRow({
  product,
  isOpen,
  onToggle,
}: {
  product: InventoryRow
  isOpen: boolean
  onToggle: () => void
}) {
  const hasVariants = product.variants.length > 0

  return (
    <TableRow className={cn(isOpen && "border-b-0 bg-muted/40")}>
      <TableCell className="py-3 align-middle">
        {hasVariants ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-label={`${isOpen ? "Hide" : "Show"} variants of ${product.name}`}
            className="-m-1 flex w-full cursor-pointer items-center gap-3 rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-ring pointer-fine:hover:bg-muted"
          >
            <ProductInfo product={product} isOpen={isOpen} />
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <ProductInfo product={product} isOpen={false} />
          </div>
        )}
        <div className="mt-2 pl-23 sm:hidden">
          <ProductStatus product={product} />
        </div>
      </TableCell>
      <TableCell className="hidden py-3 align-middle sm:table-cell">
        <ProductStatus product={product} />
      </TableCell>
      <TableCell className="py-3 align-middle">
        {hasVariants ? (
          <p className="pr-22 text-right text-sm tabular-nums">
            <span className="font-medium">{product.stock}</span>{" "}
            <span className="text-muted-foreground">in total</span>
          </p>
        ) : (
          <StockForm
            productId={product.id}
            variantName=""
            inputId={`stock-${product.id}`}
            label={`Stock for ${product.name}`}
            stock={product.stock}
          />
        )}
      </TableCell>
    </TableRow>
  )
}

function VariantTableRow({
  product,
  variant,
  index,
  isLast,
}: {
  product: InventoryRow
  variant: VariantStock
  index: number
  isLast: boolean
}) {
  return (
    <TableRow className={cn("bg-muted/40", !isLast && "border-b-0")}>
      <TableCell className="py-1.5 align-middle">
        <p className="pl-23 text-sm whitespace-normal">{variant.name}</p>
        <div className="mt-1 pl-23 sm:hidden">
          <StockBadge stock={variant.stock} />
        </div>
      </TableCell>
      <TableCell className="hidden py-1.5 align-middle sm:table-cell">
        <StockBadge stock={variant.stock} />
      </TableCell>
      <TableCell className="py-1.5 align-middle">
        <StockForm
          productId={product.id}
          variantName={variant.name}
          inputId={`stock-${product.id}-${index}`}
          label={`Stock for ${product.name}, ${variant.name}`}
          stock={variant.stock}
        />
      </TableCell>
    </TableRow>
  )
}

function InventoryTableRow({ product }: { product: InventoryRow }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <InventoryProductRow
        product={product}
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
      />
      {isOpen &&
        product.variants.map((variant, index) => (
          <VariantTableRow
            key={variant.name}
            product={product}
            variant={variant}
            index={index}
            isLast={index === product.variants.length - 1}
          />
        ))}
    </>
  )
}

function InventoryTable({ inventoryRows }: { inventoryRows: InventoryRow[] }) {
  return (
    <div className="rounded-lg border bg-card text-card-foreground">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 pl-10 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Product
            </TableHead>
            <TableHead className="hidden h-11 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:table-cell">
              Status
            </TableHead>
            <TableHead className="h-11 pr-24 text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Units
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
    <div className="mt-6 rounded-lg border border-dashed px-6 py-12 text-center">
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
    <div className="rounded-lg border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-medium">No products at this stock level</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Nothing needs attention here right now.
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

type StockTab = {
  label: string
  value: string
  count: number
  note: string
  icon: LucideIcon
  iconStyle: string
}

function StockTabs({
  tabList,
  activeValue,
}: {
  tabList: StockTab[]
  activeValue: string
}) {
  return (
    <nav aria-label="Filter by stock level" className="mt-6">
      <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {tabList.map((tab) => {
          const isActive = tab.value === activeValue
          const Icon = tab.icon
          let linkTo = `/vendor/inventory?stock=${tab.value}`
          if (tab.value === "all") {
            linkTo = "/vendor/inventory"
          }

          return (
            <li key={tab.value}>
              <Link
                to={linkTo}
                preventScrollReset
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col rounded-lg border bg-card p-4 text-card-foreground shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActive
                    ? "border-primary ring-1 ring-primary"
                    : "pointer-fine:hover:border-primary/40"
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      "text-xs font-semibold tracking-wide uppercase",
                      isActive ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {tab.label}
                  </span>
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-md",
                      tab.iconStyle
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                </span>
                <span className="mt-2 block text-2xl font-semibold tracking-tight tabular-nums md:text-3xl">
                  {tab.count}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {tab.note}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default function VendorInventory({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/vendor/inventory"

  const productCount = loaderData.inventoryRows.length
  const productWord = productCount === 1 ? "product" : "products"

  const tabList: StockTab[] = [
    {
      label: "All products",
      value: "all",
      count: loaderData.vendorProductCount,
      note: "Lowest stock first",
      icon: PackageIcon,
      iconStyle: "bg-primary text-primary-foreground",
    },
    {
      label: "In stock",
      value: "in-stock",
      count: loaderData.inStockCount,
      note: `More than ${lowStockLimit} units`,
      icon: PackageCheckIcon,
      iconStyle: "bg-secondary text-secondary-foreground",
    },
    {
      label: "Low stock",
      value: "low-stock",
      count: loaderData.lowStockCount,
      note: `${lowStockLimit} units or fewer`,
      icon: TriangleAlertIcon,
      iconStyle: "bg-accent text-accent-foreground",
    },
    {
      label: "Out of stock",
      value: "out-of-stock",
      count: loaderData.outOfStockCount,
      note: "Needs restocking",
      icon: CircleXIcon,
      iconStyle: "bg-destructive text-destructive-foreground",
    },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <PageHeader
        title="Inventory"
        description="Keep stock up to date so shoppers only buy what you can send."
      />

      {loaderData.vendorProductCount === 0 ? (
        <NoProductsYet />
      ) : (
        <>
          <StockTabs tabList={tabList} activeValue={loaderData.stockFilter} />

          <p
            role="status"
            className="mt-4 mb-3 text-sm text-muted-foreground tabular-nums"
          >
            Showing {productCount} {productWord}. Products with variants count
            as low or out of stock when any variant is.
          </p>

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
