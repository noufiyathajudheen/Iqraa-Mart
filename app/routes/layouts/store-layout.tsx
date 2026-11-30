import { useQuery } from "@tanstack/react-query"
import { Outlet } from "react-router"

import { Footer } from "~/components/shared/footer"
import { Header } from "~/components/shared/header"
import { PromoBar, promoHiddenCookie } from "~/components/shared/promo-bar"
import { categoryListQuery, getCategories, getCoupons } from "~/lib/api/catalog"
import type { ApiCategory, ApiCoupon } from "~/lib/api/types"
import { getDemoUser, getShopperSession } from "~/lib/session.server"
import type { Route } from "./+types/store-layout"

async function loadCategories() {
  try {
    return await getCategories()
  } catch {
    const emptyList: ApiCategory[] = []
    return emptyList
  }
}

async function loadCoupons() {
  try {
    return await getCoupons()
  } catch {
    const emptyList: ApiCoupon[] = []
    return emptyList
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getShopperSession(request)
  const cookieHeader = request.headers.get("Cookie") ?? ""
  const [categoryList, couponList] = await Promise.all([
    loadCategories(),
    loadCoupons(),
  ])
  return {
    demoRole: getDemoUser(session).role,
    categoryList,
    couponList,
    isPromoHidden: cookieHeader.includes(promoHiddenCookie),
  }
}

export default function StoreLayout({ loaderData }: Route.ComponentProps) {
  const categoryQuery = useQuery({
    ...categoryListQuery,
    initialData: loaderData.categoryList,
  })

  return (
    <div data-storefront className="flex min-h-svh flex-col">
      <PromoBar
        couponList={loaderData.couponList}
        isHidden={loaderData.isPromoHidden}
      />
      <Header
        categoryList={categoryQuery.data}
        demoRole={loaderData.demoRole}
      />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer
        categoryList={categoryQuery.data}
        demoRole={loaderData.demoRole}
      />
    </div>
  )
}
