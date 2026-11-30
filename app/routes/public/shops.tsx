import { useQuery } from "@tanstack/react-query"
import { StoreIcon } from "lucide-react"
import { Link } from "react-router"

import { PageHeader } from "~/components/shared/page-header"
import { ShopCard } from "~/components/shared/shop-card"
import { buttonVariants } from "~/components/ui/button"
import { getSellers, sellerListQuery } from "~/lib/api/catalog"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/shops"

export async function loader() {
  const sellerList = await getSellers()
  return { sellerList }
}

export function meta() {
  return [
    { title: "Shops | Iqraa Mart" },
    {
      name: "description",
      content: "Browse the independent shops selling on Iqraa Mart.",
    },
  ]
}

function EmptyShops() {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-16 text-center">
      <StoreIcon aria-hidden="true" className="size-10 text-muted-foreground" />
      <h2 className="mt-4 text-xl font-semibold">No shops yet</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Approved shops will be listed here.
      </p>
      <Link
        to="/sell"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Open a shop
      </Link>
    </div>
  )
}

export default function Shops({ loaderData }: Route.ComponentProps) {
  const sellerResult = useQuery({
    ...sellerListQuery(),
    initialData: loaderData.sellerList,
  })
  const sellerList = sellerResult.data

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
      <PageHeader
        isLarge
        title="Shops"
        description="Independent shops selling on Iqraa Mart."
      />

      <div className="mt-8 md:mt-12">
        {sellerList.length === 0 ? (
          <EmptyShops />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sellerList.map((seller) => (
              <li key={seller.store_slug}>
                <ShopCard seller={seller} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load the shops
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again later.
      </p>
      <Link
        to="/shop"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Browse all products
      </Link>
    </div>
  )
}
