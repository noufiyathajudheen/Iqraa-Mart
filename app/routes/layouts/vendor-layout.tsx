import {
  ArrowLeftIcon,
  BanknoteIcon,
  LayoutDashboardIcon,
  MessageSquareTextIcon,
  PackageIcon,
  PercentIcon,
  ReceiptTextIcon,
  SettingsIcon,
  StoreIcon,
  WalletIcon,
  WarehouseIcon,
} from "lucide-react"
import { Link, NavLink, Outlet, useLocation } from "react-router"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "~/components/ui/sidebar"
import { Logo } from "~/components/shared/logo"
import { requireDemoRole } from "~/lib/session.server"
import type { Route } from "./+types/vendor-layout"
import { ThemeToggle } from "~/components/shared/theme-toggle"

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "vendor")
  return null
}

const linkGroups = [
  {
    label: "Shop",
    links: [
      {
        label: "Dashboard",
        to: "/vendor/dashboard",
        icon: LayoutDashboardIcon,
      },
      { label: "Products", to: "/vendor/products", icon: PackageIcon },
      { label: "Inventory", to: "/vendor/inventory", icon: WarehouseIcon },
      { label: "Orders", to: "/vendor/orders", icon: ReceiptTextIcon },
      {
        label: "Reviews",
        to: "/vendor/reviews",
        icon: MessageSquareTextIcon,
      },
    ],
  },
  {
    label: "Money",
    links: [
      { label: "Earnings", to: "/vendor/earnings", icon: WalletIcon },
      { label: "Commission", to: "/vendor/commission", icon: PercentIcon },
      { label: "Payouts", to: "/vendor/payouts", icon: BanknoteIcon },
    ],
  },
  {
    label: "Account",
    links: [
      { label: "Store profile", to: "/vendor/store", icon: StoreIcon },
      { label: "Settings", to: "/vendor/settings", icon: SettingsIcon },
    ],
  },
]

const sidebarLinkStyle = "h-11 text-sm md:h-8"

function VendorSidebar() {
  const location = useLocation()
  const { setOpenMobile } = useSidebar()

  function closeMobileSidebar() {
    setOpenMobile(false)
  }

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex h-10 items-center justify-between gap-2 px-2">
          <Logo onClick={closeMobileSidebar} />
          <span className="rounded-sm bg-foreground px-1.5 py-0.5 text-xs font-semibold text-background">
            Vendor
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Vendor dashboard">
          {linkGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.links.map((link) => (
                    <SidebarMenuItem key={link.to}>
                      <SidebarMenuButton
                        className={sidebarLinkStyle}
                        isActive={location.pathname.startsWith(link.to)}
                        render={
                          <NavLink to={link.to} onClick={closeMobileSidebar} />
                        }
                      >
                        <link.icon />
                        {link.label}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className={sidebarLinkStyle}
              render={<Link to="/" onClick={closeMobileSidebar} />}
            >
              <ArrowLeftIcon />
              Back to store
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export default function VendorLayout() {
  return (
    <SidebarProvider>
      <VendorSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background px-4 md:px-6">
          <SidebarTrigger className="-ml-2.5 size-11 [&_svg]:size-5" />
          <p className="flex-1 text-sm text-muted-foreground">
            Vendor dashboard
          </p>
          <ThemeToggle className="-mr-2.5" />
        </header>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
