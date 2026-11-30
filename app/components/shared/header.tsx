import {
  HeartIcon,
  MenuIcon,
  ShoppingBagIcon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, useNavigate, useSubmit } from "react-router"

import { buttonVariants } from "~/components/ui/button"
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
import { toast } from "~/components/ui/toast"
import { logout } from "~/lib/api/auth"
import { cartQuery } from "~/lib/api/cart"
import type { ApiCategory } from "~/lib/api/types"
import type { UserRole } from "~/lib/types"
import { cn } from "~/lib/utils"
import { signedOut } from "~/store/auth-slice"
import { checkoutReset } from "~/store/checkout-slice"
import { useAppDispatch, useAppSelector } from "~/store/store"
import { Logo } from "~/components/shared/logo"
import { SearchPanel } from "~/components/shared/search-panel"
import { ThemeToggle } from "~/components/shared/theme-toggle"
import { useWishlist } from "~/components/shared/wishlist-button"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "~/components/ui/navigation-menu"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet"

type CategoryLink = {
  label: string
  description: string
  to: string
}

export function toCategoryLinks(categoryList: ApiCategory[]) {
  const stockedList = categoryList.filter(
    (category) => category.product_count > 0
  )
  const categoryLinks: CategoryLink[] = stockedList.map((category) => ({
    label: category.name,
    description:
      category.product_count === 1
        ? "1 product"
        : `${category.product_count} products`,
    to: `/category/${category.slug}`,
  }))
  categoryLinks.push({
    label: "All products",
    description: "Browse every product",
    to: "/shop",
  })
  return categoryLinks
}

const navLinks = [
  { label: "Products", to: "/shop" },
  { label: "New arrivals", to: "/new-arrivals" },
  { label: "Deals", to: "/deals" },
  { label: "Bestsellers", to: "/bestsellers" },
  { label: "Shops", to: "/shops" },
]

const customerQueryKeys = [
  ["cart"],
  ["profile"],
  ["addresses"],
  ["orders"],
  ["order"],
  ["checkout-summary"],
  ["wishlist"],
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
  "relative inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-muted aria-expanded:bg-muted pointer-fine:hover:bg-muted"

const navLinkStyle =
  "flex h-11 w-auto items-center gap-1 rounded-full bg-transparent px-3.5 text-sm font-medium whitespace-nowrap text-foreground/75 transition-colors hover:bg-transparent focus:bg-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=page]:text-primary data-open:bg-transparent data-open:hover:bg-transparent data-popup-open:bg-transparent data-popup-open:hover:bg-transparent pointer-fine:hover:text-foreground"

const menuItemStyle =
  "min-h-11 text-sm focus-visible:inset-ring-2 focus-visible:inset-ring-ring focus:bg-muted focus:text-foreground"

const mobileRowStyle =
  "flex h-14 shrink-0 items-center gap-2 text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:text-muted-foreground aria-[current=page]:font-medium"

function MobileMenu({ categoryList }: { categoryList: ApiCategory[] }) {
  return (
    <Sheet>
      <SheetTrigger
        className={cn(actionStyle, "-ml-3 lg:hidden")}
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
          className="flex flex-1 flex-col overflow-y-auto px-5 pt-4 pb-6"
        >
          {navLinks.map((link) => (
            <SheetClose
              key={link.to}
              nativeButton={false}
              render={<NavLink to={link.to} />}
              className={mobileRowStyle}
            >
              {link.label}
            </SheetClose>
          ))}
          <p className="mt-8 mb-2 text-sm text-muted-foreground">Categories</p>
          {toCategoryLinks(categoryList).map((category) => (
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
        <div className="flex shrink-0 items-center gap-3 border-t p-4">
          <ThemeToggle className="rounded-full sm:hidden" />
          <SheetClose
            nativeButton={false}
            render={<Link to="/sell" />}
            className={cn(
              buttonVariants({ variant: "secondary", size: "lg" }),
              "h-12 min-w-0 flex-1 rounded-full text-sm"
            )}
          >
            Sell on Iqraa Mart
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function AccountMenu({ demoRole }: { demoRole: UserRole }) {
  const submit = useSubmit()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const user = useAppSelector((state) => state.auth.user)
  const roleLink = roleLinkByRole[demoRole]

  let greeting = "Sign in"
  if (user) {
    greeting = `Hi, ${user.fullName.split(" ")[0]}`
  }

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled() {
      dispatch(signedOut())
      dispatch(checkoutReset())
      for (const queryKey of customerQueryKeys) {
        queryClient.removeQueries({ queryKey })
      }
      toast.add({ title: "You are signed out", type: "success" })
      navigate("/")
    },
  })

  function switchDemoView(role: string) {
    submit({ role }, { method: "post", action: "/demo-role" })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={actionStyle}
        aria-label={`${greeting}, account`}
      >
        <UserIcon className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          {user && (
            <DropdownMenuLabel className="pt-2 pb-2">
              <span className="block truncate text-sm font-semibold text-foreground">
                {greeting}
              </span>
              <span className="block truncate text-xs">{user.email}</span>
            </DropdownMenuLabel>
          )}
          {!user && (
            <>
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
            </>
          )}
          {user && (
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
          {user && (
            <DropdownMenuItem
              className={menuItemStyle}
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              {logoutMutation.isPending ? "Signing out..." : "Sign out"}
            </DropdownMenuItem>
          )}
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
          <DropdownMenuLabel className="text-xs">
            Demo dashboards
          </DropdownMenuLabel>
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
  "absolute -top-2 -right-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground tabular-nums"

function WishlistLink() {
  const { itemList } = useWishlist()
  const wishlistCount = itemList.length
  const itemWord = wishlistCount === 1 ? "item" : "items"

  return (
    <Link
      to="/wishlist"
      aria-label={`Wishlist, ${wishlistCount} saved ${itemWord}`}
      className={cn(actionStyle, "hidden sm:inline-flex")}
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

function CartLink() {
  const user = useAppSelector((state) => state.auth.user)
  const cartResult = useQuery({ ...cartQuery, enabled: user !== null })

  let cartCount = 0
  if (user && cartResult.data) {
    cartCount = cartResult.data.total_items
  }
  const itemWord = cartCount === 1 ? "item" : "items"
  const hasItems = cartCount > 0

  return (
    <Link
      to="/cart"
      aria-label={`Cart, ${cartCount} ${itemWord}`}
      className={actionStyle}
    >
      <span className="relative">
        <ShoppingBagIcon className="size-5" />
        {hasItems && <span className={countBadgeStyle}>{cartCount}</span>}
      </span>
    </Link>
  )
}

function CategoryMenu({ categoryList }: { categoryList: ApiCategory[] }) {
  return (
    <NavigationMenuItem>
      <NavigationMenuTrigger className={navLinkStyle}>
        Shop
      </NavigationMenuTrigger>
      <NavigationMenuContent>
        <ul className="grid w-lg grid-cols-2 gap-1 p-2">
          {toCategoryLinks(categoryList).map((category) => (
            <li key={category.to}>
              <NavigationMenuLink
                closeOnClick
                render={<Link to={category.to} />}
                className="flex-col items-start gap-0.5 rounded-lg p-4 hover:bg-muted focus:bg-muted focus-visible:inset-ring-2 focus-visible:inset-ring-ring"
              >
                <span className="text-base font-semibold tracking-tight">
                  {category.label}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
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

function MainNav({ categoryList }: { categoryList: ApiCategory[] }) {
  const linkList = navLinks.filter((link) => link.to !== "/shop")

  return (
    <NavigationMenu
      aria-label="Main"
      className="hidden max-w-none justify-start lg:flex"
    >
      <NavigationMenuList className="justify-start gap-0">
        <CategoryMenu categoryList={categoryList} />
        {linkList.map((link) => (
          <NavigationMenuItem key={link.to}>
            <NavigationMenuLink
              render={<NavLink to={link.to} />}
              className={navLinkStyle}
            >
              {link.label}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}

type HeaderProps = {
  categoryList: ApiCategory[]
  demoRole: UserRole
}

export function Header({ categoryList, demoRole }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background text-foreground">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6 lg:h-18">
        <div className="flex min-w-0 items-center gap-1 lg:gap-8">
          <MobileMenu categoryList={categoryList} />
          <Logo className="py-2 lg:text-2xl" />
          <MainNav categoryList={categoryList} />
        </div>

        <div className="-mr-3 flex shrink-0 items-center gap-0.5">
          <SearchPanel categoryList={categoryList} />
          <ThemeToggle className="hidden rounded-full sm:inline-flex" />
          <AccountMenu demoRole={demoRole} />
          <WishlistLink />
          <CartLink />
        </div>
      </div>
    </header>
  )
}
