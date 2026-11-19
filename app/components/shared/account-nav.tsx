import {
  ChevronRightIcon,
  HeartIcon,
  MapPinIcon,
  ShoppingBagIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react"
import { Link } from "react-router"

import { cn } from "~/lib/utils"

export type AccountPage = "profile" | "addresses" | "orders"

type AccountNavLinkProps = {
  to: string
  label: string
  icon: LucideIcon
  isActive: boolean
}

function AccountNavLink({
  to,
  label,
  icon: Icon,
  isActive,
}: AccountNavLinkProps) {
  return (
    <li className="shrink-0">
      <Link
        to={to}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex h-12 items-center gap-3 border-b-2 border-transparent px-4 text-sm font-medium whitespace-nowrap transition-colors hover:bg-muted md:border-b-0 md:border-l-2",
          isActive &&
            "border-primary bg-secondary text-primary hover:bg-secondary"
        )}
      >
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="flex-1">{label}</span>
        <ChevronRightIcon
          aria-hidden="true"
          className="hidden size-4 text-muted-foreground md:block"
        />
      </Link>
    </li>
  )
}

export function AccountNav({ activePage }: { activePage: AccountPage }) {
  return (
    <nav
      aria-label="My account"
      className="overflow-hidden rounded-xl border bg-card text-card-foreground"
    >
      <ul className="flex overflow-x-auto md:flex-col md:divide-y">
        <AccountNavLink
          to="/account"
          label="My profile"
          icon={UserIcon}
          isActive={activePage === "profile"}
        />
        <AccountNavLink
          to="/account?tab=addresses"
          label="Address book"
          icon={MapPinIcon}
          isActive={activePage === "addresses"}
        />
        <AccountNavLink
          to="/account/orders"
          label="My orders"
          icon={ShoppingBagIcon}
          isActive={activePage === "orders"}
        />
        <AccountNavLink
          to="/wishlist"
          label="Wishlist"
          icon={HeartIcon}
          isActive={false}
        />
      </ul>
    </nav>
  )
}
