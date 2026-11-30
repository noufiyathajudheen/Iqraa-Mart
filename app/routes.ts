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
  route("new-arrivals", "routes/public/new-arrivals.tsx"),
  route("deals", "routes/public/deals.tsx"),
  route("bestsellers", "routes/public/bestsellers.tsx"),
  route("shops", "routes/public/shops.tsx"),
  route("shops/:slug", "routes/public/shop-details.tsx"),
  route("search", "routes/public/search.tsx"),
  route("sell", "routes/public/sell.tsx"),
  route("login", "routes/public/login.tsx"),
  route("register", "routes/public/register.tsx"),
  route("forgot-password", "routes/public/forgot-password.tsx"),
  route("reset-password", "routes/public/reset-password.tsx"),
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

const vendorRoutes = [
  route("vendor/dashboard", "routes/vendor/dashboard.tsx"),
  route("vendor/products", "routes/vendor/products.tsx"),
  route("vendor/products/new", "routes/vendor/product-new.tsx"),
  route("vendor/products/:productId/edit", "routes/vendor/product-edit.tsx"),
  route("vendor/inventory", "routes/vendor/inventory.tsx"),
  route("vendor/orders", "routes/vendor/orders.tsx"),
  route("vendor/orders/:orderId", "routes/vendor/order-details.tsx"),
  route("vendor/earnings", "routes/vendor/earnings.tsx"),
  route("vendor/commission", "routes/vendor/commission.tsx"),
  route("vendor/payouts", "routes/vendor/payouts.tsx"),
  route("vendor/reviews", "routes/vendor/reviews.tsx"),
  route("vendor/settings", "routes/vendor/settings.tsx"),
  route("vendor/store", "routes/vendor/store-profile.tsx"),
]

const adminRoutes = [
  route("admin/dashboard", "routes/admin/dashboard.tsx"),
  route("admin/users", "routes/admin/users.tsx"),
  route("admin/vendors", "routes/admin/vendors.tsx"),
  route("admin/vendors/new", "routes/admin/vendor-new.tsx"),
  route("admin/products", "routes/admin/products.tsx"),
  route("admin/products/new", "routes/admin/product-new.tsx"),
  route("admin/products/:productId/edit", "routes/admin/product-edit.tsx"),
  route("admin/orders", "routes/admin/orders.tsx"),
  route("admin/reviews", "routes/admin/reviews.tsx"),
  route("admin/orders/:orderId", "routes/admin/order-details.tsx"),
  route("admin/commission", "routes/admin/commission.tsx"),
  route("admin/refunds", "routes/admin/refunds.tsx"),
  route("admin/payouts", "routes/admin/payouts.tsx"),
  route("admin/reports", "routes/admin/reports.tsx"),
  route("admin/banners", "routes/admin/banners.tsx"),
  route("admin/banners/new", "routes/admin/banner-new.tsx"),
  route("admin/banners/:bannerId/edit", "routes/admin/banner-edit.tsx"),
  route("admin/settings", "routes/admin/settings.tsx"),
  route("admin/notifications", "routes/admin/notifications.tsx"),
]

export default [
  layout("routes/layouts/store-layout.tsx", [
    ...publicRoutes,
    ...customerRoutes,
    route("*", "routes/public/not-found.tsx"),
  ]),
  layout("routes/layouts/vendor-layout.tsx", vendorRoutes),
  layout("routes/layouts/admin-layout.tsx", adminRoutes),
  route("demo-role", "routes/demo-role.tsx"),
  route("uploads/:fileName", "routes/uploads.tsx"),
  route("api/v1/*", "routes/api-proxy.tsx"),
] satisfies RouteConfig
