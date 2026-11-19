import { ArrowLeftIcon } from "lucide-react"
import { data, isRouteErrorResponse, Link, redirect } from "react-router"

import { BannerForm } from "~/components/shared/banner-form"
import { buttonVariants } from "~/components/ui/button"
import {
  getBannerErrors,
  readBannerForm,
  toBannerFormValues,
  toPlacement,
} from "~/lib/banner-form"
import { bannerList } from "~/lib/mock-data/banners"
import { requireDemoRole } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/banner-edit"

function findBanner(bannerId: string) {
  const banner = bannerList.find((banner) => banner.id === bannerId)
  if (!banner) {
    throw data("Banner not found", { status: 404 })
  }
  return banner
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  const banner = findBanner(params.bannerId)
  return {
    bannerName: banner.name,
    values: toBannerFormValues(banner),
  }
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const banner = findBanner(params.bannerId)
  const formData = await request.formData()
  const values = readBannerForm(formData)
  const fieldErrors = getBannerErrors(values)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  const placement = toPlacement(values.placement)
  banner.name = values.name
  banner.placement = placement
  banner.headline = values.headline
  banner.message = placement === "homepage" ? values.message : ""
  banner.buttonLabel = values.buttonLabel
  banner.linkTo = values.linkTo
  banner.imageUrl = placement === "homepage" ? values.imageUrl : ""
  banner.startsOn = values.startsOn
  banner.endsOn = values.endsOn
  banner.isActive = values.isActive

  return redirect("/admin/banners?saved=updated")
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "Banner not found | Iqraa Mart" }]
  }
  return [{ title: `Edit ${loaderData.bannerName} | Iqraa Mart` }]
}

export default function EditBanner({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const values = actionData ? actionData.values : loaderData.values
  const fieldErrors = actionData ? actionData.fieldErrors : {}

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:py-8">
      <Link
        to="/admin/banners"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to banners
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight break-words md:text-3xl">
        Edit {loaderData.bannerName}
      </h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        The preview updates as you type.
      </p>
      <BannerForm
        values={values}
        fieldErrors={fieldErrors}
        submitLabel="Save banner"
      />
    </div>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isNotFound ? "Banner not found" : "We couldn't load this banner"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isNotFound
          ? "It may have been deleted."
          : "Please refresh the page or try again in a moment."}
      </p>
      <Link
        to="/admin/banners"
        className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}
      >
        Back to banners
      </Link>
    </div>
  )
}
