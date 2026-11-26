import {
  CircleCheckIcon,
  HeartIcon,
  ShoppingBagIcon,
  Trash2Icon,
} from "lucide-react"
import { data, Form, Link, useNavigation } from "react-router"

import { Price } from "~/components/shared/price"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { readVariant } from "~/lib/cart"
import { findProductById } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import {
  commitShopperSession,
  getCartItems,
  getShopperSession,
  getWishlistIds,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { ProductOption } from "~/lib/types"
import { cn } from "~/lib/utils"
import { getVariantStock } from "~/lib/variants"
import type { Route } from "./+types/wishlist"
import { PageHeader } from "~/components/shared/page-header"

type WishlistItem = {
  id: string
  slug: string
  name: string
  imageUrl: string
  price: number
  oldPrice: number | null
  vendorName: string
  stock: number
  options: ProductOption[]
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const wishlistIds = getWishlistIds(session)

  const itemList: WishlistItem[] = []
  for (const productId of wishlistIds) {
    const product = findProductById(productId)
    if (!product) {
      continue
    }
    const vendor = vendorList.find((vendor) => vendor.id === product.vendorId)
    itemList.push({
      id: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      price: product.price,
      oldPrice: product.oldPrice,
      vendorName: vendor ? vendor.name : "",
      stock: product.stock,
      options: product.options,
    })
  }

  return { itemList }
}

export function meta() {
  return [{ title: "Wishlist | Iqraa Mart" }]
}

function actionError(productId: string, error: string) {
  return data(
    { productId, error, message: null, isMovedToCart: false },
    { status: 400 }
  )
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getShopperSession(request)
  const formData = await request.formData()
  const intent = String(formData.get("intent") ?? "")
  const productId = String(formData.get("productId") ?? "")

  const product = findProductById(productId)
  if (!product) {
    return data(
      {
        productId,
        error: "This product does not exist.",
        message: null,
        isMovedToCart: false,
      },
      { status: 404 }
    )
  }

  const wishlistIds = getWishlistIds(session)
  const otherWishlistIds = wishlistIds.filter((id) => id !== productId)
  let message: string | null = null
  let isMovedToCart = false

  if (intent === "remove") {
    session.set("wishlistIds", otherWishlistIds)
    message = `${product.name} was removed from your wishlist.`
  } else if (intent === "move-to-cart") {
    const chosenVariant = readVariant(product, formData)
    if (chosenVariant.error) {
      return actionError(productId, chosenVariant.error)
    }
    const variant = chosenVariant.variant
    const stock = getVariantStock(product, variant)
    if (stock === 0) {
      return actionError(productId, "This item is out of stock.")
    }

    const cartItems = getCartItems(session)
    let quantityInCart = 0
    for (const item of cartItems) {
      const isSameVariant = (item.variant ?? "") === variant
      const isCounted = product.variants.length === 0 || isSameVariant
      if (item.productId === productId && isCounted) {
        quantityInCart += item.quantity
      }
    }
    if (quantityInCart + 1 > stock) {
      return actionError(
        productId,
        `You already have all ${stock} in stock in your cart.`
      )
    }

    const existingItem = cartItems.find(
      (item) => item.productId === productId && (item.variant ?? "") === variant
    )
    if (existingItem) {
      const updatedItems = cartItems.map((item) => {
        if (item === existingItem) {
          return { ...item, quantity: item.quantity + 1 }
        }
        return item
      })
      session.set("cartItems", updatedItems)
    } else {
      session.set("cartItems", [
        ...cartItems,
        { productId, variant, quantity: 1 },
      ])
    }
    session.set("wishlistIds", otherWishlistIds)
    message = `${product.name} was moved to your cart.`
    isMovedToCart = true
  } else if (wishlistIds.includes(productId)) {
    session.set("wishlistIds", otherWishlistIds)
  } else {
    session.set("wishlistIds", [...wishlistIds, productId])
  }

  return data(
    { productId, error: null, message, isMovedToCart },
    { headers: { "Set-Cookie": await commitShopperSession(session) } }
  )
}

function getStockNote(stock: number) {
  if (stock === 0) {
    return "Out of stock"
  }
  if (stock <= 5) {
    return `Only ${stock} left`
  }
  return "In stock"
}

type OptionSelectProps = {
  productId: string
  option: ProductOption
  index: number
  errorId: string
  hasError: boolean
}

function OptionSelect({
  productId,
  option,
  index,
  errorId,
  hasError,
}: OptionSelectProps) {
  const selectId = `option-${productId}-${index}`
  const placeholder = `Choose ${option.name.toLowerCase()}`
  const optionItems = [
    { label: placeholder, value: null },
    ...option.values.map((value) => ({ label: value, value })),
  ]

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium">
        {option.name}
      </label>
      <Select name={option.name} items={optionItems}>
        <SelectTrigger
          id={selectId}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={hasError ? errorId : undefined}
          className="h-11 w-full text-sm data-[size=default]:h-11"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="start">
          {option.values.map((value) => (
            <SelectItem
              key={value}
              value={value}
              className="min-h-11 text-sm md:min-h-9"
            >
              {value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

type WishlistCardProps = {
  item: WishlistItem
  error: string | null
}

function WishlistCard({ item, error }: WishlistCardProps) {
  const navigation = useNavigation()
  const productUrl = `/product/${item.slug}`
  const errorId = `wishlist-error-${item.id}`
  const isInStock = item.stock > 0

  let pendingIntent = ""
  if (navigation.formData && navigation.formData.get("productId") === item.id) {
    pendingIntent = String(navigation.formData.get("intent"))
  }
  const isMoving = pendingIntent === "move-to-cart"
  const isRemoving = pendingIntent === "remove"

  let moveLabel = "Move to cart"
  if (!isInStock) {
    moveLabel = "Out of stock"
  } else if (isMoving) {
    moveLabel = "Moving..."
  }

  return (
    <article className="flex h-full gap-4 bg-card p-3 text-card-foreground sm:flex-col sm:p-4">
      <Link
        to={productUrl}
        tabIndex={-1}
        aria-hidden="true"
        className="size-24 shrink-0 overflow-hidden rounded-sm bg-muted sm:aspect-square sm:size-auto"
      >
        <img
          src={item.imageUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-sm font-medium sm:text-base">
          <Link
            to={productUrl}
            className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:text-primary"
          >
            {item.name}
          </Link>
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <span className="sr-only">Sold by </span>
          {item.vendorName}
        </p>
        <div className="mt-1">
          <Price price={item.price} oldPrice={item.oldPrice} size="medium" />
        </div>
        <p
          className={cn(
            "mt-1 text-sm",
            isInStock ? "text-muted-foreground" : "text-destructive"
          )}
        >
          {getStockNote(item.stock)}
        </p>

        <Form
          method="post"
          preventScrollReset
          className="mt-4 flex flex-1 flex-col gap-3"
        >
          <input type="hidden" name="productId" value={item.id} />
          {isInStock &&
            item.options.map((option, index) => (
              <OptionSelect
                key={option.name}
                productId={item.id}
                option={option}
                index={index}
                errorId={errorId}
                hasError={error !== null}
              />
            ))}
          <div className="mt-auto flex flex-col gap-2">
            <Button
              type="submit"
              name="intent"
              value="move-to-cart"
              disabled={!isInStock || isMoving || isRemoving}
              className={cn(buttonSizeStyle, "w-full")}
            >
              <ShoppingBagIcon aria-hidden="true" />
              {moveLabel}
            </Button>
            <Button
              type="submit"
              name="intent"
              value="remove"
              variant="ghost"
              disabled={isMoving || isRemoving}
              aria-label={`Remove ${item.name} from wishlist`}
              className={cn(buttonSizeStyle, "w-full")}
            >
              <Trash2Icon aria-hidden="true" />
              {isRemoving ? "Removing..." : "Remove"}
            </Button>
          </div>
          {error && (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </Form>
      </div>
    </article>
  )
}

function EmptyWishlist() {
  return (
    <div className="flex flex-col items-center border border-dashed px-6 py-16 text-center">
      <HeartIcon aria-hidden="true" className="size-10 text-muted-foreground" />
      <h2 className="mt-4 text-xl font-semibold">Your wishlist is empty</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Tap the heart on any product to save it here for later.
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

export default function Wishlist({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { itemList } = loaderData

  let successMessage: string | null = null
  let wasMovedToCart = false
  let errorProductId = ""
  let errorMessage: string | null = null
  if (actionData) {
    successMessage = actionData.message
    wasMovedToCart = actionData.isMovedToCart
    if (actionData.error) {
      errorProductId = actionData.productId
      errorMessage = actionData.error
    }
  }

  let countText = `${itemList.length} saved items`
  if (itemList.length === 1) {
    countText = "1 saved item"
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <PageHeader
        title="Wishlist"
        description={itemList.length > 0 ? countText : undefined}
      />

      {successMessage && (
        <p
          role="status"
          className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {successMessage}
          {wasMovedToCart && (
            <Link
              to="/cart"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              View cart
            </Link>
          )}
        </p>
      )}

      <div className="mt-6">
        {itemList.length === 0 ? (
          <EmptyWishlist />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {itemList.map((item) => (
              <li key={item.id} className="overflow-hidden rounded-lg border">
                <WishlistCard
                  item={item}
                  error={item.id === errorProductId ? errorMessage : null}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your wishlist
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page. Your saved items are still there.
      </p>
      <Link to="/" className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}>
        Back to home
      </Link>
    </div>
  )
}
