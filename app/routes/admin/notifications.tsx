import {
  BellIcon,
  CheckCheckIcon,
  MailIcon,
  MailOpenIcon,
  PackageIcon,
  ReceiptTextIcon,
  RotateCcwIcon,
  SettingsIcon,
  StoreIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"
import {
  data,
  Form,
  Link,
  redirect,
  useNavigation,
  useSearchParams,
} from "react-router"

import { FilterSelect } from "~/components/shared/filter-select"
import { Button, buttonVariants } from "~/components/ui/button"
import { notificationList } from "~/lib/mock-data/notifications"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { AdminNotification, NotificationType } from "~/lib/types"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/notifications"

const timeZone = "Asia/Kolkata"

const typeOptions = [
  { label: "All types", value: "all" },
  { label: "Shops", value: "shop" },
  { label: "Products", value: "product" },
  { label: "Orders", value: "order" },
  { label: "Refunds", value: "refund" },
  { label: "Payouts", value: "payout" },
  { label: "System", value: "system" },
]

const iconByType: Record<NotificationType, LucideIcon> = {
  shop: StoreIcon,
  product: PackageIcon,
  order: ReceiptTextIcon,
  refund: RotateCcwIcon,
  payout: WalletIcon,
  system: SettingsIcon,
}

type NotificationRow = {
  id: string
  type: NotificationType
  title: string
  message: string
  isRead: boolean
  timeText: string
}

type NotificationGroup = {
  label: string
  notifications: NotificationRow[]
}

function getDayKey(date: Date) {
  return date.toLocaleDateString("en-CA", { timeZone })
}

function getTimeText(date: Date, isRecent: boolean) {
  if (isRecent) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone,
    })
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  })
}

function getGroupLabel(dayKey: string, todayKey: string, yesterdayKey: string) {
  if (dayKey === todayKey) {
    return "Today"
  }
  if (dayKey === yesterdayKey) {
    return "Yesterday"
  }
  return "Earlier"
}

function groupNotifications(notifications: AdminNotification[]) {
  const now = new Date()
  const todayKey = getDayKey(now)
  const yesterdayKey = getDayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000))

  const groups: NotificationGroup[] = []
  for (const notification of notifications) {
    const createdAt = new Date(notification.createdAt)
    const dayKey = getDayKey(createdAt)
    const label = getGroupLabel(dayKey, todayKey, yesterdayKey)

    let group = groups.find((group) => group.label === label)
    if (!group) {
      group = { label, notifications: [] }
      groups.push(group)
    }
    group.notifications.push({
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      timeText: getTimeText(createdAt, label !== "Earlier"),
    })
  }
  return groups
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const isUnreadOnly = url.searchParams.get("show") === "unread"
  const type = url.searchParams.get("type") ?? "all"

  const matchingNotifications = notificationList
    .filter((notification) => !isUnreadOnly || !notification.isRead)
    .filter((notification) => type === "all" || notification.type === type)
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))

  const unreadCount = notificationList.filter(
    (notification) => !notification.isRead
  ).length

  return {
    groups: groupNotifications(matchingNotifications),
    matchingCount: matchingNotifications.length,
    unreadCount,
    allNotificationCount: notificationList.length,
    isUnreadOnly,
  }
}

function getPageUrl(request: Request) {
  const url = new URL(request.url)
  return `/admin/notifications${url.search}`
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const intent = String(formData.get("intent") ?? "")

  if (intent === "read-all") {
    for (const notification of notificationList) {
      notification.isRead = true
    }
    return redirect(getPageUrl(request))
  }

  const notificationId = String(formData.get("notificationId") ?? "")
  const notification = notificationList.find(
    (notification) => notification.id === notificationId
  )
  if (!notification) {
    throw data("Notification not found", { status: 404 })
  }

  if (intent === "open") {
    notification.isRead = true
    return redirect(notification.linkTo)
  }
  if (intent === "toggle-read") {
    notification.isRead = !notification.isRead
    return redirect(getPageUrl(request))
  }

  throw data("Unknown action", { status: 400 })
}

export function meta() {
  return [{ title: "Notifications | Iqraa Mart" }]
}

function ViewTabs({
  isUnreadOnly,
  unreadCount,
}: {
  isUnreadOnly: boolean
  unreadCount: number
}) {
  const [searchParams] = useSearchParams()

  const allParams = new URLSearchParams(searchParams)
  allParams.delete("show")
  const unreadParams = new URLSearchParams(searchParams)
  unreadParams.set("show", "unread")

  const tabs = [
    { label: "All", search: allParams.toString(), isActive: !isUnreadOnly },
    {
      label: `Unread (${unreadCount})`,
      search: unreadParams.toString(),
      isActive: isUnreadOnly,
    },
  ]

  return (
    <nav aria-label="Show notifications" className="flex gap-1">
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          to={`?${tab.search}`}
          preventScrollReset
          aria-current={tab.isActive ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: tab.isActive ? "secondary" : "ghost" }),
            "h-11 px-3 text-sm tabular-nums md:h-9"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}

function NotificationItem({ notification }: { notification: NotificationRow }) {
  const navigation = useNavigation()
  const isBusy =
    navigation.state !== "idle" &&
    navigation.formData?.get("notificationId") === notification.id
  const Icon = iconByType[notification.type]

  let toggleLabel = `Mark "${notification.title}" as read`
  let ToggleIcon = MailOpenIcon
  if (notification.isRead) {
    toggleLabel = `Mark "${notification.title}" as unread`
    ToggleIcon = MailIcon
  }

  return (
    <li
      className={cn(
        "flex items-start gap-3 px-4 py-4",
        !notification.isRead && "bg-secondary/40"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md",
          notification.isRead
            ? "bg-muted text-muted-foreground"
            : "bg-secondary text-secondary-foreground"
        )}
      >
        <Icon className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="open" />
          <input type="hidden" name="notificationId" value={notification.id} />
          <button
            type="submit"
            disabled={isBusy}
            className={cn(
              "flex min-h-6 items-center gap-2 text-left text-sm underline-offset-4",
              notification.isRead ? "font-medium" : "font-semibold",
              "outline-none hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            {!notification.isRead && (
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-accent"
              />
            )}
            {notification.title}
            {!notification.isRead && <span className="sr-only">(unread)</span>}
          </button>
        </Form>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {notification.message}
        </p>
        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
          {notification.timeText}
        </p>
      </div>

      <Form method="post" preventScrollReset>
        <input type="hidden" name="intent" value="toggle-read" />
        <input type="hidden" name="notificationId" value={notification.id} />
        <Button
          type="submit"
          variant="ghost"
          disabled={isBusy}
          aria-label={toggleLabel}
          title={notification.isRead ? "Mark as unread" : "Mark as read"}
          className="size-11 p-0 md:size-9"
        >
          <ToggleIcon aria-hidden="true" />
        </Button>
      </Form>
    </li>
  )
}

function EmptyState({ isUnreadOnly }: { isUnreadOnly: boolean }) {
  if (isUnreadOnly) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <CheckCheckIcon
          aria-hidden="true"
          className="mx-auto size-8 text-muted-foreground"
        />
        <h2 className="mt-3 text-lg font-medium">You're all caught up</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          There are no unread notifications here.
        </p>
      </div>
    )
  }
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No notifications of this type</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose a different type to see more.
      </p>
      <Link
        to="/admin/notifications"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Show all notifications
      </Link>
    </div>
  )
}

function NoNotificationsYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <BellIcon
        aria-hidden="true"
        className="mx-auto size-8 text-muted-foreground"
      />
      <h2 className="mt-3 text-lg font-medium">No notifications yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        New shops, orders and refund requests will show up here.
      </p>
    </div>
  )
}

export default function AdminNotifications({
  loaderData,
}: Route.ComponentProps) {
  const navigation = useNavigation()
  const isMarkingAll =
    navigation.state === "submitting" &&
    navigation.formData?.get("intent") === "read-all"

  let unreadText = "No unread notifications"
  if (loaderData.unreadCount === 1) {
    unreadText = "1 unread notification"
  } else if (loaderData.unreadCount > 1) {
    unreadText = `${loaderData.unreadCount} unread notifications`
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Notifications
          </h1>
          <p role="status" className="mt-1 text-muted-foreground">
            {unreadText}
          </p>
        </div>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="read-all" />
          <Button
            type="submit"
            variant="outline"
            disabled={loaderData.unreadCount === 0 || isMarkingAll}
            className={buttonSizeStyle}
          >
            <CheckCheckIcon aria-hidden="true" />
            {isMarkingAll ? "Saving..." : "Mark all as read"}
          </Button>
        </Form>
      </div>

      {loaderData.allNotificationCount === 0 ? (
        <NoNotificationsYet />
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ViewTabs
              isUnreadOnly={loaderData.isUnreadOnly}
              unreadCount={loaderData.unreadCount}
            />
            <FilterSelect
              label="Filter by type"
              paramName="type"
              options={typeOptions}
            />
          </div>

          <div className="mt-4 flex flex-col gap-6">
            {loaderData.matchingCount === 0 ? (
              <EmptyState isUnreadOnly={loaderData.isUnreadOnly} />
            ) : (
              loaderData.groups.map((group) => (
                <section
                  key={group.label}
                  aria-labelledby={`group-${group.label}`}
                >
                  <h2
                    id={`group-${group.label}`}
                    className="mb-2 text-sm font-medium text-muted-foreground"
                  >
                    {group.label}
                  </h2>
                  <ul className="divide-y overflow-hidden rounded-xl border bg-card text-card-foreground">
                    {group.notifications.map((notification) => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load notifications
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link
        to="/admin/dashboard"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to dashboard
      </Link>
    </div>
  )
}
