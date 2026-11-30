export const defaultApiBaseUrl = "https://iqraastore.vercel.app/api/v1"

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string>
  ) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  cookie?: string | null
  idempotencyKey?: string
  acceptErrorBody?: (body: unknown) => boolean
}

function getBaseUrl() {
  if (import.meta.env.SSR) {
    return process.env.API_BASE_URL ?? defaultApiBaseUrl
  }
  return "/api/v1"
}

function readFirstMessage(value: unknown) {
  if (Array.isArray(value)) {
    return String(value[0])
  }
  return String(value)
}

const summaryKeys = [
  "is_valid",
  "is_ready_for_checkout",
  "subtotal",
  "discount_amount",
  "coupon_code",
  "delivery_method",
  "delivery_fee",
  "grand_total",
]

function readErrorBody(body: unknown) {
  const fieldErrors: Record<string, string> = {}
  let message = ""

  if (!body || typeof body !== "object") {
    return { message, fieldErrors }
  }

  for (const [key, value] of Object.entries(body)) {
    if (key === "detail" || key === "error" || key === "non_field_errors") {
      message = readFirstMessage(value)
    } else if (key === "errors" && Array.isArray(value)) {
      if (value.length > 0) {
        message = readFirstMessage(value)
      }
    } else if (key === "message") {
      if (message === "") {
        message = readFirstMessage(value)
      }
    } else if (summaryKeys.includes(key)) {
      continue
    } else if (key === "fields" && value && typeof value === "object") {
      for (const [field, fieldValue] of Object.entries(value)) {
        fieldErrors[field] = readFirstMessage(fieldValue)
      }
    } else {
      fieldErrors[key] = readFirstMessage(value)
    }
  }

  const firstFieldError = Object.values(fieldErrors)[0]
  if (message === "" && firstFieldError) {
    message = firstFieldError
  }

  return { message, fieldErrors }
}

function parseJson(text: string) {
  if (text === "") {
    return null
  }
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json"
  }
  if (options.cookie) {
    headers.Cookie = options.cookie
  }
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey
  }

  let body: string | undefined
  if (options.body !== undefined) {
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(`${getBaseUrl()}${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
      credentials: "same-origin",
    })
  } catch {
    throw new ApiError(
      "We couldn't reach the store. Check your connection and try again.",
      0,
      {}
    )
  }

  const responseBody = parseJson(await response.text())

  if (!response.ok && options.acceptErrorBody?.(responseBody)) {
    return responseBody as T
  }

  if (!response.ok) {
    const { message, fieldErrors } = readErrorBody(responseBody)
    throw new ApiError(
      message || "Something went wrong. Please try again.",
      response.status,
      fieldErrors
    )
  }

  return responseBody as T
}

export function isSignInError(error: unknown) {
  if (!(error instanceof ApiError)) {
    return false
  }
  return error.status === 401 || error.status === 403
}

export function isNotFoundError(error: unknown) {
  return error instanceof ApiError && error.status === 404
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }
  return "Something went wrong. Please try again."
}

export function getFieldErrors(error: unknown) {
  if (error instanceof ApiError) {
    return error.fieldErrors
  }
  return {}
}

export function toNumber(amount: string | number | null | undefined) {
  if (amount === null || amount === undefined) {
    return 0
  }
  return Number(amount)
}

type ListBody<Item> = Item[] | { results: Item[] }

export function readList<Item>(body: ListBody<Item>) {
  if (Array.isArray(body)) {
    return body
  }
  return body.results
}
