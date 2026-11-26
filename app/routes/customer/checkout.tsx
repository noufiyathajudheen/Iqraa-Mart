import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CircleCheckIcon,
  LockIcon,
  PlusIcon,
} from "lucide-react"
import { useState } from "react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import { Badge } from "~/components/ui/badge"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import {
  deliveryOptionList,
  findCoupon,
  getCartSubtotal,
  getCouponDiscount,
  getCouponError,
  getDeliveryFee,
  paymentOptionList,
} from "~/lib/cart"
import { findProductById } from "~/lib/mock-data/products"
import { vendorList } from "~/lib/mock-data/vendors"
import { saveDemoOrder } from "~/lib/orders.server"
import {
  clearCheckout,
  commitShopperSession,
  getCartItems,
  getDemoUser,
  getSavedAddresses,
  getShopperSession,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type {
  Address,
  CheckoutOption,
  DemoOrder,
  ShippingAddress,
} from "~/lib/types"
import { cn, formatPrice } from "~/lib/utils"
import { getVariantPrice, getVariantStock } from "~/lib/variants"
import type { Route } from "./+types/checkout"
import { PageHeader } from "~/components/shared/page-header"
import { Receipt, ReceiptRow, ReceiptTotal } from "~/components/shared/receipt"

const stepList = [
  { id: "address", name: "Address" },
  { id: "delivery", name: "Delivery" },
  { id: "coupon", name: "Coupon" },
  { id: "payment", name: "Payment" },
  { id: "review", name: "Review" },
]

type SummaryLine = {
  key: string
  name: string
  imageUrl: string
  variant: string
  vendorName: string
  quantity: number
  lineTotal: number
}

type AppliedCoupon = {
  code: string
  description: string
  discount: number
}

type FieldErrors = Record<string, string>

const emptyAddress: ShippingAddress = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
}

const newAddressId = "new"

function toShippingAddress(address: Address) {
  const shippingAddress: ShippingAddress = {
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
  }
  return shippingAddress
}

function getStepPath(stepId: string) {
  return `/checkout?step=${stepId}`
}

function findOption(optionList: CheckoutOption[], id: string | undefined) {
  return optionList.find((option) => option.id === id)
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const cartItems = getCartItems(session)

  const summaryLines: SummaryLine[] = []
  for (const item of cartItems) {
    const product = findProductById(item.productId)
    if (!product) {
      continue
    }
    const variant = item.variant ?? ""
    if (item.quantity > getVariantStock(product, variant)) {
      throw redirect("/cart")
    }
    const vendor = vendorList.find((vendor) => vendor.id === product.vendorId)
    summaryLines.push({
      key: `${product.id}-${item.variant ?? ""}`,
      name: product.name,
      imageUrl: product.imageUrl,
      variant: item.variant ?? "",
      vendorName: vendor ? vendor.name : "",
      quantity: item.quantity,
      lineTotal: getVariantPrice(product, variant) * item.quantity,
    })
  }

  if (summaryLines.length === 0) {
    throw redirect("/cart")
  }

  const savedAddress = session.get("checkoutAddress") ?? null
  const deliveryOption = findOption(
    deliveryOptionList,
    session.get("deliveryMethod")
  )
  const paymentOption = findOption(
    paymentOptionList,
    session.get("paymentMethod")
  )

  let furthestStepIndex = 4
  if (!savedAddress) {
    furthestStepIndex = 0
  } else if (!deliveryOption) {
    furthestStepIndex = 1
  } else if (!paymentOption) {
    furthestStepIndex = 3
  }

  const url = new URL(request.url)
  const requestedStepId = url.searchParams.get("step")
  const requestedStepIndex = stepList.findIndex(
    (step) => step.id === requestedStepId
  )
  if (requestedStepIndex === -1 || requestedStepIndex > furthestStepIndex) {
    throw redirect(getStepPath(stepList[furthestStepIndex].id))
  }

  const subtotal = getCartSubtotal(cartItems)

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

  let deliveryFee: number | null = null
  if (deliveryOption) {
    deliveryFee = getDeliveryFee(deliveryOption.id, subtotal)
  }

  let discount = 0
  if (appliedCoupon) {
    discount = appliedCoupon.discount
  }

  const demoUser = getDemoUser(session)
  const savedAddressList = getSavedAddresses(session, demoUser.id)

  const chosenAddressId = session.get("checkoutAddressId")
  const chosenAddress = savedAddressList.find(
    (address) => address.id === chosenAddressId
  )
  const defaultAddress = savedAddressList.find((address) => address.isDefault)

  let selectedAddressId = newAddressId
  if (chosenAddressId === newAddressId) {
    selectedAddressId = newAddressId
  } else if (chosenAddress) {
    selectedAddressId = chosenAddress.id
  } else if (defaultAddress) {
    selectedAddressId = defaultAddress.id
  } else if (savedAddressList.length > 0) {
    selectedAddressId = savedAddressList[0].id
  }

  let newAddressValues = emptyAddress
  if (chosenAddressId === newAddressId && savedAddress) {
    newAddressValues = savedAddress
  }

  return {
    currentStepIndex: requestedStepIndex,
    furthestStepIndex,
    summaryLines,
    subtotal,
    deliveryFee,
    standardDeliveryFee: getDeliveryFee("standard", subtotal),
    expressDeliveryFee: getDeliveryFee("express", subtotal),
    appliedCoupon,
    couponWarning,
    total: subtotal - discount + (deliveryFee ?? 0),
    savedAddress,
    savedAddressList,
    selectedAddressId,
    newAddressValues,
    deliveryOption,
    paymentOption,
  }
}

export function meta() {
  return [{ title: "Checkout | Iqraa Mart" }]
}

function createDemoOrderId() {
  const today = new Date().toISOString().slice(0, 10).replaceAll("-", "")
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `MKT-${today}-${randomPart}`
}

function actionError(message: string | null, fieldErrors: FieldErrors = {}) {
  return data({ error: message, fieldErrors }, { status: 400 })
}

function readAddress(formData: FormData) {
  const address: ShippingAddress = {
    fullName: String(formData.get("fullName") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    line1: String(formData.get("line1") ?? "").trim(),
    line2: String(formData.get("line2") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    state: String(formData.get("state") ?? "").trim(),
    postalCode: String(formData.get("postalCode") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
  }
  return address
}

function getAddressErrors(address: ShippingAddress) {
  const fieldErrors: FieldErrors = {}
  if (address.fullName === "") {
    fieldErrors.fullName = "Enter the name of the person receiving the order."
  }
  const phoneDigits = address.phone.replace(/\D/g, "")
  if (phoneDigits.length < 7) {
    fieldErrors.phone = "Enter a phone number with at least 7 digits."
  }
  if (address.line1 === "") {
    fieldErrors.line1 = "Enter a street address."
  }
  if (address.city === "") {
    fieldErrors.city = "Enter a city."
  }
  if (address.state === "") {
    fieldErrors.state = "Enter a state."
  }
  if (address.postalCode === "") {
    fieldErrors.postalCode = "Enter a postal code."
  }
  if (address.country === "") {
    fieldErrors.country = "Enter a country."
  }
  return fieldErrors
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getShopperSession(request)
  const formData = await request.formData()
  const intent = String(formData.get("intent"))
  const cartItems = getCartItems(session)

  if (cartItems.length === 0) {
    return actionError("Your cart is empty. Add something before checking out.")
  }

  if (intent === "save-address") {
    const addressId = String(formData.get("addressId") ?? "")

    if (addressId === newAddressId) {
      const address = readAddress(formData)
      const fieldErrors = getAddressErrors(address)
      if (Object.keys(fieldErrors).length > 0) {
        return actionError(null, fieldErrors)
      }
      session.set("checkoutAddress", address)
    } else {
      const demoUser = getDemoUser(session)
      const savedAddress = getSavedAddresses(session, demoUser.id).find(
        (address) => address.id === addressId
      )
      if (!savedAddress) {
        return actionError("Choose one of your saved addresses.")
      }
      session.set("checkoutAddress", toShippingAddress(savedAddress))
    }

    session.set("checkoutAddressId", addressId)
    return redirect(getStepPath("delivery"), {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  if (intent === "save-delivery") {
    const deliveryMethod = String(formData.get("deliveryMethod") ?? "")
    if (!findOption(deliveryOptionList, deliveryMethod)) {
      return actionError("Choose a delivery option.")
    }
    session.set("deliveryMethod", deliveryMethod)
    return redirect(getStepPath("coupon"), {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  if (intent === "apply-coupon") {
    const code = String(formData.get("couponCode") ?? "")
    if (code.trim() === "") {
      return actionError("Enter a coupon code.")
    }
    const coupon = findCoupon(code)
    const couponError = getCouponError(coupon, getCartSubtotal(cartItems))
    if (!coupon || couponError) {
      return actionError(couponError)
    }
    session.set("couponCode", coupon.code)
    return redirect(getStepPath("coupon"), {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  if (intent === "remove-coupon") {
    session.unset("couponCode")
    return redirect(getStepPath("coupon"), {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  if (intent === "save-payment") {
    const paymentMethod = String(formData.get("paymentMethod") ?? "")
    if (!findOption(paymentOptionList, paymentMethod)) {
      return actionError("Choose a payment method.")
    }
    session.set("paymentMethod", paymentMethod)
    return redirect(getStepPath("review"), {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  if (intent === "place-order") {
    for (const item of cartItems) {
      const product = findProductById(item.productId)
      if (
        !product ||
        item.quantity > getVariantStock(product, item.variant ?? "")
      ) {
        return actionError(
          "Some items are no longer available. Go back to your cart to fix them."
        )
      }
    }
    const address = session.get("checkoutAddress")
    const deliveryOption = findOption(
      deliveryOptionList,
      session.get("deliveryMethod")
    )
    const paymentOption = findOption(
      paymentOptionList,
      session.get("paymentMethod")
    )
    if (!address || !deliveryOption || !paymentOption) {
      return actionError("Some checkout details are missing. Check each step.")
    }

    const subtotal = getCartSubtotal(cartItems)
    let discount = 0
    let couponCode: string | null = null
    const coupon = findCoupon(session.get("couponCode") ?? "")
    if (coupon && !getCouponError(coupon, subtotal)) {
      discount = getCouponDiscount(coupon, subtotal)
      couponCode = coupon.code
    }
    const deliveryFee = getDeliveryFee(deliveryOption.id, subtotal)
    const isCashOnDelivery = paymentOption.id === "cod"

    const order: DemoOrder = {
      id: createDemoOrderId(),
      placedOn: new Date().toISOString(),
      items: cartItems,
      address,
      deliveryMethod: deliveryOption.id,
      paymentMethod: paymentOption.id,
      couponCode,
      subtotal,
      deliveryFee,
      discount,
      total: subtotal - discount + deliveryFee,
      paymentStatus: isCashOnDelivery ? "cash-on-delivery" : "awaiting",
    }
    session.set("demoOrder", order)
    saveDemoOrder(order, getDemoUser(session).id)

    let nextPath = "/payment"
    if (isCashOnDelivery) {
      clearCheckout(session)
      nextPath = `/order/${order.id}`
    }
    return redirect(nextPath, {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  return actionError("Unknown checkout action.")
}

type StepperProps = {
  currentStepIndex: number
  furthestStepIndex: number
}

function Stepper({ currentStepIndex, furthestStepIndex }: StepperProps) {
  return (
    <nav aria-label="Checkout steps">
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {stepList.map((step, index) => {
          const isCurrent = index === currentStepIndex
          const isDone = index < currentStepIndex
          const canVisit = index <= furthestStepIndex && !isCurrent

          let barStyle = "bg-border"
          if (isCurrent) {
            barStyle = "bg-foreground"
          } else if (isDone) {
            barStyle = "bg-primary"
          }

          const stepContent = (
            <>
              <span
                aria-hidden="true"
                className={cn("h-1 w-full rounded-full", barStyle)}
              />
              <span
                className={cn(
                  "flex items-center gap-1 text-xs sm:text-sm",
                  isCurrent ? "font-semibold" : "text-muted-foreground"
                )}
              >
                {isDone ? (
                  <CheckIcon
                    aria-hidden="true"
                    className="size-3.5 text-primary"
                  />
                ) : (
                  <span className="hidden tabular-nums sm:inline">
                    {index + 1}.
                  </span>
                )}
                <span className="truncate">{step.name}</span>
                {isDone && <span className="sr-only"> (completed)</span>}
              </span>
            </>
          )

          return (
            <li key={step.id}>
              {canVisit ? (
                <Link
                  to={getStepPath(step.id)}
                  className="group/step flex min-h-11 flex-col items-start gap-2 rounded-sm py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:[&>span:last-child]:text-foreground"
                >
                  {stepContent}
                </Link>
              ) : (
                <div
                  aria-current={isCurrent ? "step" : undefined}
                  className="flex min-h-11 flex-col items-start gap-2 py-1"
                >
                  {stepContent}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

type StepActionsProps = {
  backStepId: string | null
  submitLabel: string
  isSubmitting: boolean
}

function StepActions({
  backStepId,
  submitLabel,
  isSubmitting,
}: StepActionsProps) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
      {backStepId ? (
        <Link
          to={getStepPath(backStepId)}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            buttonSizeStyle,
            "self-start"
          )}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Back
        </Link>
      ) : (
        <Link
          to="/cart"
          className={cn(
            buttonVariants({ variant: "ghost" }),
            buttonSizeStyle,
            "self-start"
          )}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Back to cart
        </Link>
      )}
      <Button
        type="submit"
        disabled={isSubmitting}
        className={cn(buttonSizeStyle, "h-12 text-base sm:min-w-48")}
      >
        {isSubmitting ? "Saving..." : submitLabel}
        {!isSubmitting && <ArrowRightIcon aria-hidden="true" />}
      </Button>
    </div>
  )
}

const inputStyle = "h-11 px-3 text-base md:text-sm"
const labelStyle = "text-sm"

type AddressFieldProps = {
  name: string
  label: string
  defaultValue: string
  autoComplete: string
  error: string | undefined
  type?: string
  isOptional?: boolean
  className?: string
}

function AddressField({
  name,
  label,
  defaultValue,
  autoComplete,
  error,
  type = "text",
  isOptional = false,
  className,
}: AddressFieldProps) {
  const inputId = `address-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={inputId} className={labelStyle}>
        {label}
        {isOptional && (
          <span className="font-normal text-muted-foreground">(optional)</span>
        )}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        required={!isOptional}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputStyle}
      />
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

function AddressLines({ address }: { address: ShippingAddress }) {
  return (
    <>
      <p className="text-foreground">{address.fullName}</p>
      <p>
        {address.line1}
        {address.line2 && `, ${address.line2}`}
      </p>
      <p>
        {address.city}, {address.state} {address.postalCode}
      </p>
      <p>{address.country}</p>
      <p>{address.phone}</p>
    </>
  )
}

type SavedAddressListProps = {
  savedAddressList: Address[]
  selectedAddressId: string
  onSelect: (addressId: string) => void
}

function SavedAddressList({
  savedAddressList,
  selectedAddressId,
  onSelect,
}: SavedAddressListProps) {
  return (
    <RadioGroup
      name="addressId"
      value={selectedAddressId}
      onValueChange={(value) => onSelect(String(value))}
      className="gap-3"
    >
      {savedAddressList.map((address) => {
        const optionId = `address-option-${address.id}`
        return (
          <FieldLabel
            key={address.id}
            htmlFor={optionId}
            className="cursor-pointer rounded-md"
          >
            <Field orientation="horizontal" className="p-4!">
              <RadioGroupItem value={address.id} id={optionId} />
              <FieldContent>
                <FieldTitle className="text-sm">
                  {address.label}
                  {address.isDefault && (
                    <Badge variant="secondary" className="font-medium">
                      Default
                    </Badge>
                  )}
                </FieldTitle>
                <div className="text-sm font-normal text-muted-foreground">
                  <AddressLines address={toShippingAddress(address)} />
                </div>
              </FieldContent>
            </Field>
          </FieldLabel>
        )
      })}
      <FieldLabel
        htmlFor="address-option-new"
        className="cursor-pointer rounded-md"
      >
        <Field orientation="horizontal" className="p-4!">
          <RadioGroupItem value={newAddressId} id="address-option-new" />
          <FieldContent>
            <FieldTitle className="text-sm">
              <PlusIcon aria-hidden="true" className="size-4" />
              Use a new address
            </FieldTitle>
            <FieldDescription className="text-sm">
              Deliver somewhere that isn't saved yet.
            </FieldDescription>
          </FieldContent>
        </Field>
      </FieldLabel>
    </RadioGroup>
  )
}

type AddressStepProps = {
  savedAddressList: Address[]
  selectedAddressId: string
  newAddressValues: ShippingAddress
  fieldErrors: FieldErrors
  error: string | null
  isSubmitting: boolean
}

function AddressStep({
  savedAddressList,
  selectedAddressId,
  newAddressValues,
  fieldErrors,
  error,
  isSubmitting,
}: AddressStepProps) {
  const [addressChoice, setAddressChoice] = useState(selectedAddressId)
  const hasSavedAddresses = savedAddressList.length > 0
  const isNewAddress = addressChoice === newAddressId

  return (
    <Form method="post" noValidate>
      <input type="hidden" name="intent" value="save-address" />
      <FieldSet>
        <FieldLegend className="text-lg font-semibold">
          Delivery address
        </FieldLegend>
        {hasSavedAddresses ? (
          <SavedAddressList
            savedAddressList={savedAddressList}
            selectedAddressId={addressChoice}
            onSelect={setAddressChoice}
          />
        ) : (
          <input type="hidden" name="addressId" value={newAddressId} />
        )}
      </FieldSet>
      {isNewAddress && (
        <NewAddressFields
          values={newAddressValues}
          fieldErrors={fieldErrors}
          showHeading={hasSavedAddresses}
        />
      )}
      <FormError message={error} />
      <div className="mt-6">
        <StepActions
          backStepId={null}
          submitLabel="Continue to delivery"
          isSubmitting={isSubmitting}
        />
      </div>
    </Form>
  )
}

type NewAddressFieldsProps = {
  values: ShippingAddress
  fieldErrors: FieldErrors
  showHeading: boolean
}

function NewAddressFields({
  values,
  fieldErrors,
  showHeading,
}: NewAddressFieldsProps) {
  return (
    <div className={cn(showHeading && "mt-6 border-t pt-6")}>
      <FieldSet>
        <FieldLegend
          className={cn("text-base font-semibold", !showHeading && "sr-only")}
        >
          New address
        </FieldLegend>
        <FieldGroup className="gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <AddressField
              name="fullName"
              label="Full name"
              defaultValue={values.fullName}
              autoComplete="name"
              error={fieldErrors.fullName}
            />
            <AddressField
              name="phone"
              label="Phone"
              type="tel"
              defaultValue={values.phone}
              autoComplete="tel"
              error={fieldErrors.phone}
            />
          </div>
          <AddressField
            name="line1"
            label="Street address"
            defaultValue={values.line1}
            autoComplete="address-line1"
            error={fieldErrors.line1}
          />
          <AddressField
            name="line2"
            label="Apartment, suite or floor"
            defaultValue={values.line2}
            autoComplete="address-line2"
            error={fieldErrors.line2}
            isOptional
          />
          <div className="grid gap-4 md:grid-cols-2">
            <AddressField
              name="city"
              label="City"
              defaultValue={values.city}
              autoComplete="address-level2"
              error={fieldErrors.city}
            />
            <AddressField
              name="state"
              label="State"
              defaultValue={values.state}
              autoComplete="address-level1"
              error={fieldErrors.state}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <AddressField
              name="postalCode"
              label="Postal code"
              defaultValue={values.postalCode}
              autoComplete="postal-code"
              error={fieldErrors.postalCode}
            />
            <AddressField
              name="country"
              label="Country"
              defaultValue={values.country}
              autoComplete="country-name"
              error={fieldErrors.country}
            />
          </div>
        </FieldGroup>
      </FieldSet>
    </div>
  )
}

type OptionListProps = {
  name: string
  optionList: CheckoutOption[]
  defaultValue: string
  priceById?: Record<string, string>
}

function OptionList({
  name,
  optionList,
  defaultValue,
  priceById,
}: OptionListProps) {
  return (
    <RadioGroup name={name} defaultValue={defaultValue} className="gap-3">
      {optionList.map((option) => {
        const optionId = `${name}-${option.id}`
        return (
          <FieldLabel
            key={option.id}
            htmlFor={optionId}
            className="cursor-pointer rounded-md"
          >
            <Field orientation="horizontal" className="min-h-16 p-4!">
              <RadioGroupItem value={option.id} id={optionId} />
              <FieldContent>
                <FieldTitle className="text-sm">{option.name}</FieldTitle>
                <FieldDescription className="text-sm">
                  {option.description}
                </FieldDescription>
              </FieldContent>
              {priceById && (
                <span className="text-sm font-semibold tabular-nums">
                  {priceById[option.id]}
                </span>
              )}
            </Field>
          </FieldLabel>
        )
      })}
    </RadioGroup>
  )
}

function FormError({ message }: { message: string | null }) {
  if (!message) {
    return null
  }
  return (
    <p role="alert" className="mt-3 text-sm text-destructive">
      {message}
    </p>
  )
}

function formatFee(fee: number) {
  if (fee === 0) {
    return "Free"
  }
  return formatPrice(fee)
}

type DeliveryStepProps = {
  selectedId: string
  standardDeliveryFee: number
  expressDeliveryFee: number
  error: string | null
  isSubmitting: boolean
}

function DeliveryStep({
  selectedId,
  standardDeliveryFee,
  expressDeliveryFee,
  error,
  isSubmitting,
}: DeliveryStepProps) {
  const priceById = {
    standard: formatFee(standardDeliveryFee),
    express: formatFee(expressDeliveryFee),
  }

  return (
    <Form method="post">
      <input type="hidden" name="intent" value="save-delivery" />
      <FieldSet>
        <FieldLegend className="text-lg font-semibold">
          Delivery method
        </FieldLegend>
        <OptionList
          name="deliveryMethod"
          optionList={deliveryOptionList}
          defaultValue={selectedId}
          priceById={priceById}
        />
      </FieldSet>
      <FormError message={error} />
      <div className="mt-6">
        <StepActions
          backStepId="address"
          submitLabel="Continue to coupon"
          isSubmitting={isSubmitting}
        />
      </div>
    </Form>
  )
}

type CouponStepProps = {
  appliedCoupon: AppliedCoupon | null
  couponWarning: string | null
  error: string | null
  isSubmitting: boolean
}

function CouponStep({
  appliedCoupon,
  couponWarning,
  error,
  isSubmitting,
}: CouponStepProps) {
  let errorMessage = couponWarning
  if (error) {
    errorMessage = error
  }

  return (
    <div>
      <h2 className="text-base font-semibold">Coupon</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Have a coupon code? Add it here, or skip this step.
      </p>

      {appliedCoupon ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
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
          <Form method="post">
            <input type="hidden" name="intent" value="remove-coupon" />
            <button
              type="submit"
              disabled={isSubmitting}
              className="-my-2 inline-flex min-h-11 cursor-pointer items-center rounded-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 pointer-fine:hover:underline"
            >
              Remove
            </button>
          </Form>
        </div>
      ) : (
        <Form method="post" className="mt-4">
          <input type="hidden" name="intent" value="apply-coupon" />
          <Field data-invalid={errorMessage ? true : undefined}>
            <FieldLabel htmlFor="coupon-code" className={labelStyle}>
              Coupon code
            </FieldLabel>
            <div className="flex gap-2">
              <Input
                id="coupon-code"
                name="couponCode"
                placeholder="WELCOME10"
                autoComplete="off"
                aria-invalid={errorMessage ? true : undefined}
                aria-describedby="coupon-help"
                className={cn(
                  inputStyle,
                  "flex-1 uppercase placeholder:normal-case"
                )}
              />
              <Button
                type="submit"
                variant="outline"
                disabled={isSubmitting}
                className={buttonSizeStyle}
              >
                Apply
              </Button>
            </div>
            <div id="coupon-help">
              <FieldError className="text-sm">{errorMessage}</FieldError>
              <FieldDescription className="text-sm">
                Demo codes: WELCOME10, SAVE200
              </FieldDescription>
            </div>
          </Field>
        </Form>
      )}

      <Form method="get" className="mt-6">
        <input type="hidden" name="step" value="payment" />
        <StepActions
          backStepId="delivery"
          submitLabel="Continue to payment"
          isSubmitting={false}
        />
      </Form>
    </div>
  )
}

type PaymentStepProps = {
  selectedId: string
  error: string | null
  isSubmitting: boolean
}

function PaymentStep({ selectedId, error, isSubmitting }: PaymentStepProps) {
  return (
    <Form method="post">
      <input type="hidden" name="intent" value="save-payment" />
      <FieldSet>
        <FieldLegend className="text-lg font-semibold">
          Payment method
        </FieldLegend>
        <FieldDescription className="text-sm">
          This is a demo store. No real payment is taken.
        </FieldDescription>
        <OptionList
          name="paymentMethod"
          optionList={paymentOptionList}
          defaultValue={selectedId}
        />
      </FieldSet>
      <FormError message={error} />
      <div className="mt-6">
        <StepActions
          backStepId="coupon"
          submitLabel="Review order"
          isSubmitting={isSubmitting}
        />
      </div>
    </Form>
  )
}

type ReviewBlockProps = {
  title: string
  stepId: string
  children: React.ReactNode
}

function ReviewBlock({ title, stepId, children }: ReviewBlockProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div className="min-w-0 text-sm">
        <h3 className="font-medium">{title}</h3>
        <div className="mt-1 text-muted-foreground">{children}</div>
      </div>
      <Link
        to={getStepPath(stepId)}
        aria-label={`Change ${title.toLowerCase()}`}
        className="-my-2 inline-flex min-h-11 shrink-0 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:underline"
      >
        Change
      </Link>
    </div>
  )
}

type ReviewStepProps = {
  address: ShippingAddress
  deliveryOption: CheckoutOption
  paymentOption: CheckoutOption
  appliedCoupon: AppliedCoupon | null
  total: number
  error: string | null
  isSubmitting: boolean
}

function ReviewStep({
  address,
  deliveryOption,
  paymentOption,
  appliedCoupon,
  total,
  error,
  isSubmitting,
}: ReviewStepProps) {
  let submitLabel = "Continue to payment"
  if (paymentOption.id === "cod") {
    submitLabel = "Place order"
  }

  return (
    <Form method="post">
      <input type="hidden" name="intent" value="place-order" />
      <h2 className="text-base font-semibold">Review your order</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Check your details before placing the order.
      </p>

      <div className="mt-2 divide-y">
        <ReviewBlock title="Delivery address" stepId="address">
          <AddressLines address={address} />
        </ReviewBlock>
        <ReviewBlock title="Delivery" stepId="delivery">
          <p>{deliveryOption.name}</p>
        </ReviewBlock>
        <ReviewBlock title="Coupon" stepId="coupon">
          <p>
            {appliedCoupon
              ? `${appliedCoupon.code}, you save ${formatPrice(appliedCoupon.discount)}`
              : "No coupon"}
          </p>
        </ReviewBlock>
        <ReviewBlock title="Payment" stepId="payment">
          <p>{paymentOption.name}</p>
        </ReviewBlock>
      </div>

      <FormError message={error} />

      <div className="mt-2 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to={getStepPath("payment")}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            buttonSizeStyle,
            "self-start"
          )}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Back
        </Link>
        <Button
          type="submit"
          disabled={isSubmitting}
          className={cn(buttonSizeStyle, "h-12 text-base sm:min-w-56")}
        >
          <LockIcon aria-hidden="true" />
          {isSubmitting
            ? "Placing order..."
            : `${submitLabel} · ${formatPrice(total)}`}
        </Button>
      </div>
    </Form>
  )
}

type OrderSummaryProps = {
  summaryLines: SummaryLine[]
  subtotal: number
  deliveryFee: number | null
  appliedCoupon: AppliedCoupon | null
  total: number
}

function OrderSummary({
  summaryLines,
  subtotal,
  deliveryFee,
  appliedCoupon,
  total,
}: OrderSummaryProps) {
  let deliveryText = "Chosen next"
  if (deliveryFee !== null) {
    deliveryText = formatFee(deliveryFee)
  }

  return (
    <section aria-labelledby="summary-heading" className="lg:sticky lg:top-32">
      <Receipt>
        <h2
          id="summary-heading"
          className="mb-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Order summary
        </h2>

        <ul className="flex flex-col gap-4">
          {summaryLines.map((line) => (
            <li key={line.key} className="flex gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-sm bg-muted">
                <img
                  src={line.imageUrl}
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{line.name}</p>
                <p className="text-xs text-muted-foreground">
                  {line.variant && `${line.variant} · `}Qty {line.quantity}
                </p>
                <p className="text-xs text-muted-foreground">
                  Sold by {line.vendorName}
                </p>
              </div>
              <p className="text-sm font-medium tabular-nums">
                {formatPrice(line.lineTotal)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-5 border-t border-dashed pt-3">
          <ReceiptRow label="Subtotal" value={formatPrice(subtotal)} />
          <ReceiptRow label="Delivery" value={deliveryText} />
          {appliedCoupon && (
            <ReceiptRow
              label={`Discount (${appliedCoupon.code})`}
              value={`−${formatPrice(appliedCoupon.discount)}`}
              isSaving
            />
          )}
          <ReceiptTotal label="Total" value={formatPrice(total)} />
        </dl>
      </Receipt>
    </section>
  )
}

export default function Checkout({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isSubmitting = navigation.state === "submitting"
  const currentStep = stepList[loaderData.currentStepIndex]

  let error: string | null = null
  let fieldErrors: FieldErrors = {}
  if (actionData) {
    error = actionData.error
    fieldErrors = actionData.fieldErrors
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <PageHeader
        title="Checkout"
        description={`Step ${loaderData.currentStepIndex + 1} of ${stepList.length}: ${currentStep.name}`}
      />

      <div className="mt-6 grid items-start gap-6 md:mt-8 lg:grid-cols-[1fr_24rem] lg:gap-10">
        <div className="flex flex-col gap-6">
          <Stepper
            currentStepIndex={loaderData.currentStepIndex}
            furthestStepIndex={loaderData.furthestStepIndex}
          />
          <div className="rounded-md border bg-card p-5 text-card-foreground sm:p-6">
            {currentStep.id === "address" && (
              <AddressStep
                savedAddressList={loaderData.savedAddressList}
                selectedAddressId={loaderData.selectedAddressId}
                newAddressValues={loaderData.newAddressValues}
                fieldErrors={fieldErrors}
                error={error}
                isSubmitting={isSubmitting}
              />
            )}
            {currentStep.id === "delivery" && (
              <DeliveryStep
                selectedId={loaderData.deliveryOption?.id ?? "standard"}
                standardDeliveryFee={loaderData.standardDeliveryFee}
                expressDeliveryFee={loaderData.expressDeliveryFee}
                error={error}
                isSubmitting={isSubmitting}
              />
            )}
            {currentStep.id === "coupon" && (
              <CouponStep
                appliedCoupon={loaderData.appliedCoupon}
                couponWarning={loaderData.couponWarning}
                error={error}
                isSubmitting={isSubmitting}
              />
            )}
            {currentStep.id === "payment" && (
              <PaymentStep
                selectedId={loaderData.paymentOption?.id ?? "card"}
                error={error}
                isSubmitting={isSubmitting}
              />
            )}
            {currentStep.id === "review" &&
              loaderData.savedAddress &&
              loaderData.deliveryOption &&
              loaderData.paymentOption && (
                <ReviewStep
                  address={loaderData.savedAddress}
                  deliveryOption={loaderData.deliveryOption}
                  paymentOption={loaderData.paymentOption}
                  appliedCoupon={loaderData.appliedCoupon}
                  total={loaderData.total}
                  error={error}
                  isSubmitting={isSubmitting}
                />
              )}
          </div>
        </div>

        <OrderSummary
          summaryLines={loaderData.summaryLines}
          subtotal={loaderData.subtotal}
          deliveryFee={loaderData.deliveryFee}
          appliedCoupon={loaderData.appliedCoupon}
          total={loaderData.total}
        />
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load checkout
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page. Your cart is still saved.
      </p>
      <Link
        to="/cart"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to cart
      </Link>
    </div>
  )
}
