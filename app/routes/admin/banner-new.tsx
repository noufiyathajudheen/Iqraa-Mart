import { ArrowLeftIcon } from "lucide-react"
import { data, Link, redirect } from "react-router"

import { BannerForm } from "~/components/shared/banner-form"
import {
  getBannerErrors,
  getEmptyBannerValues,
  readBannerForm,
  toPlacement,
} from "~/lib/banner-form"
import { bannerList } from "~/lib/mock-data/banners"
import { requireDemoRole } from "~/lib/session.server"
import type { Route } from "./+types/banner-new"
import { PageHeader } from "~/components/shared/page-header"

export async function loader({ request }: Route.LoaderArgs) {
  await requireDemoRole(request, "admin")
  return null
}

export async function action({ request }: Route.ActionArgs) {
  await requireDemoRole(request, "admin")
  const formData = await request.formData()
  const values = readBannerForm(formData)
  const fieldErrors = getBannerErrors(values)
  if (Object.keys(fieldErrors).length > 0) {
    return data({ values, fieldErrors }, { status: 400 })
  }

  const placement = toPlacement(values.placement)
  bannerList.push({
    id: crypto.randomUUID(),
    name: values.name,
    placement,
    headline: values.headline,
    message: placement === "homepage" ? values.message : "",
    buttonLabel: values.buttonLabel,
    linkTo: values.linkTo,
    imageUrl: placement === "homepage" ? values.imageUrl : "",
    startsOn: values.startsOn,
    endsOn: values.endsOn,
    isActive: values.isActive,
  })

  return redirect("/admin/banners?saved=added")
}

export function meta() {
  return [{ title: "Add banner | Iqraa Mart" }]
}

export default function NewBanner({ actionData }: Route.ComponentProps) {
  const values = actionData ? actionData.values : getEmptyBannerValues()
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
      <PageHeader
        title="Add banner"
        description="The preview updates as you type."
        className="mt-2 mb-6"
      />
      <BannerForm
        values={values}
        fieldErrors={fieldErrors}
        submitLabel="Add banner"
      />
    </div>
  )
}
