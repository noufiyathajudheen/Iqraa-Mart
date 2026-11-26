import {
  HeartIcon,
  MenuIcon,
  SearchIcon,
  ShoppingBagIcon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { Form, Link, NavLink, useSubmit } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Input } from "~/components/ui/input"
import { categoryList } from "~/lib/mock-data/categories"
import type { UserRole } from "~/lib/types"
import { cn } from "~/lib/utils"
import { Logo } from "~/components/shared/logo"
import { ThemeToggle } from "~/components/shared/theme-toggle"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "~/components/ui/navigation-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet"

export const categories = [
  ...categoryList.map((category) => ({
    label: category.name,
    description: category.description,
    to: `/category/${category.slug}`,
  })),
  {
    label: "All products",
    description: "Browse every product",
    to: "/shop",
  },
]

const navLinks = [
  { label: "Deals", to: "/deals", isDeal: true },
  { label: "Products", to: "/shop", isDeal: false },
  { label: "Shops", to: "/shops", isDeal: false },
  { label: "New arrivals", to: "/new-arrivals", isDeal: false },
  { label: "Bestsellers", to: "/bestsellers", isDeal: false },
]

const searchOptions = [
  { label: "All", value: "all" },
  ...categoryList.map((category) => ({
    label: category.name,
    value: category.slug,
  })),
  { label: "Shops", value: "shops" },
]

const demoViewOptions = [
  { label: "Customer", value: "customer" },
  { label: "Vendor", value: "vendor" },
  { label: "Admin", value: "admin" },
]

const roleLinkByRole = {
  customer: { label: "Open a shop", to: "/sell" },
  vendor: { label: "Vendor dashboard", to: "/vendor/dashboard" },
  admin: { label: "Admin dashboard", to: "/admin/dashboard" },
}

const actionStyle =
  "relative inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-md text-sm text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-secondary-foreground/10 aria-expanded:bg-secondary-foreground/10 md:px-2.5 pointer-fine:hover:bg-secondary-foreground/10"

const navTextStyle =
  "relative flex h-11 shrink-0 cursor-pointer items-center gap-1.5 text-sm whitespace-nowrap text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"

const navUnderlineStyle =
  "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-out aria-expanded:after:scale-x-100 aria-[current=page]:font-medium aria-[current=page]:text-primary aria-[current=page]:after:scale-x-100 motion-reduce:after:transition-none pointer-fine:hover:after:scale-x-100"

const navLinkStyle = cn(navTextStyle, navUnderlineStyle)

const navMenuEntryStyle = cn(
  navLinkStyle,
  "w-auto rounded-none p-0 font-normal hover:bg-transparent focus:bg-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset data-popup-open:bg-transparent data-popup-open:hover:bg-transparent data-open:bg-transparent data-open:hover:bg-transparent data-open:focus:bg-transparent"
)

const menuItemStyle =
  "min-h-11 text-sm focus-visible:inset-ring-2 focus-visible:inset-ring-ring focus:bg-muted focus:text-foreground"

const mobileRowStyle =
  "flex h-14 shrink-0 items-center gap-2 border-b text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:text-muted-foreground aria-[current=page]:font-medium"

export function AccentDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-1.5 rounded-full bg-accent", className)}
    />
  )
}

function MobileMenu() {
  return (
    <Sheet>
      <SheetTrigger
        className={cn(actionStyle, "md:hidden")}
        aria-label="Open menu"
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="data-[side=left]:w-full"
      >
        <SheetHeader className="h-14 shrink-0 flex-row items-center justify-between border-b px-4 py-0">
          <SheetTitle className="text-base font-medium">Menu</SheetTitle>
          <SheetClose
            className={cn(actionStyle, "-mr-2.5")}
            aria-label="Close menu"
          >
            <XIcon className="size-5" />
          </SheetClose>
        </SheetHeader>
        <nav
          aria-label="Mobile"
          className="flex flex-1 flex-col overflow-y-auto px-4 pb-6"
        >
          {navLinks.map((link) => (
            <SheetClose
              key={link.to}
              nativeButton={false}
              render={<NavLink to={link.to} />}
              className={mobileRowStyle}
            >
              {link.label}
              {link.isDeal && <AccentDot />}
            </SheetClose>
          ))}
          <p className="mt-8 mb-1 text-xs text-muted-foreground">Categories</p>
          {categories.map((category) => (
            <SheetClose
              key={category.to}
              nativeButton={false}
              render={<NavLink to={category.to} />}
              className={mobileRowStyle}
            >
              {category.label}
            </SheetClose>
          ))}
        </nav>
        <div className="shrink-0 border-t p-4">
          <SheetClose
            nativeButton={false}
            render={<Link to="/sell" />}
            className={cn(
              buttonVariants({ variant: "secondary", size: "lg" }),
              "h-11 w-full text-sm"
            )}
          >
            Sell on Iqraa Mart
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function SearchBar() {
  return (
    <Form
      action="/search"
      role="search"
      className="order-last flex h-11 w-full min-w-0 items-center rounded-md border border-secondary-foreground/15 bg-card pr-1 transition-[border-color,box-shadow] duration-150 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 md:order-none md:w-auto md:max-w-2xl md:flex-1"
    >
      <Select name="in" defaultValue="all" items={searchOptions}>
        <SelectTrigger
          aria-label="Search in"
          className="ml-1 hidden shrink-0 gap-1 rounded-sm border-0 bg-transparent px-2.5 font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-[size=default]:h-9 lg:flex"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="start">
          {searchOptions.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className={menuItemStyle}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span aria-hidden="true" className="hidden h-5 w-px bg-border lg:block" />
      <Input
        type="search"
        name="q"
        placeholder="Search products and shops"
        aria-label="Search products and shops"
        className="h-full flex-1 rounded-none border-0 bg-transparent px-3 text-base placeholder:text-sm focus-visible:ring-0 md:text-sm"
      />
      <Button
        type="submit"
        aria-label="Search"
        className="size-9 shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card"
      >
        <SearchIcon className="size-4.5" />
      </Button>
    </Form>
  )
}

type AccountMenuProps = {
  demoRole: UserRole
  userName: string
}

function AccountMenu({ demoRole, userName }: AccountMenuProps) {
  const submit = useSubmit()
  const roleLink = roleLinkByRole[demoRole]
  const firstName = userName.split(" ")[0]
  const greeting = firstName ? `Hi, ${firstName}` : "Sign in"

  function switchDemoView(role: string) {
    submit({ role }, { method: "post", action: "/demo-role" })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={actionStyle}
        aria-label={`${greeting}, account`}
      >
        <UserIcon className="size-5 md:hidden" />
        <span className="hidden flex-col items-start leading-tight md:flex">
          <span className="text-xs text-secondary-foreground">{greeting}</span>
          <span className="font-medium">Account</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuItem
            className={menuItemStyle}
            render={<Link to="/login" />}
          >
            Sign in
          </DropdownMenuItem>
          <DropdownMenuItem
            className={menuItemStyle}
            render={<Link to="/register" />}
          >
            Create account
          </DropdownMenuItem>
          {demoRole === "customer" && (
            <>
              <DropdownMenuItem
                className={menuItemStyle}
                render={<Link to="/account" />}
              >
                My profile
              </DropdownMenuItem>
              <DropdownMenuItem
                className={menuItemStyle}
                render={<Link to="/account/orders" />}
              >
                My orders
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem
            className={menuItemStyle}
            render={<Link to="/wishlist" />}
          >
            Wishlist
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className={menuItemStyle}
            render={<Link to={roleLink.to} />}
          >
            {roleLink.label}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs">View as</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={demoRole}
            onValueChange={switchDemoView}
          >
            {demoViewOptions.map((option) => (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                closeOnClick
                className={menuItemStyle}
              >
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const countBadgeStyle =
  "absolute -top-2 -right-2.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground tabular-nums"

function WishlistLink({ wishlistCount }: { wishlistCount: number }) {
  const itemWord = wishlistCount === 1 ? "item" : "items"

  return (
    <Link
      to="/wishlist"
      aria-label={`Wishlist, ${wishlistCount} saved ${itemWord}`}
      className={cn(actionStyle, "hidden md:inline-flex")}
    >
      <span className="relative">
        <HeartIcon className="size-5" />
        {wishlistCount > 0 && (
          <span className={countBadgeStyle}>{wishlistCount}</span>
        )}
      </span>
    </Link>
  )
}

type CartLinkProps = {
  cartCount: number
  cartTotal: string
}

function CartLink({ cartCount, cartTotal }: CartLinkProps) {
  const itemWord = cartCount === 1 ? "item" : "items"
  const hasItems = cartCount > 0

  return (
    <Link
      to="/cart"
      aria-label={`Cart, ${cartCount} ${itemWord}, total ${cartTotal}`}
      className={actionStyle}
    >
      <span className="relative">
        <ShoppingBagIcon className="size-5" />
        {hasItems && <span className={countBadgeStyle}>{cartCount}</span>}
      </span>
      <span className="hidden font-medium lg:inline">Cart</span>
    </Link>
  )
}

function CategoryMenu() {
  return (
    <NavigationMenuItem className="hidden md:block">
      <NavigationMenuTrigger className={cn(navMenuEntryStyle, "font-medium")}>
        Categories
      </NavigationMenuTrigger>
      <NavigationMenuContent>
        <ul className="grid w-xl grid-cols-2 gap-1">
          {categories.map((category) => (
            <li key={category.to}>
              <NavigationMenuLink
                closeOnClick
                render={<Link to={category.to} />}
                className="flex-col items-start gap-0.5 rounded-md p-3 text-sm hover:bg-muted focus:bg-muted focus-visible:inset-ring-2 focus-visible:inset-ring-ring"
              >
                <span className="font-medium">{category.label}</span>
                <span className="text-xs text-muted-foreground">
                  {category.description}
                </span>
              </NavigationMenuLink>
            </li>
          ))}
        </ul>
      </NavigationMenuContent>
    </NavigationMenuItem>
  )
}

function MainNav() {
  return (
    <div className="bg-secondary text-foreground">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 md:px-4">
        <NavigationMenu
          aria-label="Main"
          className="max-w-none min-w-0 justify-start"
        >
          <NavigationMenuList className="h-11 [scrollbar-width:none] justify-start gap-6 overflow-x-auto px-4 md:gap-8 md:px-0">
            <CategoryMenu />
            {navLinks.map((link) => (
              <NavigationMenuItem key={link.to}>
                <NavigationMenuLink
                  render={<NavLink to={link.to} />}
                  className={navMenuEntryStyle}
                >
                  {link.label}
                  {link.isDeal && <AccentDot />}
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
        <NavLink to="/sell" className={cn(navLinkStyle, "hidden lg:flex")}>
          Sell on Iqraa Mart
        </NavLink>
      </div>
    </div>
  )
}

type HeaderProps = {
  cartCount?: number
  cartTotal?: string
  wishlistCount?: number
  demoRole?: UserRole
  userName?: string
}

export function Header({
  cartCount = 0,
  cartTotal = "₹0",
  wishlistCount = 0,
  demoRole = "customer",
  userName = "",
}: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-secondary-foreground/10 bg-secondary text-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-1 px-4 pt-1 pb-3 md:h-16 md:flex-nowrap md:gap-x-6 md:py-0">
          <div className="-ml-2.5 flex flex-1 items-center gap-1 md:ml-0 md:flex-none">
            <MobileMenu />
            <Logo className="py-2" />
          </div>

          <SearchBar />

          <div className="-mr-2.5 flex items-center gap-0.5 md:ml-auto">
            <AccountMenu demoRole={demoRole} userName={userName} />
            <WishlistLink wishlistCount={wishlistCount} />
            <ThemeToggle />
            <CartLink cartCount={cartCount} cartTotal={cartTotal} />
          </div>
        </div>
      </header>

      <MainNav />
    </>
  )
}
