import type { Banner, BannerPlacement, BannerStatus } from "~/lib/types"

export type BannerFormValues = {
  name: string
  placement: string
  headline: string
  message: string
  buttonLabel: string
  linkTo: string
  imageUrl: string
  startsOn: string
  endsOn: string
  isActive: boolean
}

export type BannerFieldErrors = Record<string, string>

export function getToday() {
  return new Date().toISOString().slice(0, 10)
}

export function getEmptyBannerValues() {
  const values: BannerFormValues = {
    name: "",
    placement: "homepage",
    headline: "",
    message: "",
    buttonLabel: "",
    linkTo: "",
    imageUrl: "",
    startsOn: getToday(),
    endsOn: "",
    isActive: true,
  }
  return values
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

export function readBannerForm(formData: FormData) {
  const values: BannerFormValues = {
    name: readText(formData, "name"),
    placement: readText(formData, "placement"),
    headline: readText(formData, "headline"),
    message: readText(formData, "message"),
    buttonLabel: readText(formData, "buttonLabel"),
    linkTo: readText(formData, "linkTo"),
    imageUrl: readText(formData, "imageUrl"),
    startsOn: readText(formData, "startsOn"),
    endsOn: readText(formData, "endsOn"),
    isActive: formData.get("isActive") === "on",
  }
  return values
}

export function toBannerFormValues(banner: Banner) {
  const values: BannerFormValues = {
    name: banner.name,
    placement: banner.placement,
    headline: banner.headline,
    message: banner.message,
    buttonLabel: banner.buttonLabel,
    linkTo: banner.linkTo,
    imageUrl: banner.imageUrl,
    startsOn: banner.startsOn,
    endsOn: banner.endsOn,
    isActive: banner.isActive,
  }
  return values
}

function isBannerPlacement(value: string) {
  return value === "homepage" || value === "announcement"
}

export function toPlacement(value: string) {
  let placement: BannerPlacement = "homepage"
  if (value === "announcement") {
    placement = "announcement"
  }
  return placement
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  return !Number.isNaN(new Date(value).getTime())
}

function isValidImageUrl(imageUrl: string) {
  try {
    const url = new URL(imageUrl)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

export function getBannerErrors(values: BannerFormValues) {
  const fieldErrors: BannerFieldErrors = {}

  if (values.name.length < 2 || values.name.length > 60) {
    fieldErrors.name = "Enter a name from 2 to 60 characters."
  }
  if (!isBannerPlacement(values.placement)) {
    fieldErrors.placement = "Choose where the banner shows."
  }
  if (values.headline.length < 2 || values.headline.length > 80) {
    fieldErrors.headline = "Enter a headline from 2 to 80 characters."
  }
  if (values.message.length > 160) {
    fieldErrors.message = "Keep the message under 160 characters."
  }
  if (values.buttonLabel.length < 2 || values.buttonLabel.length > 24) {
    fieldErrors.buttonLabel = "Enter a button label from 2 to 24 characters."
  }
  if (!values.linkTo.startsWith("/") || values.linkTo.length > 200) {
    fieldErrors.linkTo =
      "Enter a page in this store, like /shop or /new-arrivals."
  }

  if (values.placement === "homepage") {
    if (values.imageUrl.length > 500 || !isValidImageUrl(values.imageUrl)) {
      fieldErrors.imageUrl = "Enter a full image link that starts with https://"
    }
  }

  if (!isValidDate(values.startsOn)) {
    fieldErrors.startsOn = "Choose a start date."
  }
  if (values.endsOn !== "") {
    if (!isValidDate(values.endsOn)) {
      fieldErrors.endsOn = "Choose a valid end date or leave it empty."
    } else if (values.endsOn < values.startsOn) {
      fieldErrors.endsOn = "The end date can't be before the start date."
    }
  }

  return fieldErrors
}

export function getBannerStatus(banner: Banner): BannerStatus {
  const today = getToday()
  if (!banner.isActive) {
    return "off"
  }
  if (banner.startsOn > today) {
    return "scheduled"
  }
  if (banner.endsOn !== "" && banner.endsOn < today) {
    return "ended"
  }
  return "live"
}
