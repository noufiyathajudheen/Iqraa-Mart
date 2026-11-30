import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  BanknoteIcon,
  CircleAlertIcon,
  CreditCardIcon,
  LockIcon,
  PlusIcon,
  ShoppingBagIcon,
  TruckIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router"

import { AddressDetails, AddressForm } from "~/components/shared/address-form"
import { CouponForm } from "~/components/shared/coupon-form"
import { PageHeader } from "~/components/shared/page-header"
import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import { Summary, SummaryRow, SummaryTotal } from "~/components/shared/summary"
import { Badge } from "~/components/ui/badge"
import { Button, buttonVariants } from "~/components/ui/button"
import { Skeleton } from "~/components/ui/skeleton"
import { Textarea } from "~/components/ui/textarea"
import { cartQuery } from "~/lib/api/cart"
import {
  checkoutSummaryQuery,
  deliveryOptionListQuery,
} from "~/lib/api/checkout"
import { getErrorMessage, toNumber } from "~/lib/api/client"
import { addressListQuery } from "~/lib/api/customer"
import { createOrder, type CreateOrderInput } from "~/lib/api/orders"
import type {
  ApiAddress,
  ApiCart,
  DeliveryMethod,
  PaymentMethod,
} from "~/lib/api/types"
import { buttonSizeStyle, productPhotoStyle } from "~/lib/styles"
import { cn, formatPrice, toDisplayName } from "~/lib/utils"
import {
  addressChosen,
  checkoutReset,
  deliveryChosen,
  notesChanged,
  paymentChosen,
} from "~/store/checkout-slice"
import { useAppDispatch, useAppSelector } from "~/store/store"

type PaymentOption = {
  value: PaymentMethod
  title: string
  description: string
  icon: typeof CreditCardIcon
}

const paymentOptionList: PaymentOption[] = [
  {
    value: "ONLINE_RAZORPAY",
    title: "Card or UPI",
    description: "Pay online with Razorpay on the next page.",
    icon: CreditCardIcon,
  },
  {
    value: "COD",
    title: "Cash on delivery",
    description: "Pay when your order arrives.",
    icon: BanknoteIcon,
  },
]

const optionStyle =
  "flex cursor-pointer gap-3 rounded-xl border border-input p-5 transition-colors has-checked:border-primary has-checked:bg-secondary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"

export function meta() {
  return [{ title: "Checkout | Iqraa Mart" }]
}

function findStartingAddressId(addressList: ApiAddress[], chosenId: string) {
  if (addressList.some((address) => address.id === chosenId)) {
    return chosenId
  }
  const defaultAddress = addressList.find((address) => address.is_default)
  if (defaultAddress) {
    return defaultAddress.id
  }
  if (addressList.length > 0) {
    return addressList[0].id
  }
  return ""
}

type StepCardProps = {
  number: number
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}

function StepCard({ number, title, children, action }: StepCardProps) {
  return (
    <section
      aria-labelledby={`step-${number}-heading`}
      className="border-t pt-8"
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h2
          id={`step-${number}-heading`}
          className="flex items-baseline gap-4 text-2xl font-semibold tracking-tight"
        >
          <span className="text-muted-foreground tabular-nums">{number}</span>
          {title}
        </h2>
        {action}
      </div>
      <div className="pt-6">{children}</div>
    </section>
  )
}

type AddressStepProps = {
  addressList: ApiAddress[]
  selectedId: string
}

function AddressStep({ addressList, selectedId }: AddressStepProps) {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const [isAdding, setIsAdding] = useState(addressList.length === 0)

  function handleSaved(address: ApiAddress) {
    dispatch(addressChosen(address.id))
    setIsAdding(false)
  }

  const addButton = !isAdding && (
    <Button
      type="button"
      variant="outline"
      onClick={() => setIsAdding(true)}
      className={buttonSizeStyle}
    >
      <PlusIcon aria-hidden="true" />
      New address
    </Button>
  )

  return (
    <StepCard number={1} title="Delivery address" action={addButton}>
      {isAdding && (
        <AddressForm
          address={null}
          defaultFullName={user ? user.fullName : ""}
          onSaved={handleSaved}
          onCancel={() => setIsAdding(false)}
        />
      )}

      {addressList.length > 0 && (
        <fieldset className={cn("min-w-0", isAdding && "mt-5")}>
          <legend className="sr-only">Choose a delivery address</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {addressList.map((address) => (
              <label key={address.id} className={optionStyle}>
                <input
                  type="radio"
                  name="shipping_address_id"
                  value={address.id}
                  checked={address.id === selectedId}
                  onChange={() => dispatch(addressChosen(address.id))}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="mb-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {address.label || "Address"}
                    {address.is_default && (
                      <Badge variant="secondary" className="font-medium">
                        Default
                      </Badge>
                    )}
                  </span>
                  <AddressDetails address={address} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </StepCard>
  )
}

function DeliveryStep() {
  const dispatch = useAppDispatch()
  const deliveryMethod = useAppSelector(
    (state) => state.checkout.deliveryMethod
  )
  const optionResult = useQuery(deliveryOptionListQuery)

  function chooseDelivery(method: DeliveryMethod) {
    dispatch(deliveryChosen(method))
  }

  return (
    <StepCard number={2} title="Delivery">
      {optionResult.isPending && (
        <div role="status" aria-label="Loading delivery options">
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {optionResult.isError && (
        <ErrorState
          title="We couldn't load delivery options"
          error={optionResult.error}
          onRetry={() => optionResult.refetch()}
        />
      )}
      {optionResult.data && (
        <fieldset className="min-w-0">
          <legend className="sr-only">Choose a delivery speed</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {optionResult.data.map((option) => (
              <label key={option.id} className={optionStyle}>
                <input
                  type="radio"
                  name="delivery_method"
                  value={option.id}
                  checked={option.id === deliveryMethod}
                  onChange={() => chooseDelivery(option.id)}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-3 text-sm font-medium">
                    <span className="flex items-center gap-2">
                      <TruckIcon aria-hidden="true" className="size-4" />
                      {option.name}
                    </span>
                    <span className="tabular-nums">
                      {option.is_free
                        ? "Free"
                        : formatPrice(toNumber(option.fee))}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </StepCard>
  )
}

function PaymentStep() {
  const dispatch = useAppDispatch()
  const customerNotes = useAppSelector((state) => state.checkout.customerNotes)
  const paymentMethod = useAppSelector((state) => state.checkout.paymentMethod)

  return (
    <StepCard number={3} title="Payment and notes">
      <fieldset className="min-w-0">
        <legend className="sr-only">Choose how to pay</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {paymentOptionList.map((option) => (
            <label key={option.value} className={optionStyle}>
              <input
                type="radio"
                name="payment_method"
                value={option.value}
                checked={option.value === paymentMethod}
                onChange={() => dispatch(paymentChosen(option.value))}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <option.icon aria-hidden="true" className="size-4" />
                  {option.title}
                </span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label
        htmlFor="customer-notes"
        className="mt-5 block text-sm font-medium"
      >
        Delivery notes{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <Textarea
        id="customer-notes"
        value={customerNotes}
        onChange={(event) => dispatch(notesChanged(event.target.value))}
        maxLength={300}
        placeholder="For example: please deliver between 10 AM and 4 PM."
        className="mt-1.5 min-h-24 text-base md:text-sm"
      />
    </StepCard>
  )
}

function CartItemList({ cart }: { cart: ApiCart }) {
  return (
    <ul className="mb-4 flex flex-col gap-4 border-b border-input pb-5">
      {cart.items.map((item) => (
        <li key={item.variant_id} className="flex items-center gap-3 text-sm">
          <div className="isolate size-16 shrink-0 overflow-hidden rounded-lg bg-card">
            {item.image && (
              <img src={item.image} alt="" className={productPhotoStyle} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">
              {toDisplayName(item.product_name)}
            </p>
            <p className="truncate text-muted-foreground">
              {item.variant_label} × {item.quantity}
            </p>
          </div>
          <p className="shrink-0 font-medium tabular-nums">
            {formatPrice(toNumber(item.line_total))}
          </p>
        </li>
      ))}
    </ul>
  )
}

type OrderSummaryProps = {
  cart: ApiCart
  addressId: string
}

function OrderSummary({ cart, addressId }: OrderSummaryProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const dispatch = useAppDispatch()
  const checkout = useAppSelector((state) => state.checkout)
  const isPlacingOrder = useRef(false)
  const lastAttempt = useRef({ details: "", key: "" })
  const summaryResult = useQuery(
    checkoutSummaryQuery({
      addressId,
      deliveryMethod: checkout.deliveryMethod,
      couponCode: cart.coupon ? cart.coupon.code : "",
    })
  )
  const isCashOnDelivery = checkout.paymentMethod === "COD"

  const orderMutation = useMutation({
    mutationFn: (input: CreateOrderInput) =>
      createOrder(input, getIdempotencyKey(input)),
    onSuccess(response, input) {
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      queryClient.invalidateQueries({ queryKey: ["orders"] })
      dispatch(checkoutReset())
      if (input.payment_method === "COD") {
        navigate(`/order/${response.order_reference}`)
      } else {
        navigate(`/payment?order=${response.order_reference}`)
      }
    },
    onError() {
      isPlacingOrder.current = false
    },
  })

  function getIdempotencyKey(input: CreateOrderInput) {
    const itemList = cart.items.map((item) => [item.variant_id, item.quantity])
    const couponCode = cart.coupon ? cart.coupon.code : ""
    const details = JSON.stringify([input, itemList, couponCode])
    if (details !== lastAttempt.current.details) {
      lastAttempt.current = { details, key: crypto.randomUUID() }
    }
    return lastAttempt.current.key
  }

  function placeOrder() {
    if (isPlacingOrder.current) {
      return
    }
    isPlacingOrder.current = true
    orderMutation.mutate({
      shipping_address_id: addressId,
      payment_method: checkout.paymentMethod,
      delivery_method: checkout.deliveryMethod,
      customer_notes: checkout.customerNotes.trim(),
    })
  }

  const summary = summaryResult.data
  const canPlaceOrder =
    summary !== undefined && summary.is_valid && !orderMutation.isPending
  const summaryErrors = summary?.errors ?? []
  const discount = toNumber(summary?.discount_amount)
  const deliveryFee = toNumber(summary?.delivery_fee)

  let placeOrderLabel = "Place order and pay"
  if (isCashOnDelivery) {
    placeOrderLabel = "Place order"
  }
  if (orderMutation.isPending) {
    placeOrderLabel = "Placing order..."
  }

  return (
    <section aria-labelledby="summary-heading" className="lg:sticky lg:top-24">
      <Summary>
        <h2
          id="summary-heading"
          className="mb-5 text-xl font-semibold tracking-tight"
        >
          Order summary
        </h2>

        <CartItemList cart={cart} />
        <CouponForm coupon={cart.coupon} />

        {addressId === "" && (
          <p className="text-sm text-muted-foreground">
            Choose a delivery address to see delivery and the final total.
          </p>
        )}

        {addressId !== "" && summaryResult.isPending && (
          <div role="status" aria-label="Checking your order">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="mt-2 h-5 w-full" />
            <Skeleton className="mt-4 h-7 w-2/3" />
          </div>
        )}

        {summaryResult.isError && (
          <p role="alert" className="text-sm text-destructive">
            {getErrorMessage(summaryResult.error)}
          </p>
        )}

        {summary && (
          <>
            <dl>
              <SummaryRow
                label="Subtotal"
                value={formatPrice(toNumber(summary.subtotal))}
              />
              {discount > 0 && (
                <SummaryRow
                  label={
                    summary.coupon_code
                      ? `Discount (${summary.coupon_code})`
                      : "Discount"
                  }
                  value={`−${formatPrice(discount)}`}
                />
              )}
              <SummaryRow
                label="Delivery"
                value={deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}
              />
              <SummaryTotal
                label="Total"
                value={formatPrice(toNumber(summary.grand_total))}
              />
            </dl>

            {!summary.is_valid && (
              <div role="alert" className="mt-4 text-sm text-destructive">
                {summaryErrors.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {summaryErrors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    Some items are no longer available. Go back to your cart to
                    fix them.
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {orderMutation.isError && (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <CircleAlertIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            {getErrorMessage(orderMutation.error)}
          </p>
        )}

        <Button
          type="button"
          disabled={!canPlaceOrder}
          onClick={placeOrder}
          className={cn(buttonSizeStyle, "mt-6 h-14 w-full text-base")}
        >
          <LockIcon aria-hidden="true" />
          {placeOrderLabel}
        </Button>
        <Link
          to="/cart"
          className="mt-3 inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
        >
          Back to cart
        </Link>
      </Summary>
    </section>
  )
}

function EmptyCheckout() {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center">
      <ShoppingBagIcon
        aria-hidden="true"
        className="size-10 text-muted-foreground"
      />
      <h2 className="mt-4 text-xl font-semibold">Your cart is empty</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Add something to your cart before checking out.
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

function countOtherItems(cart: ApiCart, variantId: string) {
  let otherCount = 0
  for (const item of cart.items) {
    if (item.variant_id !== variantId) {
      otherCount += item.quantity
    }
  }
  return otherCount
}

function BuyNowNotice({ cart }: { cart: ApiCart }) {
  const location = useLocation()
  const variantId = location.state ? location.state.buyNowVariantId : undefined
  if (typeof variantId !== "string") {
    return null
  }

  const otherCount = countOtherItems(cart, variantId)
  if (otherCount === 0) {
    return null
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-secondary px-5 py-3 text-sm text-secondary-foreground"
    >
      <p>
        This order also includes {otherCount} other{" "}
        {otherCount === 1 ? "item" : "items"} from your cart.
      </p>
      <Link
        to="/cart"
        className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
      >
        Edit cart
      </Link>
    </div>
  )
}

function CheckoutContent() {
  const chosenAddressId = useAppSelector((state) => state.checkout.addressId)
  const cartResult = useQuery(cartQuery)
  const addressResult = useQuery(addressListQuery)

  if (cartResult.isPending || addressResult.isPending) {
    return <LoadingState label="Loading checkout" />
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

  if (addressResult.isError) {
    return (
      <ErrorState
        title="We couldn't load your addresses"
        error={addressResult.error}
        onRetry={() => addressResult.refetch()}
      />
    )
  }

  if (cartResult.data.items.length === 0) {
    return <EmptyCheckout />
  }

  const addressId = findStartingAddressId(addressResult.data, chosenAddressId)

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div className="flex min-w-0 flex-col gap-12">
        <BuyNowNotice cart={cartResult.data} />
        <AddressStep addressList={addressResult.data} selectedId={addressId} />
        <DeliveryStep />
        <PaymentStep />
      </div>
      <OrderSummary cart={cartResult.data} addressId={addressId} />
    </div>
  )
}

export default function Checkout() {
  const user = useAppSelector((state) => state.auth.user)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader isLarge title="Checkout" />
      <div className="mt-8 md:mt-12">
        {user ? (
          <CheckoutContent />
        ) : (
          <SignInPrompt
            title="Sign in to check out"
            description="Sign in so we can use your saved cart and addresses."
          />
        )}
      </div>
    </div>
  )
}
