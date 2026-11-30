import { Link } from "react-router"

import { toCategoryLinks } from "~/components/shared/header"
import { Logo } from "~/components/shared/logo"
import type { ApiCategory } from "~/lib/api/types"
import type { UserRole } from "~/lib/types"
import { useAppSelector } from "~/store/store"

const accountLinks = [
  { label: "Sign in", to: "/login" },
  { label: "Create account", to: "/register" },
  { label: "My profile", to: "/account" },
  { label: "My orders", to: "/account/orders" },
  { label: "Wishlist", to: "/wishlist" },
  { label: "Cart", to: "/cart" },
]

const signedOutPaths = ["/login", "/register"]
const customerOnlyPaths = ["/account", "/account/orders"]

const vendorLinks = [
  { label: "Open a shop", to: "/sell" },
  { label: "Vendor dashboard", to: "/vendor/dashboard" },
]

type FooterColumnProps = {
  title: string
  links: { label: string; to: string }[]
}

function FooterColumn({ title, links }: FooterColumnProps) {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-foreground">{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="flex min-h-11 w-fit items-center rounded-sm text-sm text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:text-foreground md:min-h-8 pointer-fine:hover:text-foreground"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

type FooterProps = {
  categoryList: ApiCategory[]
  demoRole: UserRole
}

export function Footer({ categoryList, demoRole }: FooterProps) {
  const currentYear = new Date().getFullYear()
  const user = useAppSelector((state) => state.auth.user)

  let visibleAccountLinks = accountLinks
  if (user) {
    visibleAccountLinks = visibleAccountLinks.filter(
      (link) => !signedOutPaths.includes(link.to)
    )
  }
  if (demoRole !== "customer") {
    visibleAccountLinks = visibleAccountLinks.filter(
      (link) => !customerOnlyPaths.includes(link.to)
    )
  }

  let visibleVendorLinks = vendorLinks.filter(
    (link) => link.to !== "/vendor/dashboard"
  )
  if (demoRole === "vendor") {
    visibleVendorLinks = vendorLinks
  }

  return (
    <footer className="dark bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-8 md:px-6 md:pt-20">
        <div className="grid gap-12 md:grid-cols-[2fr_3fr]">
          <p className="max-w-xs text-2xl font-semibold tracking-tight text-balance md:text-3xl">
            Many independent shops, one place to buy.
          </p>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3"
          >
            <FooterColumn
              title="Categories"
              links={toCategoryLinks(categoryList)}
            />
            <FooterColumn title="Your account" links={visibleAccountLinks} />
            <FooterColumn title="For vendors" links={visibleVendorLinks} />
          </nav>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t pt-6 text-xs text-muted-foreground md:mt-24 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Logo />
            <p>© {currentYear}</p>
          </div>
          <p>Payments run in Razorpay test mode.</p>
        </div>
      </div>
    </footer>
  )
}
