import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  MinusIcon,
  PackageCheckIcon,
  PlusIcon,
  ShoppingBagIcon,
  TruckIcon,
} from "lucide-react"
import { useState } from "react"
import {
  data,
  isRouteErrorResponse,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router"

import { Price } from "~/components/shared/price"
import { ProductCard } from "~/components/shared/product-card"
import { Rating } from "~/components/shared/rating"
import { ProductReviews } from "~/components/shared/product-reviews"
import { SummaryRow } from "~/components/shared/summary"
import { SellerAvatar } from "~/components/shared/seller-avatar"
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
import { toast } from "~/components/ui/toast"
import { addCartItem } from "~/lib/api/cart"
import { deliveryOptionListQuery } from "~/lib/api/checkout"
import {
  getProduct,
  getRelatedProducts,
  productQuery,
  toProductCardData,
} from "~/lib/api/catalog"
import { getErrorMessage, isNotFoundError, toNumber } from "~/lib/api/client"
import type {
  ApiProductDetail,
  ApiProductImage,
  ApiProductOption,
  ApiProductSummary,
  ApiSeller,
  ApiVariant,
} from "~/lib/api/types"
import {
  buttonSizeStyle,
  productGridStyle,
  productPhotoStyle,
} from "~/lib/styles"
import { cn, getSavingPercent, toDisplayName } from "~/lib/utils"
import { useAppSelector } from "~/store/store"
import type { Route } from "./+types/product-details"

const lowStockLimit = 10

async function loadProduct(slug: string) {
  try {
    return await getProduct(slug)
  } catch (error) {
    if (isNotFoundError(error)) {
      throw data("Product not found", { status: 404 })
    }
    throw error
  }
}

async function loadRelatedProducts(slug: string) {
  try {
    return await getRelatedProducts(slug)
  } catch {
    const emptyList: ApiProductSummary[] = []
    return emptyList
  }
}

export async function loader({ params }: Route.LoaderArgs) {
  const product = await loadProduct(params.slug)
  const relatedProducts = await loadRelatedProducts(product.slug)
  return { product, relatedProducts }
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Product not found | Iqraa Mart" }]
  }
  return [
    { title: `${toDisplayName(loaderData.product.name)} | Iqraa Mart` },
    { name: "description", content: loaderData.product.description },
  ]
}

function getAttributes(variant: ApiVariant) {
  return variant.attributes ?? {}
}

function isVariantInStock(variant: ApiVariant) {
  return variant.stock_quantity > 0
}

function getOptions(product: ApiProductDetail) {
  if (product.options && product.options.length > 0) {
    return product.options
  }
  const optionList: ApiProductOption[] = []
  for (const variant of product.variants) {
    for (const [name, value] of Object.entries(getAttributes(variant))) {
      let option = optionList.find((item) => item.name === name)
      if (!option) {
        option = { name, values: [] }
        optionList.push(option)
      }
      if (!option.values.includes(value)) {
        option.values.push(value)
      }
    }
  }
  return optionList
}

function findVariant(
  variantList: ApiVariant[],
  selectedValues: Record<string, string>
) {
  return variantList.find((variant) =>
    Object.entries(getAttributes(variant)).every(
      ([name, value]) => selectedValues[name] === value
    )
  )
}

function getStartingValues(variantList: ApiVariant[], chosenId: string) {
  const chosenVariant = variantList.find((variant) => variant.id === chosenId)
  const firstInStock = variantList.find(isVariantInStock)
  const startingVariant = chosenVariant ?? firstInStock ?? variantList[0]
  if (!startingVariant) {
    return {}
  }
  return { ...getAttributes(startingVariant) }
}

function sortImages(imageList: ApiProductImage[]) {
  const primaryList = imageList.filter((image) => image.is_primary)
  const otherList = imageList.filter((image) => !image.is_primary)
  return [...primaryList, ...otherList]
}

function findVariantImageIndex(
  imageList: ApiProductImage[],
  productName: string,
  selectedValues: Record<string, string>
) {
  const prefix = `${productName} - `.toLowerCase()
  const valueList = Object.values(selectedValues).map((value) =>
    value.toLowerCase()
  )
  return imageList.findIndex((image) => {
    const altText = image.alt_text.toLowerCase()
    if (!altText.startsWith(prefix)) {
      return false
    }
    const imageValues = altText.slice(prefix.length).split(" / ")
    return imageValues.every((value) => valueList.includes(value))
  })
}

type ProductGalleryProps = {
  imageList: ApiProductImage[]
  productName: string
  currentIndex: number
  onChange: (index: number) => void
}

function ProductGallery({
  imageList,
  productName,
  currentIndex,
  onChange,
}: ProductGalleryProps) {
  const hasManyImages = imageList.length > 1

  if (imageList.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
        No photos yet
      </div>
    )
  }

  const currentImage = imageList[currentIndex] ?? imageList[0]

  function showPreviousImage() {
    onChange((currentIndex - 1 + imageList.length) % imageList.length)
  }

  function showNextImage() {
    onChange((currentIndex + 1) % imageList.length)
  }

  const arrowStyle =
    "absolute bottom-3 flex size-11 cursor-pointer items-center justify-center rounded-full bg-card text-card-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-fine:hover:bg-secondary"

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", "md:gap-4")}>
      <div className="relative isolate aspect-square overflow-hidden rounded-xl bg-muted">
        <img
          src={currentImage.image}
          alt={currentImage.alt_text || productName}
          fetchPriority="high"
          className={productPhotoStyle}
        />
        {hasManyImages && (
          <>
            <button
              type="button"
              onClick={showPreviousImage}
              aria-label="Previous photo"
              className={cn(arrowStyle, "right-16")}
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
        <div className="-m-1 flex [scrollbar-width:none] gap-3 overflow-x-auto p-1">
          {imageList.map((image, index) => (
            <button
              key={image.image}
              type="button"
              onClick={() => onChange(index)}
              aria-label={`Show photo ${index + 1} of ${imageList.length}`}
              aria-pressed={index === currentIndex}
              className="isolate aspect-square w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:inset-ring-2 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground md:w-24"
            >
              <img src={image.image} alt="" className={productPhotoStyle} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function StockStatus({ variant }: { variant: ApiVariant | undefined }) {
  if (!variant) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-destructive">
        <CircleAlertIcon aria-hidden="true" className="size-4" />
        This combination isn't available
      </p>
    )
  }

  if (!isVariantInStock(variant)) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-destructive">
        <CircleAlertIcon aria-hidden="true" className="size-4" />
        Out of stock
      </p>
    )
  }

  if (variant.stock_quantity <= lowStockLimit) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium">
        <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
        Only {variant.stock_quantity} left in stock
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
  option: ApiProductOption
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
            <span className="flex h-12 min-w-16 items-center justify-center rounded-full border border-input bg-card px-5 text-sm font-medium transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring pointer-fine:hover:border-foreground/40 pointer-fine:peer-checked:hover:border-foreground">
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
    "flex size-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40 pointer-fine:hover:bg-muted"

  return (
    <div>
      <label htmlFor="quantity" className="mb-2 block text-sm font-medium">
        Quantity
      </label>
      <div className="inline-flex items-center rounded-full border border-input bg-card">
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
  productSlug: string
  productName: string
  variant: ApiVariant | undefined
}

function readQuantity(searchParams: URLSearchParams) {
  const quantity = Number(searchParams.get("quantity") ?? 1)
  if (!Number.isInteger(quantity) || quantity < 1) {
    return 1
  }
  return quantity
}

function BuyBox({ productSlug, productName, variant }: BuyBoxProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAppSelector((state) => state.auth.user)
  const [searchParams] = useSearchParams()
  const [quantity, setQuantity] = useState(() => readQuantity(searchParams))
  const [isBuyingNow, setIsBuyingNow] = useState(false)

  const stock = variant ? variant.stock_quantity : 0
  const isInStock = variant !== undefined && isVariantInStock(variant)
  const shownQuantity = Math.min(quantity, Math.max(stock, 1))

  const addMutation = useMutation({
    mutationFn: (variantId: string) => addCartItem(variantId, shownQuantity),
    onSuccess(_cart, variantId) {
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      if (isBuyingNow) {
        navigate("/checkout", { state: { buyNowVariantId: variantId } })
        return
      }
      toast.add({
        title: "Added to cart",
        description: productName,
        type: "success",
      })
    },
    onError(error) {
      toast.add({ title: getErrorMessage(error), type: "error" })
    },
  })

  function handleAdd(buyNow: boolean) {
    if (!variant) {
      return
    }
    if (!user) {
      const redirectTo = `/product/${productSlug}?variant=${variant.id}&quantity=${shownQuantity}`
      navigate(`/login?redirectTo=${encodeURIComponent(redirectTo)}`)
      return
    }
    setIsBuyingNow(buyNow)
    addMutation.mutate(variant.id)
  }

  const isAdding = addMutation.isPending && !isBuyingNow
  const isBuying = addMutation.isPending && isBuyingNow
  const wasAdded =
    addMutation.isSuccess &&
    !isBuyingNow &&
    variant !== undefined &&
    addMutation.variables === variant.id

  let addLabel = "Add to cart"
  if (isAdding) {
    addLabel = "Adding…"
  } else if (wasAdded) {
    addLabel = "Added to cart"
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        {isInStock && (
          <QuantityPicker
            quantity={shownQuantity}
            maxQuantity={stock}
            onChange={setQuantity}
          />
        )}
        <StockStatus variant={variant} />
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="button"
          onClick={() => handleAdd(false)}
          disabled={!isInStock || addMutation.isPending}
          className={cn(buttonSizeStyle, "h-14 w-full text-base")}
        >
          {wasAdded ? (
            <CheckIcon aria-hidden="true" />
          ) : (
            <ShoppingBagIcon aria-hidden="true" />
          )}
          {isInStock ? addLabel : "Out of stock"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => handleAdd(true)}
          disabled={!isInStock || addMutation.isPending}
          className={cn(buttonSizeStyle, "h-14 w-full text-base")}
        >
          {isBuying ? "Going to checkout…" : "Buy now"}
        </Button>
      </div>

      {!user && (
        <p className="text-sm text-muted-foreground">
          You'll be asked to sign in before adding items to your cart.
        </p>
      )}
    </div>
  )
}

function DeliveryInfo() {
  const optionResult = useQuery(deliveryOptionListQuery)

  if (!optionResult.data || optionResult.data.length === 0) {
    return null
  }

  return (
    <ul className="flex flex-col gap-2 border-t pt-5 text-sm">
      {optionResult.data.map((option) => (
        <li key={option.id} className="flex items-center gap-3">
          <TruckIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <span className="font-medium">{option.name}</span>
          <span className="text-muted-foreground">{option.description}</span>
        </li>
      ))}
    </ul>
  )
}

type ProductFactsProps = {
  product: ApiProductDetail
  sku: string
}

function ProductFacts({ product, sku }: ProductFactsProps) {
  const highlightList = product.highlights ?? []
  const detailList = [
    ...Object.entries(product.specifications ?? {}),
    ...Object.entries(product.manufacturer_details ?? {}),
  ]
  if (product.brand) {
    detailList.unshift(["brand", product.brand])
  }
  if (sku) {
    detailList.push(["SKU", sku])
  }

  return (
    <section
      aria-labelledby="about-heading"
      className="mt-16 border-t pt-12 md:mt-28 md:pt-20"
    >
      <h2
        id="about-heading"
        className="text-3xl font-semibold tracking-tight md:text-4xl"
      >
        About this product
      </h2>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-20">
        <div>
          {product.description && (
            <p className="max-w-prose text-base leading-relaxed whitespace-pre-line">
              {toDisplayName(product.description)}
            </p>
          )}
          {highlightList.length > 0 && (
            <ul className="mt-6 flex flex-col gap-3">
              {highlightList.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-3 text-base"
                >
                  <CheckIcon
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-primary"
                  />
                  {highlight}
                </li>
              ))}
            </ul>
          )}
        </div>
        {detailList.length > 0 && (
          <div>
            <h3 className="text-base font-semibold">Specifications</h3>
            <dl className="mt-3">
              {detailList.map(([label, value]) => (
                <SummaryRow
                  key={label}
                  label={toDisplayName(label.replaceAll("_", " "))}
                  value={toDisplayName(String(value))}
                />
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  )
}

function SellerLine({ seller }: { seller: ApiSeller }) {
  const productWord = seller.product_count === 1 ? "product" : "products"

  return (
    <section
      aria-label="Sold by"
      className="group relative flex items-center gap-4 rounded-xl bg-muted p-4 outline-offset-4 outline-ring has-[a:focus-visible]:outline-2"
    >
      <SellerAvatar
        storeName={seller.store_name}
        logo={seller.logo ?? null}
        className="size-12"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">
          <span className="text-muted-foreground">Sold by </span>
          <Link
            to={`/shops/${seller.store_slug}`}
            className="font-semibold underline-offset-4 outline-none after:absolute after:inset-0 pointer-fine:group-hover:underline"
          >
            {seller.store_name}
          </Link>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {seller.rating !== null && seller.rating > 0 && (
            <Rating rating={seller.rating} />
          )}
          <span className="tabular-nums">
            {seller.product_count} {productWord}
          </span>
          {seller.location && <span>{seller.location}</span>}
        </div>
      </div>
      <ChevronRightIcon
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground"
      />
    </section>
  )
}

function ProductView({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const productResult = useQuery({
    ...productQuery(loaderData.product.slug),
    initialData: loaderData.product,
  })
  const product = productResult.data
  const [searchParams] = useSearchParams()
  const chosenId = searchParams.get("variant") ?? ""
  const [selectedValues, setSelectedValues] = useState(() =>
    getStartingValues(loaderData.product.variants, chosenId)
  )
  const [photoIndex, setPhotoIndex] = useState(() => {
    const images = sortImages(loaderData.product.images)
    const startingValues = getStartingValues(
      loaderData.product.variants,
      chosenId
    )
    const variantIndex = findVariantImageIndex(
      images,
      loaderData.product.name,
      startingValues
    )
    return Math.max(variantIndex, 0)
  })

  const optionList = getOptions(product)
  const selectedVariant = findVariant(product.variants, selectedValues)
  const imageList = sortImages(product.images)
  const category = product.category ?? { name: "", slug: "" }
  const reviewCount = product.review_count ?? 0
  const productName = toDisplayName(product.name)

  let price = 0
  let oldPrice = 0
  if (selectedVariant) {
    price = toNumber(selectedVariant.price)
    oldPrice = toNumber(selectedVariant.compare_at_price)
  }
  const savingPercent = getSavingPercent(price, oldPrice)

  function handleSelect(optionName: string, value: string) {
    const nextValues = { ...selectedValues, [optionName]: value }
    setSelectedValues(nextValues)
    const variantIndex = findVariantImageIndex(
      imageList,
      product.name,
      nextValues
    )
    if (variantIndex >= 0) {
      setPhotoIndex(variantIndex)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {category.slug && (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink
                  render={<Link to={`/category/${category.slug}`} />}
                >
                  {category.name}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          )}
          <BreadcrumbItem>
            <BreadcrumbPage>{productName}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mt-4 grid gap-8 md:mt-6 lg:grid-cols-[1.35fr_1fr] lg:gap-16 xl:gap-20">
        <ProductGallery
          imageList={imageList}
          productName={productName}
          currentIndex={photoIndex}
          onChange={setPhotoIndex}
        />

        <div className="flex flex-col gap-7 lg:sticky lg:top-24 lg:self-start">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
                {productName}
              </h1>
              <WishlistButton
                productId={product.id}
                productName={productName}
                className="shrink-0"
              />
            </div>
            {reviewCount > 0 && (
              <a
                href="#reviews-heading"
                className="mt-2 inline-flex rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Rating
                  rating={product.rating ?? 0}
                  reviewCount={reviewCount}
                  className="text-sm"
                />
              </a>
            )}
            {selectedVariant && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Price
                  price={price}
                  oldPrice={savingPercent > 0 ? oldPrice : null}
                  size="large"
                />
                {savingPercent > 0 && (
                  <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground tabular-nums">
                    {savingPercent}% off
                  </span>
                )}
              </div>
            )}
          </div>

          {optionList.map((option) => (
            <OptionPicker
              key={option.name}
              option={option}
              selectedValue={selectedValues[option.name] ?? ""}
              onSelect={handleSelect}
            />
          ))}

          <BuyBox
            productSlug={product.slug}
            productName={productName}
            variant={selectedVariant}
          />
          <DeliveryInfo />
          <SellerLine seller={product.seller} />
        </div>
      </div>

      <ProductFacts
        product={product}
        sku={selectedVariant ? selectedVariant.sku : ""}
      />

      <ProductReviews
        productSlug={product.slug}
        averageRating={product.rating ?? 0}
      />

      {loaderData.relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="mt-16 border-t pt-12 md:mt-28 md:pt-20"
        >
          <h2
            id="related-heading"
            className="mb-5 text-2xl font-semibold tracking-tight md:mb-7 md:text-3xl"
          >
            You may also like
          </h2>
          <div className={cn(productGridStyle, "lg:grid-cols-4")}>
            {loaderData.relatedProducts.map((relatedProduct) => (
              <ProductCard
                key={relatedProduct.id}
                product={toProductCardData(relatedProduct)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default function ProductDetails({ loaderData }: Route.ComponentProps) {
  return <ProductView key={loaderData.product.slug} loaderData={loaderData} />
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
