import {
  createCookieSessionStorage,
  data,
  redirect,
  type Session,
} from "react-router"

import { findDemoUserByRole } from "~/lib/mock-data/users"
import { vendorList } from "~/lib/mock-data/vendors"
import type { StoreProfile, VendorSettings, UserRole } from "~/lib/types"

type ShopperSessionData = {
  demoRole: UserRole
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
