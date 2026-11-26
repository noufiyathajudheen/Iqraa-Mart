import { CircleAlertIcon, EyeIcon, EyeOffIcon } from "lucide-react"
import { useState } from "react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { demoUserList } from "~/lib/mock-data/users"
import { commitShopperSession, getShopperSession } from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { User } from "~/lib/types"
import { cn } from "~/lib/utils"
import type { Route } from "./+types/login"

const homePageByRole = {
  customer: "/",
  vendor: "/vendor/dashboard",
  admin: "/admin/dashboard",
}

function getDemoPassword() {
  return process.env.DEMO_PASSWORD ?? "demo1234"
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData()
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  const password = String(formData.get("password") ?? "")
  const demoEmail = String(formData.get("demoEmail") ?? "")

  if (demoEmail !== "") {
    const demoUser = demoUserList.find((user) => user.email === demoEmail)
    if (!demoUser) {
      return data(
        { email, error: "That demo account doesn't exist." },
        { status: 400 }
      )
    }
    return signIn(request, demoUser)
  }

  if (email === "" || password === "") {
    return data(
      { email, error: "Enter your email and password." },
      { status: 400 }
    )
  }

  const user = demoUserList.find((demoUser) => demoUser.email === email)
  if (!user || password !== getDemoPassword()) {
    return data(
      { email, error: "That email and password don't match an account." },
      { status: 400 }
    )
  }

  return signIn(request, user)
}

async function signIn(request: Request, user: User) {
  const session = await getShopperSession(request)
  session.set("demoRole", user.role)
  session.unset("profileDetails")
  session.unset("savedAddresses")

  return redirect(homePageByRole[user.role], {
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

function PasswordField({ hasError }: { hasError: boolean }) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <Field data-invalid={hasError ? true : undefined}>
      <FieldLabel htmlFor="login-password" className="text-sm">
        Password
      </FieldLabel>
      <div className="relative">
        <Input
          id="login-password"
          name="password"
          type={isVisible ? "text" : "password"}
          autoComplete="current-password"
          required
          aria-invalid={hasError ? true : undefined}
          aria-describedby={hasError ? "login-error" : undefined}
          className="h-11 pr-12 pl-3 text-base md:text-sm"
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

function LoginForm({ email, error }: { email: string; error: string | null }) {
  const navigation = useNavigation()
  const isSigningIn =
    navigation.formData !== undefined && !navigation.formData.has("demoEmail")
  const hasError = error !== null

  return (
    <Form
      method="post"
      noValidate
      className="mt-6 rounded-lg border bg-card p-5 text-card-foreground md:mt-8 md:p-8"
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
            defaultValue={email}
            autoComplete="email"
            required
            aria-invalid={hasError ? true : undefined}
            aria-describedby={hasError ? "login-error" : undefined}
            className="h-11 px-3 text-base md:text-sm"
          />
        </Field>
        <PasswordField hasError={hasError} />
        <Button
          type="submit"
          disabled={isSigningIn}
          className={cn(buttonSizeStyle, "w-full")}
        >
          {isSigningIn ? "Signing in..." : "Sign in"}
        </Button>
      </FieldGroup>

      <p className="mt-6 border-t pt-6 text-center text-sm text-muted-foreground">
        New to Iqraa Mart?{" "}
        <Link
          to="/register"
          className="rounded-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </Form>
  )
}

const roleNameByRole = {
  customer: "Customer",
  vendor: "Vendor",
  admin: "Admin",
}

function DemoAccounts() {
  const navigation = useNavigation()
  const signingInEmail = navigation.formData
    ? navigation.formData.get("demoEmail")
    : null

  return (
    <section
      aria-labelledby="demo-accounts-heading"
      className="mt-4 rounded-lg border bg-card p-5 text-card-foreground md:p-6"
    >
      <h2 id="demo-accounts-heading" className="text-base font-semibold">
        Demo accounts
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Sign in with one click to try each part of the store.
      </p>
      <ul className="mt-4 divide-y">
        {demoUserList.map((user) => (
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
                {signingInEmail === user.email ? "Signing in..." : "Sign in"}
              </Button>
            </Form>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Login({ actionData }: Route.ComponentProps) {
  let email = ""
  let error: string | null = null
  if (actionData) {
    email = actionData.email
    error = actionData.error
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8 md:py-14">
      <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
        Sign in
      </h1>
      <p className="mt-1.5 text-base text-muted-foreground">
        Welcome back. Pick up where you left off.
      </p>
      <LoginForm email={email} error={error} />
      <DemoAccounts />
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
