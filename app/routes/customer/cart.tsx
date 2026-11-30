import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowRightIcon, ShoppingBagIcon } from "lucide-react"
import { Link } from "react-router"

import { ShoppingCartOne } from "~/components/commercn/carts/cart-01"
import { CouponForm } from "~/components/shared/coupon-form"
import { PageHeader } from "~/components/shared/page-header"
import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import { Summary, SummaryRow, SummaryTotal } from "~/components/shared/summary"
import { buttonVariants } from "~/components/ui/button"
import { toast } from "~/components/ui/toast"
import { cartQuery, removeCartItem, updateCartItem } from "~/lib/api/cart"
import { getErrorMessage, toNumber } from "~/lib/api/client"
import type { ApiCart, ApiCartItem } from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice, toDisplayName } from "~/lib/utils"
import { useAppSelector } from "~/store/store"

type ShopGroup = {
  sellerName: string
  itemList: ApiCartItem[]
}

export function meta() {
  return [{ title: "Your cart | Iqraa Mart" }]
}

function groupBySeller(itemList: ApiCartItem[]) {
  const groupList: ShopGroup[] = []
  for (const item of itemList) {
    let group = groupList.find((entry) => entry.sellerName === item.seller_name)
    if (!group) {
      group = { sellerName: item.seller_name, itemList: [] }
      groupList.push(group)
    }
    group.itemList.push(item)
  }
  return groupList
}

function hasStockProblem(item: ApiCartItem) {
  return item.stock_quantity === 0 || item.quantity > item.stock_quantity
}

function StockMessage({ item }: { item: ApiCartItem }) {
  if (item.stock_quantity === 0) {
    return (
      <p className="text-sm text-destructive">
        Out of stock. Remove it to check out.
      </p>
    )
  }
  if (item.quantity > item.stock_quantity) {
    return (
      <p className="text-sm text-destructive">
        Only {item.stock_quantity} left. Lower the quantity to check out.
      </p>
    )
  }
  return null
}

function CartLineItem({ item }: { item: ApiCartItem }) {
  const queryClient = useQueryClient()

  function refreshCart() {
    queryClient.invalidateQueries({ queryKey: ["cart"] })
  }

  function showError(error: Error) {
    toast.add({ title: getErrorMessage(error), type: "error" })
  }

  const updateMutation = useMutation({
    mutationFn: (quantity: number) => updateCartItem(item.variant_id, quantity),
    onSuccess: refreshCart,
    onError: showError,
  })

  const removeMutation = useMutation({
    mutationFn: () => removeCartItem(item.variant_id),
    onSuccess() {
      refreshCart()
      toast.add({
        title: "Removed from cart",
        description: toDisplayName(item.product_name),
        type: "success",
      })
    },
    onError: showError,
  })

  let quantity = item.quantity
  if (updateMutation.isPending && updateMutation.variables) {
    quantity = updateMutation.variables
  }

  if (removeMutation.isPending || removeMutation.isSuccess) {
    return null
  }

  return (
    <li className="py-6">
      <ShoppingCartOne
        item={{
          name: toDisplayName(item.product_name),
          image: item.image ?? "",
          price: toNumber(item.unit_price),
          quantity,
          category: item.variant_label || undefined,
          href: `/product/${item.product_slug}`,
          maxQuantity: item.stock_quantity,
        }}
        className="bg-transparent p-0 ring-0"
        disabled={updateMutation.isPending}
        onQuantityChange={(newQuantity) => updateMutation.mutate(newQuantity)}
        onRemove={() => removeMutation.mutate()}
      >
        <p className="-mt-2 text-sm text-muted-foreground tabular-nums">
          {formatPrice(toNumber(item.unit_price))} each
          {toNumber(item.compare_at_price) > toNumber(item.unit_price) && (
            <span className="ml-2 line-through">
              {formatPrice(toNumber(item.compare_at_price))}
            </span>
          )}
        </p>
        <StockMessage item={item} />
      </ShoppingCartOne>
    </li>
  )
}

function ShopGroupCard({ group }: { group: ShopGroup }) {
  const sellerSlug = group.itemList[0].seller_slug

  return (
    <section
      aria-label={`Sold by ${group.sellerName}`}
      className="border-t pt-6"
    >
      <h2 className="text-sm">
        <span className="text-muted-foreground">Sold by </span>
        {sellerSlug ? (
          <Link
            to={`/shops/${sellerSlug}`}
            className="font-medium underline-offset-4 pointer-fine:hover:underline"
          >
            {group.sellerName}
          </Link>
        ) : (
          <span className="font-medium">{group.sellerName}</span>
        )}
      </h2>
      <ul className="divide-y">
        {group.itemList.map((item) => (
          <CartLineItem key={item.variant_id} item={item} />
        ))}
      </ul>
    </section>
  )
}

function OrderSummary({ cart }: { cart: ApiCart }) {
  const itemWord = cart.total_items === 1 ? "item" : "items"
  const hasProblem = cart.has_stock_problem || cart.items.some(hasStockProblem)
  const discount = toNumber(cart.coupon?.discount)
  const deliveryFee = toNumber(cart.delivery_fee)

  return (
    <section aria-labelledby="summary-heading" className="lg:sticky lg:top-24">
      <Summary>
        <h2
          id="summary-heading"
          className="mb-5 text-xl font-semibold tracking-tight"
        >
          Order summary
        </h2>
        <CouponForm coupon={cart.coupon} />
        <dl>
          <SummaryRow
            label={`Subtotal (${cart.total_items} ${itemWord})`}
            value={formatPrice(toNumber(cart.subtotal))}
          />
          {discount > 0 && cart.coupon && (
            <SummaryRow
              label={`Discount (${cart.coupon.code})`}
              value={`−${formatPrice(discount)}`}
            />
          )}
          <SummaryRow
            label="Standard delivery"
            value={deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}
          />
          <SummaryTotal
            label="Total"
            value={formatPrice(toNumber(cart.grand_total))}
          />
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          You can choose express delivery at checkout.
        </p>

        {hasProblem ? (
          <p className="mt-4 text-sm text-destructive">
            Fix the items marked above to check out.
          </p>
        ) : (
          <Link
            to="/checkout"
            className={cn(
              buttonVariants(),
              buttonSizeStyle,
              "mt-6 h-14 w-full text-base"
            )}
          >
            Go to checkout
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        )}
      </Summary>
    </section>
  )
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center">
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
          to="/new-arrivals"
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle
          )}
        >
          See new arrivals
        </Link>
      </div>
    </div>
  )
}

function CartContent() {
  const cartResult = useQuery(cartQuery)

  if (cartResult.isPending) {
    return <LoadingState label="Loading your cart" />
  }

  if (cartResult.isError) {
    return (
      <ErrorState
        title="We couldn't load your cart"
        error={cartResult.error}
        onRetry={() => cartResult.refetch()}
      />
    )
  }

  const cart = cartResult.data
  if (cart.items.length === 0) {
    return <EmptyCart />
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div className="flex flex-col gap-4">
        {groupBySeller(cart.items).map((group) => (
          <ShopGroupCard key={group.sellerName} group={group} />
        ))}
        <Link
          to="/shop"
          className="inline-flex min-h-11 items-center self-start rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
        >
          Continue shopping
        </Link>
      </div>
      <OrderSummary cart={cart} />
    </div>
  )
}

export default function Cart() {
  const user = useAppSelector((state) => state.auth.user)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader isLarge title="Your cart" />
      <div className="mt-8 md:mt-12">
        {user ? (
          <CartContent />
        ) : (
          <SignInPrompt
            title="Sign in to see your cart"
            description="Your cart is saved to your account, so it follows you on every device."
          />
        )}
      </div>
    </div>
  )
}
