import { useMutation, useQueryClient } from "@tanstack/react-query"
import { CircleAlertIcon, EyeIcon, EyeOffIcon } from "lucide-react"
import { useState } from "react"
import {
  data,
  Form,
  Link,
  redirect,
  useNavigate,
  useNavigation,
  useSearchParams,
} from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { toast } from "~/components/ui/toast"
import { login } from "~/lib/api/auth"
import { getErrorMessage } from "~/lib/api/client"
import { demoUserList } from "~/lib/mock-data/users"
import { commitShopperSession, getShopperSession } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import { signedIn, toAuthUser } from "~/store/auth-slice"
import { useAppDispatch } from "~/store/store"
import type { Route } from "./+types/login"

const dashboardUserList = demoUserList.filter(
  (user) => user.role !== "customer"
)

const homePageByRole = {
  customer: "/",
  vendor: "/vendor/dashboard",
  admin: "/admin/dashboard",
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData()
  const demoEmail = String(formData.get("demoEmail") ?? "")
  const demoUser = dashboardUserList.find((user) => user.email === demoEmail)
  if (!demoUser) {
    return data({ error: "That demo account doesn't exist." }, { status: 400 })
  }

  const session = await getShopperSession(request)
  session.set("demoRole", demoUser.role)
  return redirect(homePageByRole[demoUser.role], {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}

export function meta() {
  return [
    { title: "Sign in | Iqraa Mart" },
    {
      name: "description",
      content: "Sign in to your Iqraa Mart account.",
    },
  ]
}

function getSafeRedirect(searchParams: URLSearchParams) {
  const redirectTo = searchParams.get("redirectTo") ?? "/"
  if (!redirectTo.startsWith("/") || redirectTo.startsWith("//")) {
    return "/"
  }
  return redirectTo
}

function PasswordField({ hasError }: { hasError: boolean }) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <Field data-invalid={hasError ? true : undefined}>
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor="login-password" className="text-sm">
          Password
        </FieldLabel>
        <Link
          to="/forgot-password"
          className="rounded-xs text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
      </div>
      <div className="relative">
        <Input
          id="login-password"
          name="password"
          type={isVisible ? "text" : "password"}
          autoComplete="current-password"
          required
          aria-invalid={hasError ? true : undefined}
          aria-describedby={hasError ? "login-error" : undefined}
          className="h-12 bg-card pr-12 pl-4 text-base md:text-sm"
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          aria-label={isVisible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {isVisible ? (
            <EyeOffIcon aria-hidden="true" className="size-4" />
          ) : (
            <EyeIcon aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
    </Field>
  )
}

function LoginForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState("")

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess(response) {
      dispatch(signedIn(toAuthUser(response.user)))
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      queryClient.invalidateQueries({ queryKey: ["wishlist"] })
      toast.add({
        title: `Welcome back, ${response.user.full_name.split(" ")[0]}`,
        type: "success",
      })
      navigate(getSafeRedirect(searchParams))
    },
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase()
    const password = String(formData.get("password") ?? "")

    if (email === "" || password === "") {
      setFormError("Enter your email and password.")
      return
    }
    setFormError("")
    loginMutation.mutate({ email, password })
  }

  let error = formError
  if (error === "" && loginMutation.isError) {
    error = getErrorMessage(loginMutation.error)
  }
  const hasError = error !== ""

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-6 rounded-xl bg-muted p-6 md:mt-10 md:p-10"
    >
      {hasError && (
        <p
          id="login-error"
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      )}

      <FieldGroup className="gap-5">
        <Field data-invalid={hasError ? true : undefined}>
          <FieldLabel htmlFor="login-email" className="text-sm">
            Email
          </FieldLabel>
          <Input
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            aria-invalid={hasError ? true : undefined}
            aria-describedby={hasError ? "login-error" : undefined}
            className="h-12 bg-card px-4 text-base md:text-sm"
          />
        </Field>
        <PasswordField hasError={hasError} />
        <Button
          type="submit"
          disabled={loginMutation.isPending}
          className={cn(buttonSizeStyle, "h-12 w-full")}
        >
          {loginMutation.isPending ? "Signing in..." : "Sign in"}
        </Button>
      </FieldGroup>

      <p className="mt-6 border-t pt-6 text-center text-sm text-muted-foreground">
        New to Iqraa Mart?{" "}
        <Link
          to={`/register?${searchParams.toString()}`}
          className="rounded-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  )
}

const roleNameByRole = {
  customer: "Customer",
  vendor: "Vendor",
  admin: "Admin",
}

function DemoDashboards({ error }: { error: string | null }) {
  const navigation = useNavigation()
  const signingInEmail = navigation.formData
    ? navigation.formData.get("demoEmail")
    : null

  return (
    <section
      aria-labelledby="demo-accounts-heading"
      className="mt-4 rounded-xl border p-6"
    >
      <h2 id="demo-accounts-heading" className="text-base font-semibold">
        Demo dashboards
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The vendor and admin dashboards still use sample data. Open one with a
        single click.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="mt-4 divide-y">
        {dashboardUserList.map((user) => (
          <li key={user.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {user.name}
                <span className="ml-2 rounded-sm bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">
                  {roleNameByRole[user.role]}
                </span>
              </p>
              <p className="text-sm break-all text-muted-foreground">
                {user.email}
              </p>
            </div>
            <Form method="post">
              <input type="hidden" name="demoEmail" value={user.email} />
              <Button
                type="submit"
                variant="outline"
                disabled={signingInEmail !== null}
                className={buttonSizeStyle}
              >
                {signingInEmail === user.email ? "Opening..." : "Open"}
              </Button>
            </Form>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Login({ actionData }: Route.ComponentProps) {
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-10 md:py-20">
      <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Sign in
      </h1>
      <p className="mt-3 text-base text-muted-foreground md:text-lg">
        Welcome back. Pick up where you left off.
      </p>
      <LoginForm />
      <DemoDashboards error={actionData ? actionData.error : null} />
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't open this page
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link to="/" className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}>
        Back to home
      </Link>
    </div>
  )
}
