import {
  ArrowLeftIcon,
  BellIcon,
  ChartColumnIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  PackageIcon,
  PercentIcon,
  ReceiptTextIcon,
  RotateCcwIcon,
  SettingsIcon,
  StarIcon,
  StoreIcon,
  UsersIcon,
  WalletIcon,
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
import type { Route } from "./+types/admin-layout"
import { ThemeToggle } from "~/components/shared/theme-toggle"

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  return null
}

const linkGroups = [
  {
    label: "Overview",
    links: [
      {
        label: "Dashboard",
        to: "/admin/dashboard",
        icon: LayoutDashboardIcon,
      },
      { label: "Notifications", to: "/admin/notifications", icon: BellIcon },
      { label: "Reports", to: "/admin/reports", icon: ChartColumnIcon },
    ],
  },
  {
    label: "Marketplace",
    links: [
      { label: "Users", to: "/admin/users", icon: UsersIcon },
      { label: "Vendors", to: "/admin/vendors", icon: StoreIcon },
      { label: "Products", to: "/admin/products", icon: PackageIcon },
      { label: "Orders", to: "/admin/orders", icon: ReceiptTextIcon },
      { label: "Reviews", to: "/admin/reviews", icon: StarIcon },
      { label: "Banners", to: "/admin/banners", icon: MegaphoneIcon },
    ],
  },
  {
    label: "Money",
    links: [
      { label: "Refunds", to: "/admin/refunds", icon: RotateCcwIcon },
      { label: "Payouts", to: "/admin/payouts", icon: WalletIcon },
      { label: "Commission", to: "/admin/commission", icon: PercentIcon },
    ],
  },
  {
    label: "Account",
    links: [{ label: "Settings", to: "/admin/settings", icon: SettingsIcon }],
  },
]

const sidebarLinkStyle = "h-11 text-sm md:h-8"

function AdminSidebar() {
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
            Admin
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Admin dashboard">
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

export default function AdminLayout() {
  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background px-4 md:px-6">
          <SidebarTrigger className="-ml-2.5 size-11 [&_svg]:size-5" />
          <p className="flex-1 text-sm text-muted-foreground">
            Admin dashboard
          </p>
          <ThemeToggle className="-mr-2.5" />
        </header>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
