import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  MapPinIcon,
  MinusIcon,
  PackageCheckIcon,
  PlusIcon,
  ShoppingBagIcon,
  StarIcon,
} from "lucide-react"
import { useState } from "react"
import { data, isRouteErrorResponse, Link, useFetcher } from "react-router"

import { Price } from "~/components/shared/price"
import { ProductCard } from "~/components/shared/product-card"
import { WishlistButton } from "~/components/shared/wishlist-button"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { Button, buttonVariants } from "~/components/ui/button"
import { categoryList } from "~/lib/mock-data/categories"
import { vendorList } from "~/lib/mock-data/vendors"
import { getApprovedProducts, toProductCardData } from "~/lib/products.server"
import { ReceiptRow } from "~/components/shared/receipt"
import { buttonSizeStyle, productGridStyle } from "~/lib/styles"
import type { ProductOption } from "~/lib/types"
import { cn, formatDate } from "~/lib/utils"
import type { action as cartAction } from "~/routes/customer/cart"
import type { Route } from "./+types/product-details"

const relatedProductCount = 4
const lowStockLimit = 10

export function loader({ params }: Route.LoaderArgs) {
  const product = getApprovedProducts().find(
    (item) => item.slug === params.slug
  )
  if (!product) {
    throw data("Product not found", { status: 404 })
  }

  const vendor = vendorList.find((item) => item.id === product.vendorId)
  const category = categoryList.find(
    (item) => item.slug === product.categorySlug
  )
  if (!vendor || !category) {
    throw data("Product not found", { status: 404 })
  }

  const otherProducts = getApprovedProducts().filter(
    (item) => item.id !== product.id
  )
  const sameCategory = otherProducts.filter(
    (item) => item.categorySlug === product.categorySlug
  )
  const sameShop = otherProducts.filter(
    (item) =>
      item.vendorId === product.vendorId &&
      item.categorySlug !== product.categorySlug
  )
  const bestSellers = [...otherProducts].sort(
    (first, second) => second.soldCount - first.soldCount
  )
  const relatedProducts = [...sameCategory, ...sameShop]
  for (const item of bestSellers) {
    if (relatedProducts.length >= relatedProductCount) {
      break
    }
    if (!relatedProducts.includes(item)) {
      relatedProducts.push(item)
    }
  }

  const vendorProductCount = getApprovedProducts().filter(
    (item) => item.vendorId === vendor.id
  ).length

  return {
    product: {
      id: product.id,
      name: product.name,
      description: product.description,
      images: [product.imageUrl, ...product.extraImageUrls],
      price: product.price,
      oldPrice: product.oldPrice,
      stock: product.stock,
      rating: product.rating,
      reviewCount: product.reviewCount,
      options: product.options,
      variants: product.variants,
      addedOn: product.addedOn,
    },
    category: { name: category.name, slug: category.slug },
    vendor: {
      name: vendor.name,
      slug: vendor.slug,
      description: vendor.description,
      location: vendor.location,
      rating: vendor.rating,
      joinedOn: vendor.joinedOn,
      productCount: vendorProductCount,
    },
    relatedProducts: relatedProducts
      .slice(0, relatedProductCount)
      .map(toProductCardData),
  }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Product not found | Iqraa Mart" }]
  }
  return [
    { title: `${loaderData.product.name} | Iqraa Mart` },
    { name: "description", content: loaderData.product.description },
  ]
}

type ProductGalleryProps = {
  images: string[]
  productName: string
}

function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const hasManyImages = images.length > 1

  function showPreviousImage() {
    setCurrentIndex((index) => (index - 1 + images.length) % images.length)
  }

  function showNextImage() {
    setCurrentIndex((index) => (index + 1) % images.length)
  }

  const arrowStyle =
    "absolute top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-card text-card-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:bg-secondary"

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-md border bg-muted">
        <img
          src={images[currentIndex]}
          alt={
            hasManyImages
              ? `${productName}, photo ${currentIndex + 1} of ${images.length}`
              : productName
          }
          fetchPriority="high"
          className="size-full object-cover"
        />
        {hasManyImages && (
          <>
            <button
              type="button"
              onClick={showPreviousImage}
              aria-label="Previous photo"
              className={cn(arrowStyle, "left-3")}
            >
              <ChevronLeftIcon aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              onClick={showNextImage}
              aria-label="Next photo"
              className={cn(arrowStyle, "right-3")}
            >
              <ChevronRightIcon aria-hidden="true" className="size-5" />
            </button>
          </>
        )}
      </div>
      {hasManyImages && (
        <div className="mt-3 flex gap-2">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setCurrentIndex(index)}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={index === currentIndex}
              className="size-16 cursor-pointer overflow-hidden rounded-sm border-2 border-transparent bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary sm:size-20"
            >
              <img src={image} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function StockStatus({ stock }: { stock: number }) {
  if (stock === 0) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-destructive">
        <CircleAlertIcon aria-hidden="true" className="size-4" />
        Out of stock
      </p>
    )
  }

  if (stock <= lowStockLimit) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium">
        <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
        Only {stock} left in stock
      </p>
    )
  }

  return (
    <p className="flex items-center gap-2 text-sm font-medium text-primary">
      <PackageCheckIcon aria-hidden="true" className="size-4" />
      In stock
    </p>
  )
}

type OptionPickerProps = {
  option: ProductOption
  selectedValue: string
  onSelect: (optionName: string, value: string) => void
}

function OptionPicker({ option, selectedValue, onSelect }: OptionPickerProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{option.name}</legend>
      <div className="flex flex-wrap gap-2">
        {option.values.map((value) => (
          <label key={value} className="cursor-pointer">
            <input
              type="radio"
              name={option.name}
              value={value}
              checked={value === selectedValue}
              onChange={() => onSelect(option.name, value)}
              className="peer sr-only"
            />
            <span className="flex h-11 min-w-11 items-center justify-center rounded-md border border-input bg-card px-4 text-sm transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring pointer-fine:hover:border-foreground/40 pointer-fine:peer-checked:hover:border-foreground">
              {value}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type QuantityPickerProps = {
  quantity: number
  maxQuantity: number
  onChange: (quantity: number) => void
}

function QuantityPicker({
  quantity,
  maxQuantity,
  onChange,
}: QuantityPickerProps) {
  function handleInput(event: React.ChangeEvent<HTMLInputElement>) {
    const typedQuantity = Number(event.target.value)
    if (Number.isNaN(typedQuantity)) {
      return
    }
    onChange(Math.min(Math.max(typedQuantity, 1), maxQuantity))
  }

  const stepButtonStyle =
    "flex size-11 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40 pointer-fine:hover:bg-muted"

  return (
    <div>
      <label htmlFor="quantity" className="mb-2 block text-sm font-medium">
        Quantity
      </label>
      <div className="inline-flex items-center rounded-md border border-input bg-card">
        <button
          type="button"
          onClick={() => onChange(quantity - 1)}
          disabled={quantity <= 1}
          aria-label="Decrease quantity"
          className={stepButtonStyle}
        >
          <MinusIcon aria-hidden="true" className="size-4" />
        </button>
        <input
          id="quantity"
          type="number"
          name="quantity"
          min={1}
          max={maxQuantity}
          value={quantity}
          onChange={handleInput}
          className="h-11 w-12 [appearance:textfield] bg-transparent text-center text-base font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => onChange(quantity + 1)}
          disabled={quantity >= maxQuantity}
          aria-label="Increase quantity"
          className={stepButtonStyle}
        >
          <PlusIcon aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}

type BuyBoxProps = {
  productId: string
  stock: number
  options: ProductOption[]
  selectedValues: Record<string, string>
  onSelect: (optionName: string, value: string) => void
}

function BuyBox({
  productId,
  stock,
  options,
  selectedValues,
  onSelect,
}: BuyBoxProps) {
  const fetcher = useFetcher<typeof cartAction>()
  const [quantity, setQuantity] = useState(1)
  const isInStock = stock > 0
  const shownQuantity = Math.min(quantity, Math.max(stock, 1))
  const submittingIntent = fetcher.formData?.get("intent")
  const isAdding = fetcher.state !== "idle" && submittingIntent === "add"
  const isBuying = fetcher.state !== "idle" && submittingIntent === "buy-now"
  const wasAdded = fetcher.state === "idle" && fetcher.data?.error === null
  const errorMessage = fetcher.data?.error

  let addLabel = "Add to cart"
  if (isAdding) {
    addLabel = "Adding…"
  } else if (wasAdded) {
    addLabel = "Added to cart"
  }

  return (
    <div className="flex flex-col gap-6">
      <fetcher.Form
        id="buy-form"
        method="post"
        action="/cart"
        className="flex flex-col gap-6"
      >
        <input type="hidden" name="productId" value={productId} />
        {options.map((option) => (
          <OptionPicker
            key={option.name}
            option={option}
            selectedValue={selectedValues[option.name]}
            onSelect={onSelect}
          />
        ))}

        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          {isInStock && (
            <QuantityPicker
              quantity={shownQuantity}
              maxQuantity={stock}
              onChange={setQuantity}
            />
          )}
          <StockStatus stock={stock} />
        </div>
      </fetcher.Form>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="submit"
          form="buy-form"
          name="intent"
          value="add"
          disabled={!isInStock || isAdding || isBuying}
          className={cn(buttonSizeStyle, "h-12 w-full text-base sm:flex-1")}
        >
          {wasAdded ? (
            <CheckIcon aria-hidden="true" />
          ) : (
            <ShoppingBagIcon aria-hidden="true" />
          )}
          {isInStock ? addLabel : "Out of stock"}
        </Button>
        <Button
          type="submit"
          form="buy-form"
          name="intent"
          value="buy-now"
          variant="outline"
          disabled={!isInStock || isAdding || isBuying}
          className={cn(buttonSizeStyle, "h-12 w-full text-base sm:flex-1")}
        >
          {isBuying ? "Going to checkout…" : "Buy now"}
        </Button>
      </div>

      <p role="status" className="text-sm text-destructive empty:hidden">
        {errorMessage}
      </p>
    </div>
  )
}

type VendorCardProps = {
  vendor: {
    name: string
    slug: string
    description: string
    location: string
    rating: number
    joinedOn: string
    productCount: number
  }
}

function VendorCard({ vendor }: VendorCardProps) {
  const productWord = vendor.productCount === 1 ? "product" : "products"

  return (
    <section aria-labelledby="vendor-heading" className="border-t pt-4">
      <h2 id="vendor-heading" className="text-lg font-semibold">
        Sold by {vendor.name}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{vendor.description}</p>
      <dl className="mt-4">
        <ReceiptRow
          label="Rating"
          value={
            <span className="inline-flex items-center gap-1">
              <StarIcon
                aria-hidden="true"
                className="size-4 fill-accent text-accent"
              />
              {vendor.rating.toFixed(1)}
            </span>
          }
        />
        <ReceiptRow
          label="Location"
          value={
            <span className="inline-flex items-center gap-1">
              <MapPinIcon aria-hidden="true" className="size-4" />
              {vendor.location}
            </span>
          }
        />
        <ReceiptRow label="Selling since" value={formatDate(vendor.joinedOn)} />
        <ReceiptRow
          label="Products"
          value={`${vendor.productCount} ${productWord}`}
        />
      </dl>
      <Link
        to={`/store/${vendor.slug}`}
        className={cn(
          buttonVariants({ variant: "outline" }),
          buttonSizeStyle,
          "mt-5 w-full"
        )}
      >
        Visit shop
      </Link>
    </section>
  )
}

function getSavingPercent(price: number, oldPrice: number | null) {
  if (!oldPrice || oldPrice <= price) {
    return 0
  }
  return Math.round(((oldPrice - price) / oldPrice) * 100)
}

function getSelectedValues(
  options: ProductOption[],
  chosenValues: Record<string, string>
) {
  const selectedValues: Record<string, string> = {}
  for (const option of options) {
    const chosenValue = chosenValues[option.name]
    if (option.values.includes(chosenValue)) {
      selectedValues[option.name] = chosenValue
    } else {
      selectedValues[option.name] = option.values[0]
    }
  }
  return selectedValues
}

export default function ProductDetails({ loaderData }: Route.ComponentProps) {
  const { product, category, vendor, relatedProducts } = loaderData
  const reviewWord = product.reviewCount === 1 ? "review" : "reviews"
  const [chosenValues, setChosenValues] = useState<Record<string, string>>({})

  const selectedValues = getSelectedValues(product.options, chosenValues)
  const selectedVariantName = product.options
    .map((option) => selectedValues[option.name])
    .join(" / ")
  const selectedVariant = product.variants.find(
    (variant) => variant.name === selectedVariantName
  )

  let price = product.price
  let stock = product.stock
  if (selectedVariant) {
    price = selectedVariant.price
    stock = selectedVariant.stock
  }
  const savingPercent = getSavingPercent(price, product.oldPrice)

  function handleSelect(optionName: string, value: string) {
    setChosenValues({ ...selectedValues, [optionName]: value })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to={`/category/${category.slug}`} />}>
              {category.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{product.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mt-4 grid gap-8 md:mt-6 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="flex flex-col gap-6">
          <div>
            <Link
              to={`/category/${category.slug}`}
              className="text-sm font-medium text-primary underline-offset-4 pointer-fine:hover:underline"
            >
              {category.name}
            </Link>
            <div className="mt-1 flex items-start justify-between gap-4">
              <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
                {product.name}
              </h1>
              <WishlistButton
                productId={product.id}
                productName={product.name}
                className="shrink-0"
              />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
              <StarIcon
                aria-hidden="true"
                className="size-4 fill-accent text-accent"
              />
              <span className="font-medium text-foreground">
                {product.rating.toFixed(1)}
              </span>
              <span className="sr-only">out of 5</span>
              <span>
                ({product.reviewCount} {reviewWord})
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Price
              price={price}
              oldPrice={savingPercent > 0 ? product.oldPrice : null}
              size="large"
            />
            {savingPercent > 0 && (
              <span className="rounded-sm bg-accent px-2 py-1 text-sm font-semibold text-accent-foreground tabular-nums">
                {savingPercent}% off
              </span>
            )}
          </div>

          <p className="max-w-prose text-base leading-relaxed">
            {product.description}
          </p>

          <BuyBox
            productId={product.id}
            stock={stock}
            options={product.options}
            selectedValues={selectedValues}
            onSelect={handleSelect}
          />

          <VendorCard vendor={vendor} />
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-14 md:mt-20">
          <h2
            id="related-heading"
            className="mb-5 text-2xl font-semibold tracking-tight md:mb-6"
          >
            You might also like
          </h2>
          <div className={cn(productGridStyle, "lg:grid-cols-4")}>
            {relatedProducts.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Product not found" : "We couldn't load this product"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "It may have been removed by the shop, or the link is wrong."
          : "Please refresh the page or try again later."}
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Browse all products
      </Link>
    </div>
  )
}
