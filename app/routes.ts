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

const customerRoutes = [
  route("cart", "routes/customer/cart.tsx"),
  route("checkout", "routes/customer/checkout.tsx"),
  route("payment", "routes/customer/payment.tsx"),
  route("payment/success", "routes/customer/payment-success.tsx"),
  route("payment/failed", "routes/customer/payment-failed.tsx"),
  route("payment/pending", "routes/customer/payment-pending.tsx"),
  route("order/:orderId", "routes/customer/order-confirmation.tsx"),
  route("wishlist", "routes/customer/wishlist.tsx"),
  route("account", "routes/customer/account.tsx"),
  route("account/orders", "routes/customer/orders.tsx"),
  route("account/orders/:id", "routes/customer/order-details.tsx"),
]

export default [
  layout("routes/layouts/store-layout.tsx", [
    ...publicRoutes,
    ...customerRoutes,
    route("*", "routes/public/not-found.tsx"),
  ]),
] satisfies RouteConfig
