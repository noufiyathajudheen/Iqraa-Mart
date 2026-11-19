import { ArrowRightIcon, CircleCheckIcon, ShoppingBagIcon } from "lucide-react"
import { data, Link, redirect, useFetcher } from "react-router"

import { ShoppingCartOne } from "~/components/commercn/carts/cart-01"
import { Price } from "~/components/shared/price"
import { buttonVariants } from "~/components/ui/button"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  findCoupon,
  freeShippingMinimum,
  getCartSubtotal,
  getCouponDiscount,
  getCouponError,
  getShippingFee,
  readVariant,
} from "~/lib/cart"
import { findProductById } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import {
  commitShopperSession,
  getCartItems,
  getShopperSession,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { CartItem, Product } from "~/lib/types"
import { cn, formatPrice } from "~/lib/utils"
import type { Route } from "./+types/cart"

type CartLine = {
  key: string
  productId: string
  slug: string
  name: string
  imageUrl: string
  variant: string
  variantLabel: string
  price: number
  oldPrice: number | null
  quantity: number
  stock: number
  lineTotal: number
}

type ShopGroup = {
  vendorId: string
  vendorName: string
  vendorSlug: string
  lines: CartLine[]
}

type AppliedCoupon = {
  code: string
  description: string
  discount: number
}

function describeVariant(product: Product, variant: string) {
  if (variant === "") {
    return ""
  }
  const chosenValues = variant.split(" / ")
  if (chosenValues.length !== product.options.length) {
    return variant
  }
  const labelList = product.options.map(
    (option, index) => `${option.name}: ${chosenValues[index]}`
  )
  return labelList.join(" · ")
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const cartItems = getCartItems(session)

  const shopGroups: ShopGroup[] = []
  let subtotal = 0
  let itemCount = 0
  let hasStockProblem = false

  for (const item of cartItems) {
    const product = findProductById(item.productId)
    if (!product) {
      continue
    }

    const variant = item.variant ?? ""
    const line: CartLine = {
      key: `${product.id}-${variant}`,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      variant,
      variantLabel: describeVariant(product, variant),
      price: product.price,
      oldPrice: product.oldPrice,
      quantity: item.quantity,
      stock: product.stock,
      lineTotal: product.price * item.quantity,
    }

    subtotal += line.lineTotal
    itemCount += line.quantity
    if (line.quantity > line.stock) {
      hasStockProblem = true
    }

    let group = shopGroups.find((item) => item.vendorId === product.vendorId)
    if (!group) {
      const vendor = vendorList.find((item) => item.id === product.vendorId)
      group = {
        vendorId: product.vendorId,
        vendorName: vendor ? vendor.name : "",
        vendorSlug: vendor ? vendor.slug : "",
        lines: [],
      }
      shopGroups.push(group)
    }
    group.lines.push(line)
  }

  const shippingFee = getShippingFee(subtotal)

  let appliedCoupon: AppliedCoupon | null = null
  let couponWarning: string | null = null
  const couponCode = session.get("couponCode")
  if (couponCode) {
    const coupon = findCoupon(couponCode)
    const couponError = getCouponError(coupon, subtotal)
    if (coupon && !couponError) {
      appliedCoupon = {
        code: coupon.code,
        description: coupon.description,
        discount: getCouponDiscount(coupon, subtotal),
      }
    } else {
      couponWarning = couponError
    }
  }

  let discount = 0
  if (appliedCoupon) {
    discount = appliedCoupon.discount
  }

  return {
    shopGroups,
    itemCount,
    subtotal,
    shippingFee,
    appliedCoupon,
    couponWarning,
    total: subtotal - discount + shippingFee,
    hasStockProblem,
  }
}

export function meta() {
  return [{ title: "Your cart | Iqraa Mart" }]
}

function isSameItem(item: CartItem, productId: string, variant: string) {
  const itemVariant = item.variant ?? ""
  return item.productId === productId && itemVariant === variant
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getShopperSession(request)
  const formData = await request.formData()
  const intent = String(formData.get("intent"))

  if (intent === "apply-coupon") {
    const code = String(formData.get("couponCode") ?? "")
    if (code.trim() === "") {
      return data({ error: "Enter a coupon code." }, { status: 400 })
    }

    const coupon = findCoupon(code)
    const subtotal = getCartSubtotal(getCartItems(session))
    const couponError = getCouponError(coupon, subtotal)
    if (!coupon || couponError) {
      return data({ error: couponError }, { status: 400 })
    }

    session.set("couponCode", coupon.code)
    return data(
      { error: null },
      { headers: { "Set-Cookie": await commitShopperSession(session) } }
    )
  }

  if (intent === "remove-coupon") {
    session.unset("couponCode")
    return data(
      { error: null },
      { headers: { "Set-Cookie": await commitShopperSession(session) } }
    )
  }

  const productId = String(formData.get("productId"))
  const quantity = Number(formData.get("quantity") ?? 1)

  const product = findProductById(productId)
  if (!product) {
    return data({ error: "This product does not exist." }, { status: 404 })
  }

  let variant = String(formData.get("variant") ?? "")
  if (intent === "add" || intent === "buy-now") {
    const chosenVariant = readVariant(product, formData)
    if (chosenVariant.error) {
      return data({ error: chosenVariant.error }, { status: 400 })
    }
    variant = chosenVariant.variant
  }

  const cartItems = getCartItems(session)
  const existingItem = cartItems.find((item) =>
    isSameItem(item, productId, variant)
  )
  const otherItems = cartItems.filter(
    (item) => !isSameItem(item, productId, variant)
  )

  if (intent === "remove") {
    session.set("cartItems", otherItems)
    return data(
      { error: null },
      { headers: { "Set-Cookie": await commitShopperSession(session) } }
    )
  }

  if (intent !== "add" && intent !== "update" && intent !== "buy-now") {
    return data({ error: "Unknown cart action." }, { status: 400 })
  }

  if (intent === "update" && !existingItem) {
    return data(
      { error: "This item is no longer in your cart." },
      { status: 400 }
    )
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    return data({ error: "Quantity must be at least 1." }, { status: 400 })
  }

  let newQuantity = quantity
  if (intent !== "update" && existingItem) {
    newQuantity = existingItem.quantity + quantity
  }

  if (product.stock === 0) {
    return data({ error: "This product is out of stock." }, { status: 400 })
  }

  let otherVariantsQuantity = 0
  for (const item of otherItems) {
    if (item.productId === productId) {
      otherVariantsQuantity += item.quantity
    }
  }

  if (newQuantity + otherVariantsQuantity > product.stock) {
    return data(
      { error: `Only ${product.stock} left in stock.` },
      { status: 400 }
    )
  }

  const updatedItem = { productId, variant, quantity: newQuantity }
  if (existingItem) {
    const updatedItems = cartItems.map((item) =>
      isSameItem(item, productId, variant) ? updatedItem : item
    )
    session.set("cartItems", updatedItems)
  } else {
    session.set("cartItems", [...cartItems, updatedItem])
  }

  const headers = { "Set-Cookie": await commitShopperSession(session) }

  if (intent === "buy-now") {
    return redirect("/checkout", { headers })
  }

  return data({ error: null }, { headers })
}

function StockMessage({ line }: { line: CartLine }) {
  if (line.stock === 0) {
    return (
      <p className="text-sm text-destructive">
        Out of stock. Remove it to check out.
      </p>
    )
  }
  if (line.quantity > line.stock) {
    return (
      <p className="text-sm text-destructive">
        Only {line.stock} left. Lower the quantity to check out.
      </p>
    )
  }
  return null
}

function CartLineItem({ line }: { line: CartLine }) {
  const fetcher = useFetcher<typeof action>()
  const pendingIntent = fetcher.formData?.get("intent")
  const isBusy = fetcher.state !== "idle"

  let quantity = line.quantity
  const pendingQuantity = fetcher.formData?.get("quantity")
  if (pendingIntent === "update" && pendingQuantity) {
    quantity = Number(pendingQuantity)
  }

  if (pendingIntent === "remove") {
    return null
  }

  function submit(intent: "update" | "remove", newQuantity?: number) {
    const formData: Record<string, string> = {
      intent,
      productId: line.productId,
      variant: line.variant,
    }
    if (newQuantity !== undefined) {
      formData.quantity = String(newQuantity)
    }
    fetcher.submit(formData, { method: "post" })
  }

  return (
    <li className="py-4">
      <ShoppingCartOne
        item={{
          name: line.name,
          image: line.imageUrl,
          price: line.price,
          quantity,
          category: line.variantLabel || undefined,
          href: `/product/${line.slug}`,
          maxQuantity: line.stock,
        }}
        className="bg-transparent p-0 ring-0"
        disabled={isBusy}
        onQuantityChange={(newQuantity) => submit("update", newQuantity)}
        onRemove={() => submit("remove")}
      >
        <div className="-mt-2 text-sm">
          <Price price={line.price} oldPrice={line.oldPrice} size="small" />
        </div>
        <StockMessage line={line} />
        <p role="status" className="text-sm text-destructive empty:hidden">
          {fetcher.data?.error}
        </p>
      </ShoppingCartOne>
    </li>
  )
}

function ShopGroupCard({ group }: { group: ShopGroup }) {
  return (
    <section
      aria-labelledby={`shop-${group.vendorId}`}
      className="rounded-xl border bg-card px-4 text-card-foreground sm:px-5"
    >
      <h2
        id={`shop-${group.vendorId}`}
        className="flex items-center justify-between gap-3 border-b py-3 text-sm"
      >
        <span>
          <span className="text-muted-foreground">Sold by </span>
          <span className="font-medium">{group.vendorName}</span>
        </span>
        <Link
          to={`/store/${group.vendorSlug}`}
          className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
        >
          Visit shop
        </Link>
      </h2>
      <ul className="divide-y">
        {group.lines.map((line) => (
          <CartLineItem key={line.key} line={line} />
        ))}
      </ul>
    </section>
  )
}

type CouponFormProps = {
  appliedCoupon: AppliedCoupon | null
  couponWarning: string | null
}

function CouponForm({ appliedCoupon, couponWarning }: CouponFormProps) {
  const fetcher = useFetcher<typeof action>()
  const isBusy = fetcher.state !== "idle"

  let errorMessage = couponWarning
  if (fetcher.data?.error) {
    errorMessage = fetcher.data.error
  }

  if (appliedCoupon) {
    return (
      <div
        role="status"
        className="mt-4 flex items-start gap-3 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground"
      >
        <CircleCheckIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-primary"
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium">
            {appliedCoupon.code} applied. You save{" "}
            {formatPrice(appliedCoupon.discount)}.
          </p>
          <p className="text-muted-foreground">{appliedCoupon.description}</p>
        </div>
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="remove-coupon" />
          <button
            type="submit"
            disabled={isBusy}
            className="-my-2 inline-flex min-h-11 cursor-pointer items-center rounded-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 pointer-fine:hover:underline"
          >
            Remove
          </button>
        </fetcher.Form>
      </div>
    )
  }

  return (
    <fetcher.Form method="post" className="mt-4">
      <input type="hidden" name="intent" value="apply-coupon" />
      <label htmlFor="coupon-code" className="text-sm font-medium">
        Coupon code
      </label>
      <div className="mt-1.5 flex gap-2">
        <Input
          id="coupon-code"
          name="couponCode"
          placeholder="WELCOME10"
          autoComplete="off"
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby="coupon-message"
          className="h-11 flex-1 px-3 text-base uppercase placeholder:normal-case md:text-sm"
        />
        <Button
          type="submit"
          variant="outline"
          disabled={isBusy}
          className={buttonSizeStyle}
        >
          {isBusy ? "Applying..." : "Apply"}
        </Button>
      </div>
      <p
        id="coupon-message"
        role="status"
        className="mt-1.5 text-sm text-destructive empty:hidden"
      >
        {errorMessage}
      </p>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Demo codes: WELCOME10, SAVE200
      </p>
    </fetcher.Form>
  )
}

type OrderSummaryProps = {
  itemCount: number
  subtotal: number
  shippingFee: number
  appliedCoupon: AppliedCoupon | null
  couponWarning: string | null
  total: number
  hasStockProblem: boolean
}

function OrderSummary({
  itemCount,
  subtotal,
  shippingFee,
  appliedCoupon,
  couponWarning,
  total,
  hasStockProblem,
}: OrderSummaryProps) {
  const amountToFreeShipping = freeShippingMinimum - subtotal
  const itemWord = itemCount === 1 ? "item" : "items"

  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-xl border bg-card p-5 text-card-foreground lg:sticky lg:top-32"
    >
      <h2 id="summary-heading" className="text-lg font-semibold">
        Order summary
      </h2>
      <dl className="mt-4 flex flex-col gap-3 text-sm tabular-nums">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">
            Subtotal ({itemCount} {itemWord})
          </dt>
          <dd className="font-medium">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd className="font-medium">
            {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
          </dd>
        </div>
        {appliedCoupon && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">
              Discount ({appliedCoupon.code})
            </dt>
            <dd className="font-medium text-primary">
              -{formatPrice(appliedCoupon.discount)}
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t pt-3 text-base">
          <dt className="font-semibold">Total</dt>
          <dd className="font-semibold">{formatPrice(total)}</dd>
        </div>
      </dl>

      <CouponForm appliedCoupon={appliedCoupon} couponWarning={couponWarning} />

      {amountToFreeShipping > 0 && (
        <p className="mt-4 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
          Add {formatPrice(amountToFreeShipping)} more to get free shipping.
        </p>
      )}

      {hasStockProblem ? (
        <p className="mt-4 text-sm text-destructive">
          Fix the items marked above to check out.
        </p>
      ) : (
        <Link
          to="/checkout"
          className={cn(
            buttonVariants(),
            buttonSizeStyle,
            "mt-5 h-12 w-full text-base"
          )}
        >
          Go to checkout
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      )}
    </section>
  )
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
      <ShoppingBagIcon
        aria-hidden="true"
        className="size-10 text-muted-foreground"
      />
      <h2 className="mt-4 text-xl font-semibold">Your cart is empty</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Find something you like from one of our shops and it will show up here.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/shop" className={cn(buttonVariants(), buttonSizeStyle)}>
          Browse products
        </Link>
        <Link
          to="/deals"
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle
          )}
        >
          See this week's deals
        </Link>
      </div>
    </div>
  )
}

export default function Cart({ loaderData }: Route.ComponentProps) {
  const { shopGroups, itemCount, subtotal, shippingFee, total } = loaderData
  const itemWord = itemCount === 1 ? "item" : "items"

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>
      {itemCount > 0 && (
        <p className="mt-1 text-muted-foreground tabular-nums">
          {itemCount} {itemWord} from {shopGroups.length}{" "}
          {shopGroups.length === 1 ? "shop" : "shops"}
        </p>
      )}

      <div className="mt-6 md:mt-8">
        {shopGroups.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-3 lg:gap-8">
            <div className="flex flex-col gap-4 lg:col-span-2">
              {shopGroups.map((group) => (
                <ShopGroupCard key={group.vendorId} group={group} />
              ))}
              <Link
                to="/shop"
                className="inline-flex min-h-11 items-center self-start rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
              >
                Continue shopping
              </Link>
            </div>
            <OrderSummary
              itemCount={itemCount}
              subtotal={subtotal}
              shippingFee={shippingFee}
              appliedCoupon={loaderData.appliedCoupon}
              couponWarning={loaderData.couponWarning}
              total={total}
              hasStockProblem={loaderData.hasStockProblem}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your cart
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page. Your items are still saved.
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Browse products
      </Link>
    </div>
  )
}
