import { Link } from "react-router"

import { categories } from "~/components/shared/header"
import { Logo } from "~/components/shared/logo"
import type { UserRole } from "~/lib/types"

const accountLinks = [
  { label: "Sign in", to: "/login" },
  { label: "Create account", to: "/register" },
  { label: "My profile", to: "/account" },
  { label: "My orders", to: "/account/orders" },
  { label: "Wishlist", to: "/wishlist" },
  { label: "Cart", to: "/cart" },
]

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
      <h2 className="mb-3 text-xs font-semibold tracking-wide text-secondary-foreground uppercase">
        {title}
      </h2>
      <ul>
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="flex min-h-11 w-fit items-center rounded-sm text-sm text-foreground/80 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:text-primary md:min-h-8 pointer-fine:hover:text-primary"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer({ demoRole }: { demoRole: UserRole }) {
  const currentYear = new Date().getFullYear()

  let visibleAccountLinks = accountLinks
  if (demoRole !== "customer") {
    visibleAccountLinks = accountLinks.filter(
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
    <footer className="bg-secondary text-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 md:grid-cols-[2fr_3fr] md:py-14">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-balance text-secondary-foreground">
            Many independent shops, one place to buy.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3"
        >
          <FooterColumn title="Categories" links={categories} />
          <FooterColumn title="Your account" links={visibleAccountLinks} />
          <FooterColumn title="For vendors" links={visibleVendorLinks} />
        </nav>
      </div>

      <div className="border-t border-secondary-foreground/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs text-secondary-foreground md:flex-row md:justify-between">
          <p>© {currentYear} Iqraa Mart</p>
          <p>Demo store. Products, shops and prices are sample data.</p>
        </div>
      </div>
    </footer>
  )
}
