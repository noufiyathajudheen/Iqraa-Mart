import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes"

const publicRoutes = [
  index("routes/public/home.tsx"),
  route("shop", "routes/public/products.tsx"),
  route("product/:slug", "routes/public/product-details.tsx"),
  route("category/:slug", "routes/public/category.tsx"),
  route("deals", "routes/public/deals.tsx"),
  route("new-arrivals", "routes/public/new-arrivals.tsx"),
  route("bestsellers", "routes/public/bestsellers.tsx"),
  route("shops", "routes/public/shops.tsx"),
  route("store/:slug", "routes/public/shop-details.tsx"),
  route("search", "routes/public/search.tsx"),
  route("sell", "routes/public/sell.tsx"),
  route("login", "routes/public/login.tsx"),
  route("register", "routes/public/register.tsx"),
]

export default [
  layout("routes/layouts/store-layout.tsx", [
    ...publicRoutes,
    route("*", "routes/public/not-found.tsx"),
  ]),
] satisfies RouteConfig
