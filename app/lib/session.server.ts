import {
  createCookieSessionStorage,
  data,
  redirect,
  type Session,
} from "react-router"

import { addressList } from "~/lib/mock-data/customers"
import { findProductById } from "~/lib/mock-data/products"
import { findDemoUserByRole } from "~/lib/mock-data/users"
import { vendorList } from "~/lib/mock-data/vendors"
import type {
  Address,
  CartItem,
  DemoOrder,
  OrderRequest,
  ProfileDetails,
  ShippingAddress,
  StoreProfile,
  VendorSettings,
  UserRole,
} from "~/lib/types"
import { formatPrice } from "~/lib/utils"
import { getVariantPrice } from "~/lib/variants"

type ShopperSessionData = {
  cartItems: CartItem[]
  wishlistIds: string[]
  demoRole: UserRole
  couponCode: string
  checkoutAddress: ShippingAddress
  checkoutAddressId: string
  deliveryMethod: string
  paymentMethod: string
  demoOrder: DemoOrder
  profileDetails: ProfileDetails
  savedAddresses: Address[]
  orderRequests: OrderRequest[]
  storeProfile: StoreProfile
  vendorSettings: VendorSettings
}

type ShopperSession = Session<ShopperSessionData>

const thirtyDaysInSeconds = 60 * 60 * 24 * 30

const sessionStorage = createCookieSessionStorage<ShopperSessionData>({
  cookie: {
    name: "__shopper",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: thirtyDaysInSeconds,
    secrets: [process.env.SESSION_SECRET ?? "dev-session-secret"],
    secure: process.env.NODE_ENV === "production",
  },
})

export function getShopperSession(request: Request) {
  return sessionStorage.getSession(request.headers.get("Cookie"))
}

export function commitShopperSession(session: ShopperSession) {
  return sessionStorage.commitSession(session)
}

export function getCartItems(session: ShopperSession) {
  const cartItems = session.get("cartItems") ?? []
  return cartItems.filter((item) => findProductById(item.productId))
}

export function getWishlistIds(session: ShopperSession) {
  return session.get("wishlistIds") ?? []
}

export function getSavedAddresses(session: ShopperSession, customerId: string) {
  const savedAddresses = session.get("savedAddresses")
  if (savedAddresses) {
    return savedAddresses
  }
  return addressList.filter((address) => address.customerId === customerId)
}

export function getDemoUser(session: ShopperSession) {
  return findDemoUserByRole(session.get("demoRole") ?? "customer")
}

export async function requireDemoRole(request: Request, role: UserRole) {
  const session = await getShopperSession(request)
  const user = getDemoUser(session)
  if (user.role !== role) {
    throw redirect("/")
  }
  return user
}

export async function requireVendor(request: Request) {
  const user = await requireDemoRole(request, "vendor")
  const vendor = vendorList.find((vendor) => vendor.id === user.vendorId)
  if (!vendor) {
    throw data("Shop not found", { status: 404 })
  }
  return vendor
}

export function getCartSummary(cartItems: CartItem[]) {
  let cartCount = 0
  let cartTotal = 0

  for (const item of cartItems) {
    const product = findProductById(item.productId)
    if (product) {
      cartCount += item.quantity
      cartTotal += getVariantPrice(product, item.variant ?? "") * item.quantity
    }
  }

  return { cartCount, cartTotal: formatPrice(cartTotal) }
}

export function getDemoOrder(session: ShopperSession) {
  return session.get("demoOrder") ?? null
}

export function clearCheckout(session: ShopperSession) {
  session.unset("cartItems")
  session.unset("couponCode")
  session.unset("checkoutAddress")
  session.unset("checkoutAddressId")
  session.unset("deliveryMethod")
  session.unset("paymentMethod")
}
