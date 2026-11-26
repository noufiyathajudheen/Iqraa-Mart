import { Outlet } from "react-router"

import { Footer } from "~/components/shared/footer"
import { Header } from "~/components/shared/header"
import {
  getCartItems,
  getCartSummary,
  getDemoUser,
  getShopperSession,
  getWishlistIds,
} from "~/lib/session.server"
import type { Route } from "./+types/store-layout"

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const { cartCount, cartTotal } = getCartSummary(getCartItems(session))
  const demoUser = getDemoUser(session)
  return {
    cartCount,
    cartTotal,
    demoRole: demoUser.role,
    userName: demoUser.name,
    wishlistIds: getWishlistIds(session),
  }
}

export default function StoreLayout({ loaderData }: Route.ComponentProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <Header
        cartCount={loaderData.cartCount}
        cartTotal={loaderData.cartTotal}
        wishlistCount={loaderData.wishlistIds.length}
        demoRole={loaderData.demoRole}
        userName={loaderData.userName}
      />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer demoRole={loaderData.demoRole} />
    </div>
  )
}
