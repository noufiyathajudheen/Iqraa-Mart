# Iqraa Mart

A multi-vendor ecommerce app where shoppers buy from many independent shops with one cart.

It has three parts:

- **Storefront:** for shoppers. It uses the live IQRAA STORE API.
- **Vendor dashboard:** for shop owners. It uses sample data for now.
- **Admin dashboard:** for the store team. It uses sample data for now.

## Features

**Storefront**

- Product listings with search, filters and sorting
- Categories, deals, new arrivals, bestsellers and shop pages
- Product pages with variants, photos and reviews
- Wishlist, cart and coupons
- Checkout with saved addresses, delivery options and Razorpay payment
- Account, order tracking, invoices, cancellations and returns
- Sign in, register and password reset
- Light and dark mode, on phone and desktop

**Vendor and admin dashboards**

- Vendor: products, inventory, orders, earnings, payouts, reviews and store profile
- Admin: users, vendors, products, orders, refunds, payouts, reports, banners and settings

## Tech Stack

- React Router 8 (framework mode with SSR) and React 19
- TypeScript
- Tailwind CSS 4 and shadcn/ui (Base UI)
- TanStack Query for server data
- Redux Toolkit for client state
- Razorpay for payments
- pnpm for packages

## Getting Started

You need Node.js 22.22 or newer and pnpm.

1. Clone the project and install the packages:

   ```bash
   git clone https://github.com/noufiyathajudheen/Iqraa-Mart.git
   cd Iqraa-Mart
   pnpm install
   ```

2. Copy the example environment file and fill in your values:

   ```bash
   cp .env.example .env
   ```

3. Start the dev server:

   ```bash
   pnpm dev
   ```

4. Open http://localhost:5173

## Environment Variables

| Name                   | What it is for                                 |
| ---------------------- | ---------------------------------------------- |
| `API_BASE_URL`         | Address of the IQRAA STORE API                 |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay key ID, added during the build |
| `SESSION_SECRET`       | Long random text that signs the session cookie |

Never commit the `.env` file. Never put the Razorpay key secret in this project.

## Commands

| Command          | What it does                              |
| ---------------- | ----------------------------------------- |
| `pnpm dev`       | Start the dev server                      |
| `pnpm build`     | Create a production build                 |
| `pnpm start`     | Run the production build                  |
| `pnpm typecheck` | Generate route types and check TypeScript |
| `pnpm lint`      | Check the code with ESLint                |
| `pnpm format`    | Format the code with Prettier             |

## Project Structure

```
app/
  components/
    shared/      components used by more than one page
    ui/          shadcn components
    commercn/    cart item component
  hooks/         React hooks
  lib/
    api/         API requests and response types
    mock-data/   sample data for the dashboards
  routes/
    public/      pages anyone can open
    customer/    cart, checkout, payment and account pages
    vendor/      vendor dashboard
    admin/       admin dashboard
    layouts/     page layouts
  store/         Redux store and slices
  app.css        theme colors and styles
  routes.ts      list of all routes
```

## How the API Works

The browser calls `/api/v1/*` on our own site. `app/routes/api-proxy.tsx` forwards those calls to `API_BASE_URL`, so the sign-in cookies stay on our domain. All requests go through `apiRequest` in `app/lib/api/client.ts`.

## Demo Dashboards

Open the login page and choose a demo dashboard to view the vendor or admin pages. They use sample data, so changes are lost when the server restarts.

## Deploying to Vercel

1. Import the GitHub repository in Vercel.
2. Add the environment variables listed above in the project settings.
3. Deploy. Redeploy after changing `VITE_RAZORPAY_KEY_ID`, because it is added during the build.

Product image uploads in the dashboards are saved to a local `uploads/` folder, so they do not work on Vercel.
