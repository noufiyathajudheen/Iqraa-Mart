import { defaultApiBaseUrl } from "~/lib/api/client"
import type { Route } from "./+types/api-proxy"

const requestHeadersToForward = [
  "accept",
  "content-type",
  "cookie",
  "idempotency-key",
]

const responseHeadersToForward = ["content-type", "content-disposition"]

function readCookie(cookieHeader: string, name: string) {
  for (const part of cookieHeader.split(";")) {
    const [key, value] = part.trim().split("=")
    if (key === name) {
      return value ?? ""
    }
  }
  return ""
}

function makeCookieLocal(setCookie: string, isSecurePage: boolean) {
  const cookieParts: string[] = []
  for (const rawPart of setCookie.split(";")) {
    const part = rawPart.trim()
    const lowerPart = part.toLowerCase()
    if (lowerPart.startsWith("domain=")) {
      continue
    }
    if (!isSecurePage && lowerPart === "secure") {
      continue
    }
    if (!isSecurePage && lowerPart === "samesite=none") {
      cookieParts.push("SameSite=Lax")
      continue
    }
    cookieParts.push(part)
  }
  return cookieParts.join("; ")
}

async function forwardToApi(request: Request) {
  const apiBaseUrl = process.env.API_BASE_URL ?? defaultApiBaseUrl
  const apiOrigin = new URL(apiBaseUrl).origin
  const pageUrl = new URL(request.url)
  const apiPath = pageUrl.pathname.replace("/api/v1", "")

  const headers = new Headers()
  for (const name of requestHeadersToForward) {
    const value = request.headers.get(name)
    if (value) {
      headers.set(name, value)
    }
  }

  const csrfToken = readCookie(request.headers.get("cookie") ?? "", "csrftoken")
  if (csrfToken) {
    headers.set("X-CSRFToken", csrfToken)
  }
  headers.set("Origin", apiOrigin)
  headers.set("Referer", `${apiOrigin}/`)

  let body: ArrayBuffer | undefined
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer()
  }

  const apiResponse = await fetch(`${apiBaseUrl}${apiPath}${pageUrl.search}`, {
    method: request.method,
    headers,
    body,
  })

  const responseHeaders = new Headers()
  for (const name of responseHeadersToForward) {
    const value = apiResponse.headers.get(name)
    if (value) {
      responseHeaders.set(name, value)
    }
  }

  const isSecurePage = pageUrl.protocol === "https:"
  for (const setCookie of apiResponse.headers.getSetCookie()) {
    responseHeaders.append(
      "Set-Cookie",
      makeCookieLocal(setCookie, isSecurePage)
    )
  }

  let responseBody: ArrayBuffer | null = null
  if (apiResponse.status !== 204 && apiResponse.status !== 304) {
    responseBody = await apiResponse.arrayBuffer()
  }

  return new Response(responseBody, {
    status: apiResponse.status,
    headers: responseHeaders,
  })
}

export function loader({ request }: Route.LoaderArgs) {
  return forwardToApi(request)
}

export function action({ request }: Route.ActionArgs) {
  return forwardToApi(request)
}
