import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { useState } from "react"
import { data, Form, Link, useNavigation } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { commissionSettings } from "~/lib/mock-data/commission-settings"
import { vendorStatsList } from "~/lib/mock-data/dashboard"
import { vendorList } from "~/lib/mock-data/vendors"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/commission"

const maxRate = 50
const defaultRateKey = "default"
const cardStyle = "rounded-xl border bg-card p-5 text-card-foreground"

type ShopRate = {
  id: string
  name: string
  rate: number
  totalSales: number
}

type FieldErrors = Record<string, string>

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const shopRates: ShopRate[] = vendorList.map((vendor) => {
    const stats = vendorStatsList.find((stats) => stats.vendorId === vendor.id)
    return {
      id: vendor.id,
      name: vendor.name,
      rate: vendor.commissionRate,
      totalSales: stats ? stats.totalSales : 0,
    }
  })

  return {
    defaultRate: commissionSettings.defaultRate,
    shopRates,
  }
}

function parseRate(text: string) {
  if (!/^\d+$/.test(text.trim())) {
    return null
  }
  const rate = Number(text)
  if (rate > maxRate) {
    return null
  }
  return rate
}

const rateError = `Enter a whole number from 0 to ${maxRate}.`

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()

  const fieldErrors: FieldErrors = {}
  const defaultRate = parseRate(String(formData.get("defaultRate") ?? ""))
  if (defaultRate === null) {
    fieldErrors.defaultRate = rateError
  }

  const newShopRates: Record<string, number> = {}
  for (const vendor of vendorList) {
    const rate = parseRate(String(formData.get(`rate-${vendor.id}`) ?? ""))
    if (rate === null) {
      fieldErrors[`rate-${vendor.id}`] = rateError
    } else {
      newShopRates[vendor.id] = rate
    }
  }

  if (defaultRate === null || Object.keys(fieldErrors).length > 0) {
    return data({ isSaved: false, fieldErrors }, { status: 400 })
  }

  commissionSettings.defaultRate = defaultRate
  for (const vendor of vendorList) {
    vendor.commissionRate = newShopRates[vendor.id]
  }

  const noErrors: FieldErrors = {}
  return { isSaved: true, fieldErrors: noErrors }
}

export function meta() {
  return [{ title: "Commission settings | Iqraa Mart" }]
}

function getCommission(sale: number, rate: number) {
  return Math.round((sale * rate) / 100)
}

function formatChange(amount: number) {
  if (amount > 0) {
    return `+${formatPrice(amount)}`
  }
  if (amount < 0) {
    return `−${formatPrice(Math.abs(amount))}`
  }
  return "No change"
}

type RateFieldProps = {
  id: string
  name: string
  label: string
  description?: string
  value: string
  savedRate: number
  error?: string
  onChange: (value: string) => void
}

function RateField({
  id,
  name,
  label,
  description,
  value,
  savedRate,
  error,
  onChange,
}: RateFieldProps) {
  const errorId = `${id}-error`
  const isChanged = parseRate(value) !== savedRate
  let shownError: string | undefined = undefined
  if (parseRate(value) === null) {
    shownError = error ?? rateError
  }

  return (
    <Field data-invalid={shownError ? true : undefined}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <FieldLabel htmlFor={id} className="text-sm">
            {label}
          </FieldLabel>
          {description && (
            <FieldDescription className="text-sm">
              {description}
            </FieldDescription>
          )}
          {isChanged && !shownError && (
            <p className="text-sm text-muted-foreground">
              Saved rate: {savedRate}%
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Input
            id={id}
            name={name}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={shownError ? true : undefined}
            aria-describedby={shownError ? errorId : undefined}
            className="h-11 w-20 px-3 text-right text-base tabular-nums md:text-sm"
          />
          <span aria-hidden="true" className="text-sm text-muted-foreground">
            %
          </span>
        </div>
      </div>
      <FieldError id={errorId} className="text-sm">
        {shownError}
      </FieldError>
    </Field>
  )
}

type SplitPreviewProps = {
  draftDefaultRate: string
  draftShopRates: Record<string, string>
  shopRates: ShopRate[]
}

function SplitPreview({
  draftDefaultRate,
  draftShopRates,
  shopRates,
}: SplitPreviewProps) {
  const [saleText, setSaleText] = useState("1000")
  const [previewShop, setPreviewShop] = useState(defaultRateKey)

  const shopOptions = [
    { label: "A new shop (default rate)", value: defaultRateKey },
  ]
  for (const shop of shopRates) {
    shopOptions.push({ label: shop.name, value: shop.id })
  }

  let rateText = draftDefaultRate
  if (previewShop !== defaultRateKey) {
    rateText = draftShopRates[previewShop] ?? ""
  }
  const rate = parseRate(rateText)
  const sale = /^\d+$/.test(saleText) ? Number(saleText) : null

  function changePreviewShop(value: string | null) {
    if (value) {
      setPreviewShop(value)
    }
  }

  return (
    <section aria-labelledby="split-heading" className={cardStyle}>
      <h2 id="split-heading" className="text-base font-semibold">
        Example sale
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        See how one sale is split with the rates you're editing.
      </p>

      <div className="mt-4 grid gap-3">
        <Field>
          <FieldLabel htmlFor="preview-shop" className="text-sm">
            Shop
          </FieldLabel>
          <Select
            value={previewShop}
            onValueChange={changePreviewShop}
            items={shopOptions}
          >
            <SelectTrigger
              id="preview-shop"
              className="h-11 w-full text-sm data-[size=default]:h-11"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {shopOptions.map((option) => (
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
        </Field>
        <Field>
          <FieldLabel htmlFor="preview-sale" className="text-sm">
            Sale amount (₹)
          </FieldLabel>
          <Input
            id="preview-sale"
            value={saleText}
            onChange={(event) => setSaleText(event.target.value.trim())}
            inputMode="numeric"
            autoComplete="off"
            className="h-11 px-3 text-base tabular-nums md:text-sm"
          />
        </Field>
      </div>

      {rate === null || sale === null ? (
        <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
          Enter a valid rate and sale amount to see the split.
        </p>
      ) : (
        <SplitResult sale={sale} rate={rate} />
      )}
    </section>
  )
}

function SplitResult({ sale, rate }: { sale: number; rate: number }) {
  const commission = getCommission(sale, rate)
  const shopReceives = sale - commission

  return (
    <div className="mt-5">
      <div
        aria-hidden="true"
        className="flex h-3 gap-0.5 overflow-hidden rounded-sm bg-muted"
      >
        <div className="bg-chart-1" style={{ width: `${100 - rate}%` }} />
        <div className="bg-chart-2" style={{ width: `${rate}%` }} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs bg-chart-1"
            />
            Shop receives
          </dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {formatPrice(shopReceives)}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs bg-chart-2"
            />
            Marketplace keeps ({rate}%)
          </dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {formatPrice(commission)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

type ImpactPreviewProps = {
  draftShopRates: Record<string, string>
  shopRates: ShopRate[]
}

function ImpactPreview({ draftShopRates, shopRates }: ImpactPreviewProps) {
  let savedTotal = 0
  let draftTotal = 0
  let hasInvalidRate = false
  const changedShops: { name: string; change: number }[] = []

  for (const shop of shopRates) {
    const savedCommission = getCommission(shop.totalSales, shop.rate)
    savedTotal += savedCommission
    const draftRate = parseRate(draftShopRates[shop.id] ?? "")
    if (draftRate === null) {
      hasInvalidRate = true
      continue
    }
    const draftCommission = getCommission(shop.totalSales, draftRate)
    draftTotal += draftCommission
    if (draftRate !== shop.rate) {
      changedShops.push({
        name: shop.name,
        change: draftCommission - savedCommission,
      })
    }
  }

  return (
    <section aria-labelledby="impact-heading" className={cardStyle}>
      <h2 id="impact-heading" className="text-base font-semibold">
        Effect on sales so far
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Commission on each shop's all-time sample sales.
      </p>

      {hasInvalidRate ? (
        <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
          Fix the highlighted rates to see the effect.
        </p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-muted-foreground">Saved rates</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {formatPrice(savedTotal)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">
                With your changes
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {formatPrice(draftTotal)}
              </dd>
              <dd className="text-sm text-muted-foreground tabular-nums">
                {formatChange(draftTotal - savedTotal)}
              </dd>
            </div>
          </dl>
          {changedShops.length > 0 && (
            <ul className="mt-4 divide-y border-t text-sm">
              {changedShops.map((shop) => (
                <li
                  key={shop.name}
                  className="flex justify-between gap-4 py-2.5"
                >
                  <span>{shop.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatChange(shop.change)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

function getSavedShopRates(shopRates: ShopRate[]) {
  const rates: Record<string, string> = {}
  for (const shop of shopRates) {
    rates[shop.id] = String(shop.rate)
  }
  return rates
}

export default function AdminCommission({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSaving = navigation.state === "submitting"
  const [draftDefaultRate, setDraftDefaultRate] = useState(
    String(loaderData.defaultRate)
  )
  const [draftShopRates, setDraftShopRates] = useState(
    getSavedShopRates(loaderData.shopRates)
  )

  const fieldErrors = actionData ? actionData.fieldErrors : {}
  const hasErrors = Object.keys(fieldErrors).length > 0

  let changeCount = 0
  if (parseRate(draftDefaultRate) !== loaderData.defaultRate) {
    changeCount += 1
  }
  for (const shop of loaderData.shopRates) {
    if (parseRate(draftShopRates[shop.id] ?? "") !== shop.rate) {
      changeCount += 1
    }
  }
  const hasChanges = changeCount > 0
  const showSavedMessage = actionData && actionData.isSaved && !hasChanges

  function changeShopRate(shopId: string, value: string) {
    setDraftShopRates({ ...draftShopRates, [shopId]: value })
  }

  function resetChanges() {
    setDraftDefaultRate(String(loaderData.defaultRate))
    setDraftShopRates(getSavedShopRates(loaderData.shopRates))
  }

  let changeText = "No unsaved changes"
  if (hasChanges) {
    changeText = `${changeCount} unsaved ${changeCount === 1 ? "change" : "changes"}`
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
        Commission settings
      </h1>
      <p className="mt-1 text-muted-foreground">
        Set the share of each sale the marketplace keeps. Demo values only.
      </p>

      {showSavedMessage && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Commission rates saved. Shops see their new rate on their Commission
          page.
        </p>
      )}
      {hasErrors && (
        <p
          role="alert"
          className="mt-6 flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          Please fix the highlighted rates and save again.
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-5 lg:items-start">
        <Form
          method="post"
          noValidate
          className="flex flex-col gap-4 lg:col-span-3"
        >
          <section aria-labelledby="default-heading" className={cardStyle}>
            <h2 id="default-heading" className="text-base font-semibold">
              Default rate
            </h2>
            <div className="mt-4">
              <RateField
                id="default-rate"
                name="defaultRate"
                label="Rate for new shops"
                description="Shops start on this rate when they're approved."
                value={draftDefaultRate}
                savedRate={loaderData.defaultRate}
                error={fieldErrors.defaultRate}
                onChange={setDraftDefaultRate}
              />
            </div>
          </section>

          <section aria-labelledby="shops-heading" className={cardStyle}>
            <h2 id="shops-heading" className="text-base font-semibold">
              Shop rates
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Give a shop its own rate, for example during a launch offer.
            </p>
            {loaderData.shopRates.length === 0 ? (
              <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
                No shops yet. Their rates will show up here.
              </p>
            ) : (
              <ul className="mt-2 divide-y">
                {loaderData.shopRates.map((shop) => (
                  <li key={shop.id} className="py-3">
                    <RateField
                      id={`rate-${shop.id}`}
                      name={`rate-${shop.id}`}
                      label={shop.name}
                      value={draftShopRates[shop.id] ?? ""}
                      savedRate={shop.rate}
                      error={fieldErrors[`rate-${shop.id}`]}
                      onChange={(value) => changeShopRate(shop.id, value)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground sm:flex-row sm:items-center">
            <p
              aria-live="polite"
              className="flex-1 text-sm text-muted-foreground"
            >
              {changeText}
            </p>
            <Button
              type="button"
              variant="ghost"
              disabled={!hasChanges || isSaving}
              onClick={resetChanges}
              className={buttonSizeStyle}
            >
              Undo changes
            </Button>
            <Button
              type="submit"
              disabled={!hasChanges || isSaving}
              className={buttonSizeStyle}
            >
              {isSaving ? "Saving..." : "Save rates"}
            </Button>
          </div>
        </Form>

        <aside
          aria-label="Preview"
          className="flex flex-col gap-4 lg:sticky lg:top-6 lg:col-span-2"
        >
          <SplitPreview
            draftDefaultRate={draftDefaultRate}
            draftShopRates={draftShopRates}
            shopRates={loaderData.shopRates}
          />
          <ImpactPreview
            draftShopRates={draftShopRates}
            shopRates={loaderData.shopRates}
          />
        </aside>
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load commission settings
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
