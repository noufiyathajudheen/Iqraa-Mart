export type PagedList<Item> = {
  count: number
  next: string | null
  previous: string | null
  results: Item[]
}

export type ApiUser = {
  id: string
  email: string
  full_name: string
  phone_number?: string
  role?: string
}

export type ApiAuthResponse = {
  message: string
  user: ApiUser
}

export type ApiMessageResponse = {
  message?: string
  detail?: string
}

export type ApiProfile = {
  id: string
  email: string
  full_name: string
  phone_number: string | null
  date_joined: string
}

export type ApiAddress = {
  id: string
  recipient_name: string
  phone_number: string
  label: string
  address_line1: string
  address_line2: string
  city: string
  state: string
  postal_code: string
  country: string
  is_default: boolean
}

export type AddressInput = Omit<ApiAddress, "id">

export type ApiSubcategory = {
  name: string
  slug: string
  product_count: number
  deal_count: number
}

export type ApiCategory = {
  id: string
  name: string
  slug: string
  description: string
  image?: string | null
  product_count: number
  deal_count: number
  subcategories?: ApiSubcategory[]
}

export type ApiBrand = {
  id: string
  name: string
  slug: string
  logo: string | null
}

export type ApiSellerRef = {
  store_name: string
  store_slug: string
}

export type ApiSeller = {
  store_name: string
  store_slug: string
  description: string
  location: string
  rating: number | null
  joined_at: string
  product_count: number
  logo?: string | null
  banner?: string | null
  preview_images?: string[]
}

export type ApiCategoryRef = {
  name: string
  slug: string
}

export type ApiProductSummary = {
  id: string
  name: string
  slug: string
  primary_image: string | null
  min_price: string
  max_price: string
  compare_at_price: string | null
  discount_percent: number
  has_stock: boolean
  has_options: boolean
  rating: number | null
  review_count: number
  sold_count: number
  is_featured: boolean
  created_at: string
  category: ApiCategoryRef | null
  brand?: string | null
  seller: ApiSellerRef
}

export type ApiFacet = {
  slug: string
  name: string
  count: number
}

export type ApiProductPage = PagedList<ApiProductSummary> & {
  facets?: {
    categories: ApiFacet[]
    sellers: ApiFacet[]
  }
}

export type ApiProductImage = {
  image: string
  alt_text: string
  is_primary: boolean
}

export type ApiProductOption = {
  name: string
  values: string[]
}

export type ApiVariant = {
  id: string
  sku: string
  attributes: Record<string, string>
  price: string
  compare_at_price: string | null
  stock_quantity: number
}

export type ApiProductDetail = {
  id: string
  name: string
  slug: string
  description: string
  rating: number | null
  review_count: number
  created_at: string
  category: ApiCategoryRef | null
  brand?: string | null
  highlights?: string[]
  specifications?: Record<string, string>
  manufacturer_details?: Record<string, string>
  seller: ApiSeller
  images: ApiProductImage[]
  options: ApiProductOption[]
  variants: ApiVariant[]
}

export type ApiReview = {
  id: string
  customer_name: string
  rating: number
  title: string
  comment: string
  is_verified_purchase?: boolean
  created_at: string
}

export type ApiReviewList = PagedList<ApiReview>

export type ReviewInput = {
  rating: number
  title: string
  comment: string
}

export type ApiCoupon = {
  code: string
  description: string
  discount_type: string
  discount_value: string
  max_discount?: string | null
}

export type ApiWishlistItem = {
  id: string
  product_id: string
  product_name: string
  product_slug: string
  image: string | null
  min_price: string
  max_price: string
  compare_at_price: string | null
  has_stock: boolean
  rating: number | null
  review_count: number
}

export type ApiCartItem = {
  variant_id: string
  product_name: string
  product_slug: string
  variant_label: string
  image: string | null
  seller_name: string
  seller_slug: string
  unit_price: string
  compare_at_price: string | null
  quantity: number
  stock_quantity: number
  line_total: string
}

export type ApiCartCoupon = {
  code: string
  description: string
  discount: string
  warning: string | null
}

export type ApiCart = {
  items: ApiCartItem[]
  total_items: number
  subtotal: string
  coupon: ApiCartCoupon | null
  delivery_fee: string
  grand_total: string
  has_stock_problem: boolean
}

export type DeliveryMethod = "STANDARD" | "EXPRESS"

export type ApiDeliveryOption = {
  id: DeliveryMethod
  name: string
  description: string
  fee: string
  is_free: boolean
}

export type ApiCouponResult = {
  is_valid: boolean
  coupon_code: string
  discount_amount: string
  subtotal: string
  delivery_fee: string
  grand_total: string
  message: string
}

export type ApiCheckoutSummary = {
  is_valid: boolean
  is_ready_for_checkout: boolean
  subtotal: string
  discount_amount: string
  coupon_code: string | null
  delivery_method: DeliveryMethod
  delivery_fee: string
  grand_total: string
  errors: string[]
}

export type PaymentMethod = "ONLINE_RAZORPAY" | "COD"

export type ApiOrderCreated = {
  message: string
  order_reference: string
  status: string
  payment_status: string
  grand_total: string
}

export type ApiOrderSummary = {
  order_reference: string
  created_at: string
  status: string
  payment_status: string
  grand_total: string
  item_count: number
  item_names: string[]
  preview_images: string[]
}

export type ApiOrderItem = {
  id: string
  product_name: string
  product_slug: string
  variant_label: string
  variant_sku?: string
  image: string | null
  unit_price: string
  quantity: number
  line_total: string
}

export type ApiSellerOrder = {
  seller_name: string
  items: ApiOrderItem[]
}

export type ApiTrackingStep = {
  label: string
  completed_at: string | null
  completed: boolean
}

export type ApiShippingAddress = {
  full_name: string
  phone_number: string
  address_line1: string
  address_line2?: string
  city: string
  state: string
  postal_code: string
  country: string
}

export type ApiOrderRequest = {
  type?: string
  status?: string
  reason?: string
  details?: string
  created_at?: string
}

export type ApiOrder = {
  order_reference: string
  created_at: string
  status: string
  payment_status: string
  payment_method: PaymentMethod
  delivery_method: DeliveryMethod
  estimated_delivery: string | null
  shipping_address: ApiShippingAddress
  seller_orders: ApiSellerOrder[]
  subtotal: string
  delivery_fee: string
  coupon_code: string | null
  discount: string
  grand_total: string
  courier: string | null
  tracking_number: string | null
  tracking_steps: ApiTrackingStep[]
  can_cancel: boolean
  can_return: boolean
  request: ApiOrderRequest | null
  customer_notes?: string
}

export type ApiOrderCancelled = {
  message: string
  order_reference: string
  status: string
}

export type ApiReturnCreated = {
  message: string
  order_reference: string
  status: string
  return_requests: {
    return_reference: string
    status: string
    seller_name: string
  }[]
}

export type ApiRazorpayOrder = {
  razorpay_order_id: string
  amount: number
  currency: string
  key_id: string
}

export type RazorpayVerifyInput = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

export type ApiPaymentVerified = {
  status: string
  order_reference: string
  message: string
}
