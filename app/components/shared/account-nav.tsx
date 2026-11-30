import {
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
          "flex h-11 items-center gap-2.5 rounded-full bg-muted px-5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring pointer-fine:hover:bg-secondary",
          isActive &&
            "bg-foreground text-background pointer-fine:hover:bg-foreground"
        )}
      >
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        <span className="flex-1">{label}</span>
      </Link>
    </li>
  )
}

export function AccountNav({ activePage }: { activePage: AccountPage }) {
  return (
    <nav aria-label="My account" className="min-w-0">
      <ul className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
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
