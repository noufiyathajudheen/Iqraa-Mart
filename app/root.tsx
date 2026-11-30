import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteLoaderData,
} from "react-router"

import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { useState } from "react"
import { Provider } from "react-redux"

import { Toaster } from "~/components/ui/toast"
import { isSignInError } from "~/lib/api/client"
import { getProfile } from "~/lib/api/customer"
import { signedOut, toAuthUser } from "~/store/auth-slice"
import { createStore } from "~/store/store"
import type { Route } from "./+types/root"
import "./app.css"

async function loadSignedInUser(cookieHeader: string) {
  if (!cookieHeader.includes("sessionid=")) {
    return null
  }
  try {
    const profile = await getProfile(cookieHeader)
    return toAuthUser(profile)
  } catch {
    return null
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const cookieHeader = request.headers.get("Cookie") ?? ""
  const isDark = cookieHeader.includes("theme=dark")
  const user = await loadSignedInUser(cookieHeader)
  return { theme: isDark ? "dark" : "light", user }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const rootData = useRouteLoaderData<typeof loader>("root")
  const themeClass = rootData?.theme === "dark" ? "dark" : ""

  return (
    <html lang="en" className={themeClass} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App({ loaderData }: Route.ComponentProps) {
  const [store] = useState(() => createStore(loaderData.user))
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60 * 1000, retry: false },
        },
        queryCache: new QueryCache({
          onError(error) {
            if (isSignInError(error)) {
              store.dispatch(signedOut())
            }
          },
        }),
      })
  )

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <Toaster>
          <Outlet />
        </Toaster>
      </QueryClientProvider>
    </Provider>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!"
  let details = "An unexpected error occurred."
  let stack: string | undefined

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error"
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message
    stack = error.stack
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 md:py-24">
      <p className="text-sm font-medium text-destructive tabular-nums">
        {message}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="mt-3 text-muted-foreground">{details}</p>
      <a
        href="/"
        className="mt-6 inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
      >
        Back to the store
      </a>
      {stack && (
        <pre className="mt-8 w-full overflow-x-auto rounded-lg border bg-muted p-4 text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  )
}
