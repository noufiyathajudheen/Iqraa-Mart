import {
  CircleCheckIcon,
  ImageIcon,
  MegaphoneIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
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
import { Badge } from "~/components/ui/badge"
import { Button, buttonVariants } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { getBannerStatus } from "~/lib/banner-form"
import { bannerList } from "~/lib/mock-data/banners"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Banner, BannerPlacement, BannerStatus } from "~/lib/types"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/banners"

const placementOptions = [
  { label: "All placements", value: "all" },
  { label: "Homepage banners", value: "homepage" },
  { label: "Announcement bars", value: "announcement" },
]

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Live", value: "live" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Ended", value: "ended" },
  { label: "Turned off", value: "off" },
]

const savedMessageByKey: Record<string, string> = {
  added: "Banner added.",
  updated: "Banner saved.",
  deleted: "Banner deleted.",
  "turned-on": "Banner turned on.",
  "turned-off": "Banner turned off. It won't show until you turn it on.",
}

type BannerRow = {
  id: string
  name: string
  placement: BannerPlacement
  headline: string
  imageUrl: string
  startsOn: string
  endsOn: string
  isActive: boolean
  status: BannerStatus
}

function toBannerRow(banner: Banner) {
  const row: BannerRow = {
    id: banner.id,
    name: banner.name,
    placement: banner.placement,
    headline: banner.headline,
    imageUrl: banner.imageUrl,
    startsOn: banner.startsOn,
    endsOn: banner.endsOn,
    isActive: banner.isActive,
    status: getBannerStatus(banner),
  }
  return row
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")

  const url = new URL(request.url)
  const placement = url.searchParams.get("placement") ?? "all"
  const status = url.searchParams.get("status") ?? "all"

  const bannerRows = bannerList
    .map(toBannerRow)
    .filter((row) => placement === "all" || row.placement === placement)
    .filter((row) => status === "all" || row.status === status)
    .sort((first, second) => second.startsOn.localeCompare(first.startsOn))

  const selectedId = url.searchParams.get("delete")
  const bannerToDelete = bannerList.find((banner) => banner.id === selectedId)

  const liveCount = bannerList.filter(
    (banner) => getBannerStatus(banner) === "live"
  ).length

  return {
    bannerRows,
    bannerToDelete: bannerToDelete ? toBannerRow(bannerToDelete) : null,
    liveCount,
    allBannerCount: bannerList.length,
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

function getListUrl(request: Request, savedKey: string) {
  const url = new URL(request.url)
  url.searchParams.delete("delete")
  url.searchParams.set("saved", savedKey)
  return `/admin/banners?${url.searchParams.toString()}`
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const intent = String(formData.get("intent") ?? "")
  const bannerId = String(formData.get("bannerId") ?? "")

  const banner = bannerList.find((banner) => banner.id === bannerId)
  if (!banner) {
    throw data("Banner not found", { status: 404 })
  }

  if (intent === "toggle") {
    banner.isActive = !banner.isActive
    return redirect(
      getListUrl(request, banner.isActive ? "turned-on" : "turned-off")
    )
  }

  if (intent === "delete") {
    bannerList.splice(bannerList.indexOf(banner), 1)
    return redirect(getListUrl(request, "deleted"))
  }

  throw data("Unknown action", { status: 400 })
}

export function meta() {
  return [{ title: "Banners | Iqraa Mart" }]
}

const badgeSizeStyle = "h-6 px-2.5 text-xs"

function BannerStatusBadge({ status }: { status: BannerStatus }) {
  if (status === "live") {
    return <Badge className={badgeSizeStyle}>Live</Badge>
  }
  if (status === "scheduled") {
    return (
      <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
        Scheduled
      </Badge>
    )
  }
  if (status === "ended") {
    return (
      <Badge variant="secondary" className={badgeSizeStyle}>
        Ended
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className={badgeSizeStyle}>
      Turned off
    </Badge>
  )
}

function getScheduleText(banner: BannerRow) {
  if (banner.endsOn === "") {
    return `From ${formatDate(banner.startsOn)}, no end date`
  }
  return `${formatDate(banner.startsOn)} – ${formatDate(banner.endsOn)}`
}

function BannerThumbnail({ banner }: { banner: BannerRow }) {
  if (banner.placement === "announcement") {
    return (
      <span className="flex aspect-video w-24 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:w-36">
        <MegaphoneIcon aria-hidden="true" className="size-6" />
      </span>
    )
  }
  if (!banner.imageUrl) {
    return (
      <span className="flex aspect-video w-24 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:w-36">
        <ImageIcon aria-hidden="true" className="size-6" />
      </span>
    )
  }
  return (
    <img
      src={banner.imageUrl}
      alt=""
      loading="lazy"
      className="aspect-video w-24 shrink-0 rounded-lg bg-muted object-cover sm:w-36"
    />
  )
}

function BannerCard({ banner }: { banner: BannerRow }) {
  const [searchParams] = useSearchParams()
  const navigation = useNavigation()
  const isToggling =
    navigation.state === "submitting" &&
    navigation.formData?.get("bannerId") === banner.id &&
    navigation.formData?.get("intent") === "toggle"

  const deleteParams = new URLSearchParams(searchParams)
  deleteParams.delete("saved")
  deleteParams.set("delete", banner.id)

  let toggleLabel = "Turn on"
  if (banner.isActive) {
    toggleLabel = "Turn off"
  }
  if (isToggling) {
    toggleLabel = "Saving..."
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
        <BannerThumbnail banner={banner} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">{banner.name}</h2>
            <BannerStatusBadge status={banner.status} />
          </div>
          <p className="mt-1 text-sm">{banner.headline}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {banner.placement === "homepage"
              ? "Homepage banner"
              : "Announcement bar"}
            <span aria-hidden="true"> · </span>
            {getScheduleText(banner)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="toggle" />
          <input type="hidden" name="bannerId" value={banner.id} />
          <Button
            type="submit"
            variant="outline"
            disabled={isToggling}
            aria-label={`${toggleLabel} ${banner.name}`}
            className="h-11 px-3 text-sm md:h-9"
          >
            {toggleLabel}
          </Button>
        </Form>
        <Link
          to={`/admin/banners/${banner.id}/edit`}
          aria-label={`Edit ${banner.name}`}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "size-11 p-0 md:size-9"
          )}
        >
          <PencilIcon aria-hidden="true" />
        </Link>
        <Link
          to={`?${deleteParams.toString()}`}
          preventScrollReset
          aria-label={`Delete ${banner.name}`}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "size-11 p-0 text-destructive md:size-9"
          )}
        >
          <Trash2Icon aria-hidden="true" />
        </Link>
      </div>
    </li>
  )
}

function DeleteBannerDialog({ banner }: { banner: BannerRow }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const isDeleting = navigation.state === "submitting"

  function closeDialog() {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete("delete")
    nextParams.delete("saved")
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <Dialog open onOpenChange={closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Delete {banner.name}?
          </DialogTitle>
          <DialogDescription className="text-sm">
            The banner is removed for good. To hide it for now, turn it off
            instead.
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="delete" />
          <input type="hidden" name="bannerId" value={banner.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Keep banner
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={isDeleting}
              className={buttonSizeStyle}
            >
              {isDeleting ? "Deleting..." : "Delete banner"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function NoBannersYet() {
  return (
    <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
      <MegaphoneIcon
        aria-hidden="true"
        className="mx-auto size-8 text-muted-foreground"
      />
      <h2 className="mt-3 text-lg font-medium">No banners yet</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Add a homepage banner or an announcement bar to promote a sale.
      </p>
      <Link
        to="/admin/banners/new"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        <PlusIcon aria-hidden="true" />
        Add banner
      </Link>
    </div>
  )
}

function NoMatchingBanners() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <h2 className="text-lg font-medium">No banners match these filters</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Try a different placement or status.
      </p>
      <Link
        to="/admin/banners"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-5")}
      >
        Clear filters
      </Link>
    </div>
  )
}

export default function AdminBanners({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams()
  const hasActiveFilters =
    searchParams.has("placement") || searchParams.has("status")
  const savedMessage = savedMessageByKey[loaderData.savedKey]
  const bannerCount = loaderData.bannerRows.length

  let liveText = "No banners are live right now"
  if (loaderData.liveCount === 1) {
    liveText = "1 banner is live right now"
  } else if (loaderData.liveCount > 1) {
    liveText = `${loaderData.liveCount} banners are live right now`
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Banners
          </h1>
          <p className="mt-1 text-muted-foreground">
            Promote sales and news on the homepage and above the store header.
            Sample data.
          </p>
        </div>
        <Link
          to="/admin/banners/new"
          className={cn(buttonVariants(), buttonSizeStyle, "self-start")}
        >
          <PlusIcon aria-hidden="true" />
          Add banner
        </Link>
      </div>

      {savedMessage && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          {savedMessage}
        </p>
      )}

      {loaderData.allBannerCount === 0 ? (
        <NoBannersYet />
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:flex">
            <FilterSelect
              label="Filter by placement"
              paramName="placement"
              options={placementOptions}
            />
            <FilterSelect
              label="Filter by status"
              paramName="status"
              options={statusOptions}
            />
          </div>

          <div className="mt-4 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-sm text-muted-foreground">
              {liveText}
            </p>
            {hasActiveFilters && (
              <Link
                to="/admin/banners"
                className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Clear all
              </Link>
            )}
          </div>

          {bannerCount === 0 ? (
            <NoMatchingBanners />
          ) : (
            <ul aria-label="Banners" className="flex flex-col gap-3">
              {loaderData.bannerRows.map((banner) => (
                <BannerCard key={banner.id} banner={banner} />
              ))}
            </ul>
          )}
        </>
      )}

      {loaderData.bannerToDelete && (
        <DeleteBannerDialog banner={loaderData.bannerToDelete} />
      )}
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load banners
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
