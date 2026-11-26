export type UserRole = "customer" | "vendor" | "admin"

export type User = {
  id: string
  name: string
  email: string
  role: UserRole
  vendorId: string | null
}

export type UserStatus = "active" | "suspended"

export type PlatformUser = {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
  vendorId: string | null
  joinedOn: string
}

export type Category = {
  id: string
  slug: string
  name: string
  description: string
}

export type VendorStatus = "active" | "pending" | "suspended" | "rejected"

export type Vendor = {
  id: string
  slug: string
  name: string
  description: string
  ownerId: string
  ownerName: string
  email: string
  location: string
  status: VendorStatus
  commissionRate: number
  rating: number
  joinedOn: string
}

export type StoreProfile = {
  name: string
  description: string
  email: string
  location: string
  logoUrl: string
  bannerUrl: string
}

export type VendorSettings = {
  notifyNewOrders: boolean
  notifyLowStock: boolean
  notifyReviews: boolean
  handlingDays: string
  accountHolder: string
  bankName: string
  accountNumber: string
  ifscCode: string
}

export type ProductOption = {
  name: string
  values: string[]
}

export type ProductVariant = {
  name: string
  price: number
  stock: number
}

export type ProductStatus = "approved" | "pending" | "rejected"

export type Product = {
  id: string
  slug: string
  name: string
  description: string
  imageUrl: string
  extraImageUrls: string[]
  options: ProductOption[]
  variants: ProductVariant[]
  isFeatured: boolean
  price: number
  oldPrice: number | null
  categorySlug: string
  vendorId: string
  stock: number
  rating: number
  reviewCount: number
  soldCount: number
  addedOn: string
  status: ProductStatus
}

export type Customer = {
  id: string
  name: string
  email: string
  phone: string
  joinedOn: string
}

export type ProfileDetails = {
  name: string
  email: string
  phone: string
}

export type Address = {
  id: string
  customerId: string
  label: string
  fullName: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}

export type Review = {
  id: string
  productId: string
  customerId: string
  customerName: string
  rating: number
  title: string
  comment: string
  createdOn: string
}

export type CartItem = {
  productId: string
  variant: string
  quantity: number
}

export type OrderStatus =
  "pending" | "processing" | "shipped" | "delivered" | "cancelled"

export type PaymentStatus = "paid" | "pending" | "refunded" | "failed"

export type OrderItem = {
  productId: string
  productName: string
  vendorId: string
  price: number
  quantity: number
}

export type TrackingStep = {
  label: string
  description: string
  completedOn: string | null
}

export type Order = {
  id: string
  customerId: string
  addressId: string
  placedOn: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: string
  items: OrderItem[]
  subtotal: number
  shippingFee: number
  discount: number
  total: number
  couponCode: string | null
  courier: string | null
  trackingNumber: string | null
  trackingSteps: TrackingStep[]
}

export type OrderRequestType = "cancel" | "return"

export type OrderRequest = {
  id: string
  orderId: string
  type: OrderRequestType
  reason: string
  details: string
  productIds: string[]
  submittedOn: string
}

export type CouponType = "percent" | "fixed"

export type Coupon = {
  code: string
  description: string
  type: CouponType
  value: number
  minOrderTotal: number
  expiresOn: string
  isActive: boolean
}

export type VendorStats = {
  vendorId: string
  totalSales: number
  orderCount: number
  productCount: number
  averageRating: number
  pendingPayout: number
}

export type AdminStats = {
  totalSales: number
  commissionEarned: number
  orderCount: number
  customerCount: number
  vendorCount: number
  pendingVendorCount: number
}

export type MonthlySales = {
  month: string
  sales: number
  orders: number
}

export type VendorMonthlySales = MonthlySales & {
  vendorId: string
}

export type CategorySales = {
  categorySlug: string
  sales: number
}

export type CategoryMonthlySales = CategorySales & {
  month: string
}

export type Commission = {
  id: string
  orderId: string
  vendorId: string
  saleAmount: number
  rate: number
  amount: number
  createdOn: string
}

export type RefundStatus = "requested" | "approved" | "declined" | "refunded"

export type RefundType = "return" | "cancellation"

export type Refund = {
  id: string
  orderId: string
  customerId: string
  type: RefundType
  reason: string
  amount: number
  method: string
  status: RefundStatus
  requestedOn: string
  resolvedOn: string | null
}

export type PayoutStatus = "paid" | "processing" | "pending"

export type Payout = {
  id: string
  vendorId: string
  periodStart: string
  periodEnd: string
  amount: number
  status: PayoutStatus
  method: string
  reference: string | null
  paidOn: string | null
}

export type ShippingAddress = {
  fullName: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
}

export type CheckoutOption = {
  id: string
  name: string
  description: string
}

export type DemoPaymentStatus =
  "awaiting" | "paid" | "pending" | "failed" | "cash-on-delivery"

export type DemoOrder = {
  id: string
  placedOn: string
  items: CartItem[]
  address: ShippingAddress
  deliveryMethod: string
  paymentMethod: string
  couponCode: string | null
  subtotal: number
  deliveryFee: number
  discount: number
  total: number
  paymentStatus: DemoPaymentStatus
}

export type BannerPlacement = "homepage" | "announcement"

export type BannerStatus = "live" | "scheduled" | "ended" | "off"

export type Banner = {
  id: string
  name: string
  placement: BannerPlacement
  headline: string
  message: string
  buttonLabel: string
  linkTo: string
  imageUrl: string
  startsOn: string
  endsOn: string
  isActive: boolean
}

export type PlatformSettings = {
  marketplaceName: string
  supportEmail: string
  supportPhone: string
  freeShippingMinimum: number
  standardShippingFee: number
  returnWindowDays: number
  reviewNewProducts: boolean
  reviewNewShops: boolean
  acceptShopApplications: boolean
}

export type NotificationType =
  "shop" | "product" | "order" | "refund" | "payout" | "system"

export type AdminNotification = {
  id: string
  type: NotificationType
  title: string
  message: string
  linkTo: string
  createdAt: string
  isRead: boolean
}
