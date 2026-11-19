import { DownloadIcon } from "lucide-react"
import { Link, useNavigation, useSearchParams } from "react-router"

import { SummaryCard } from "~/components/shared/summary-card"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip"
import { categoryList } from "~/lib/mock-data/categories"
import { platformSalesByMonth } from "~/lib/mock-data/dashboard"
import { categorySalesByMonth, shopSalesByMonth } from "~/lib/mock-data/reports"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/reports"

const cardStyle = "rounded-xl border bg-card p-5 text-card-foreground"

type MonthRow = {
  month: string
  label: string
  sales: number
  orders: number
  averageOrder: number
  isInProgress: boolean
}

type RankedItem = {
  name: string
  sales: number
}

type ChartBar = {
  key: string
  label: string
  value: number
  isInProgress: boolean
}

function formatMonth(month: string, style: "short" | "long") {
  return new Date(`${month}-01`).toLocaleDateString("en-US", {
    month: style,
    year: style === "long" ? "numeric" : undefined,
    timeZone: "UTC",
  })
}

function getAverage(total: number, count: number) {
  if (count === 0) {
    return 0
  }
  return Math.round(total / count)
}

function addToRanking(ranking: RankedItem[], name: string, sales: number) {
  const existing = ranking.find((item) => item.name === name)
  if (existing) {
    existing.sales += sales
  } else {
    ranking.push({ name, sales })
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const allMonths = platformSalesByMonth.map((month) => month.month)
  const firstMonth = allMonths[0] ?? ""
  const lastMonth = allMonths[allMonths.length - 1] ?? ""

  const url = new URL(request.url)
  let fromMonth = url.searchParams.get("from") ?? firstMonth
  let toMonth = url.searchParams.get("to") ?? lastMonth
  if (!allMonths.includes(fromMonth)) {
    fromMonth = firstMonth
  }
  if (!allMonths.includes(toMonth)) {
    toMonth = lastMonth
  }
  if (fromMonth > toMonth) {
    const earlierMonth = toMonth
    toMonth = fromMonth
    fromMonth = earlierMonth
  }

  function isInRange(month: string) {
    return month >= fromMonth && month <= toMonth
  }

  const currentMonth = new Date().toISOString().slice(0, 7)
  const monthRows: MonthRow[] = platformSalesByMonth
    .filter((month) => isInRange(month.month))
    .map((month) => ({
      month: month.month,
      label: formatMonth(month.month, "short"),
      sales: month.sales,
      orders: month.orders,
      averageOrder: getAverage(month.sales, month.orders),
      isInProgress: month.month === currentMonth,
    }))

  let totalSales = 0
  let totalOrders = 0
  for (const row of monthRows) {
    totalSales += row.sales
    totalOrders += row.orders
  }

  const shopRanking: RankedItem[] = []
  let totalCommission = 0
  for (const entry of shopSalesByMonth) {
    if (!isInRange(entry.month)) {
      continue
    }
    const shop = vendorList.find((vendor) => vendor.id === entry.vendorId)
    if (!shop) {
      continue
    }
    totalCommission += Math.round((entry.sales * shop.commissionRate) / 100)
    addToRanking(shopRanking, shop.name, entry.sales)
  }

  const categoryRanking: RankedItem[] = []
  for (const entry of categorySalesByMonth) {
    if (!isInRange(entry.month)) {
      continue
    }
    const category = categoryList.find(
      (category) => category.slug === entry.categorySlug
    )
    addToRanking(
      categoryRanking,
      category ? category.name : entry.categorySlug,
      entry.sales
    )
  }

  shopRanking.sort((first, second) => second.sales - first.sales)
  categoryRanking.sort((first, second) => second.sales - first.sales)

  const monthOptions = allMonths.map((month) => ({
    label: formatMonth(month, "long"),
    value: month,
  }))

  return {
    fromMonth,
    toMonth,
    rangeLabel: `${formatMonth(fromMonth, "long")} – ${formatMonth(toMonth, "long")}`,
    monthOptions,
    monthRows,
    totalSales,
    totalOrders,
    averageOrder: getAverage(totalSales, totalOrders),
    totalCommission,
    shopRanking,
    categoryRanking,
    hasInProgressMonth: monthRows.some((row) => row.isInProgress),
  }
}

export function meta() {
  return [{ title: "Reports | Iqraa Mart" }]
}

const compactRupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
})

function formatCompactPrice(price: number) {
  return compactRupeeFormat.format(price)
}

function formatCount(count: number) {
  return count.toLocaleString("en-IN")
}

function getLargest(values: number[]) {
  let largest = 0
  for (const value of values) {
    if (value > largest) {
      largest = value
    }
  }
  return largest
}

function getPercent(value: number, largest: number) {
  if (largest === 0) {
    return 0
  }
  return Math.round((value / largest) * 100)
}

type MonthSelectProps = {
  id: string
  label: string
  paramName: string
  value: string
  options: { label: string; value: string }[]
}

function MonthSelect({
  id,
  label,
  paramName,
  value,
  options,
}: MonthSelectProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  function changeMonth(newValue: string | null) {
    if (!newValue) {
      return
    }
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set(paramName, newValue)
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Select value={value} onValueChange={changeMonth} items={options}>
        <SelectTrigger
          id={id}
          className="h-11 w-full text-sm data-[size=default]:h-11 sm:w-48"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="min-h-11 text-sm md:min-h-9"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

type QuickRange = {
  label: string
  from: string
  to: string
}

function getQuickRanges(months: string[]) {
  const lastMonth = months[months.length - 1]
  const quickRanges: QuickRange[] = []
  if (!lastMonth) {
    return quickRanges
  }
  quickRanges.push({ label: "This month", from: lastMonth, to: lastMonth })
  if (months.length >= 3) {
    quickRanges.push({
      label: "Last 3 months",
      from: months[months.length - 3],
      to: lastMonth,
    })
  }
  quickRanges.push({ label: "All months", from: months[0], to: lastMonth })
  return quickRanges
}

function DateFilters({
  fromMonth,
  toMonth,
  monthOptions,
}: {
  fromMonth: string
  toMonth: string
  monthOptions: { label: string; value: string }[]
}) {
  const quickRanges = getQuickRanges(monthOptions.map((option) => option.value))

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <MonthSelect
          id="report-from"
          label="From"
          paramName="from"
          value={fromMonth}
          options={monthOptions}
        />
        <MonthSelect
          id="report-to"
          label="To"
          paramName="to"
          value={toMonth}
          options={monthOptions}
        />
      </div>
      <nav aria-label="Quick date ranges" className="flex flex-wrap gap-2">
        {quickRanges.map((range) => {
          const isActive = range.from === fromMonth && range.to === toMonth
          return (
            <Link
              key={range.label}
              to={`?from=${range.from}&to=${range.to}`}
              preventScrollReset
              aria-current={isActive ? "true" : undefined}
              className={cn(
                buttonVariants({ variant: isActive ? "secondary" : "ghost" }),
                "h-11 px-3 text-sm md:h-9"
              )}
            >
              {range.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

function MonthBarChart({
  id,
  title,
  bars,
  formatValue,
  formatShortValue,
}: {
  id: string
  title: string
  bars: ChartBar[]
  formatValue: (value: number) => string
  formatShortValue: (value: number) => string
}) {
  const largest = getLargest(bars.map((bar) => bar.value))

  return (
    <section aria-labelledby={`${id}-heading`} className={cardStyle}>
      <h2 id={`${id}-heading`} className="text-base font-semibold">
        {title}
      </h2>
      {bars.length === 0 ? (
        <p className="mt-4 flex h-48 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
          No data for these dates.
        </p>
      ) : (
        <>
          <ul
            aria-label={title}
            className="mt-4 flex h-52 items-end gap-2 border-b sm:gap-4"
          >
            {bars.map((bar) => (
              <li
                key={bar.key}
                className="mx-auto flex h-full w-full max-w-14 flex-col"
              >
                <span className="text-center text-xs text-muted-foreground tabular-nums">
                  {formatShortValue(bar.value)}
                </span>
                <Tooltip>
                  <TooltipTrigger
                    aria-label={`${bar.label}: ${formatValue(bar.value)}`}
                    className="group mt-1 flex flex-1 items-end rounded-t-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        "w-full rounded-t-sm transition-opacity group-hover:opacity-80",
                        bar.isInProgress ? "bg-chart-1/40" : "bg-chart-1"
                      )}
                      style={{ height: `${getPercent(bar.value, largest)}%` }}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <span className="font-medium">{bar.label}</span>
                    <span className="tabular-nums">
                      {formatValue(bar.value)}
                    </span>
                  </TooltipContent>
                </Tooltip>
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="mt-2 flex gap-2 sm:gap-4">
            {bars.map((bar) => (
              <span
                key={bar.key}
                className="mx-auto w-full max-w-14 text-center text-xs text-muted-foreground"
              >
                {bar.isInProgress ? `${bar.label}*` : bar.label}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function RankedBars({
  id,
  title,
  description,
  items,
}: {
  id: string
  title: string
  description: string
  items: RankedItem[]
}) {
  const largest = getLargest(items.map((item) => item.sales))

  return (
    <section aria-labelledby={`${id}-heading`} className={cardStyle}>
      <h2 id={`${id}-heading`} className="text-base font-semibold">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-lg bg-muted px-4 py-8 text-center text-sm text-muted-foreground">
          No sales for these dates.
        </p>
      ) : (
        <ul aria-label={title} className="mt-4 flex flex-col gap-4">
          {items.map((item) => (
            <li key={item.name}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>{item.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {formatPrice(item.sales)}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-sm bg-muted">
                <div
                  className="h-full rounded-sm bg-chart-1"
                  style={{ width: `${getPercent(item.sales, largest)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type LoaderData = Route.ComponentProps["loaderData"]

function MonthlyTable({ loaderData }: { loaderData: LoaderData }) {
  return (
    <section aria-labelledby="breakdown-heading" className={cardStyle}>
      <h2 id="breakdown-heading" className="text-base font-semibold">
        Monthly breakdown
      </h2>
      <Table className="mt-3">
        <TableHeader>
          <TableRow>
            <TableHead className="h-11 text-sm">Month</TableHead>
            <TableHead className="h-11 text-right text-sm">Orders</TableHead>
            <TableHead className="h-11 text-right text-sm">Sales</TableHead>
            <TableHead className="hidden h-11 text-right text-sm sm:table-cell">
              Average order
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loaderData.monthRows.map((row) => (
            <TableRow key={row.month}>
              <TableCell className="text-sm">
                <span className="sm:hidden">{row.label}</span>
                <span className="hidden sm:inline">
                  {formatMonth(row.month, "long")}
                </span>
                {row.isInProgress && (
                  <span className="text-muted-foreground"> (so far)</span>
                )}
              </TableCell>
              <TableCell className="text-right text-sm tabular-nums">
                {formatCount(row.orders)}
              </TableCell>
              <TableCell className="text-right text-sm tabular-nums">
                {formatPrice(row.sales)}
              </TableCell>
              <TableCell className="hidden text-right text-sm tabular-nums sm:table-cell">
                {formatPrice(row.averageOrder)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="text-sm font-semibold">Total</TableCell>
            <TableCell className="text-right text-sm font-semibold tabular-nums">
              {formatCount(loaderData.totalOrders)}
            </TableCell>
            <TableCell className="text-right text-sm font-semibold tabular-nums">
              {formatPrice(loaderData.totalSales)}
            </TableCell>
            <TableCell className="hidden text-right text-sm font-semibold tabular-nums sm:table-cell">
              {formatPrice(loaderData.averageOrder)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </section>
  )
}

function downloadReport(loaderData: LoaderData) {
  const lines = ["Month,Orders,Sales (INR),Average order (INR)"]
  for (const row of loaderData.monthRows) {
    lines.push(`${row.month},${row.orders},${row.sales},${row.averageOrder}`)
  }
  lines.push(
    `Total,${loaderData.totalOrders},${loaderData.totalSales},${loaderData.averageOrder}`
  )

  const file = new Blob([lines.join("\n")], { type: "text/csv" })
  const fileUrl = URL.createObjectURL(file)
  const link = document.createElement("a")
  link.href = fileUrl
  link.download = `sales-report-${loaderData.fromMonth}-to-${loaderData.toMonth}.csv`
  link.click()
  URL.revokeObjectURL(fileUrl)
}

export default function AdminReports({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation()
  const isUpdating =
    navigation.state === "loading" &&
    navigation.location.pathname === "/admin/reports"

  const salesBars: ChartBar[] = loaderData.monthRows.map((row) => ({
    key: row.month,
    label: row.label,
    value: row.sales,
    isInProgress: row.isInProgress,
  }))
  const orderBars: ChartBar[] = loaderData.monthRows.map((row) => ({
    key: row.month,
    label: row.label,
    value: row.orders,
    isInProgress: row.isInProgress,
  }))

  function formatOrders(count: number) {
    return `${formatCount(count)} orders`
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Reports
          </h1>
          <p className="mt-1 text-muted-foreground">
            Sales across the marketplace for {loaderData.rangeLabel}. Sample
            figures.
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <Button
            variant="outline"
            onClick={() => downloadReport(loaderData)}
            disabled={loaderData.monthRows.length === 0}
            className={cn(buttonSizeStyle, "self-start sm:self-auto")}
          >
            <DownloadIcon aria-hidden="true" />
            Export CSV
          </Button>
          <p className="text-xs text-muted-foreground">
            Demo: downloads the sample monthly breakdown
          </p>
        </div>
      </div>

      <div className="mt-6">
        <DateFilters
          fromMonth={loaderData.fromMonth}
          toMonth={loaderData.toMonth}
          monthOptions={loaderData.monthOptions}
        />
      </div>

      <div
        aria-busy={isUpdating}
        className={cn(
          "mt-6 flex flex-col gap-4 transition-opacity",
          isUpdating && "opacity-60"
        )}
      >
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            label="Sales"
            value={formatPrice(loaderData.totalSales)}
            note="All shops"
          />
          <SummaryCard
            label="Orders"
            value={formatCount(loaderData.totalOrders)}
            note={`Across ${loaderData.monthRows.length} ${loaderData.monthRows.length === 1 ? "month" : "months"}`}
          />
          <SummaryCard
            label="Average order"
            value={formatPrice(loaderData.averageOrder)}
            note="Sales divided by orders"
          />
          <SummaryCard
            label="Commission"
            value={formatPrice(loaderData.totalCommission)}
            note="At each shop's current rate"
          />
        </dl>

        <div className="grid gap-4 lg:grid-cols-2">
          <MonthBarChart
            id="monthly-sales"
            title="Sales by month"
            bars={salesBars}
            formatValue={formatPrice}
            formatShortValue={formatCompactPrice}
          />
          <MonthBarChart
            id="monthly-orders"
            title="Orders by month"
            bars={orderBars}
            formatValue={formatOrders}
            formatShortValue={formatCount}
          />
        </div>
        {loaderData.hasInProgressMonth && (
          <p className="-mt-2 text-sm text-muted-foreground">
            * This month is still in progress.
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <RankedBars
            id="top-shops"
            title="Top shops"
            description="Sales for each shop in these months"
            items={loaderData.shopRanking}
          />
          <RankedBars
            id="category-sales"
            title="Sales by category"
            description="Sales for each category in these months"
            items={loaderData.categoryRanking}
          />
        </div>

        <MonthlyTable loaderData={loaderData} />
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load reports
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
