import { data, redirect } from "react-router"

import { commitShopperSession, getShopperSession } from "~/lib/session.server"
import type { Route } from "./+types/demo-role"

const homePageByRole = {
  customer: "/",
  vendor: "/vendor/dashboard",
  admin: "/admin/dashboard",
}

export function loader() {
  return redirect("/")
}

export async function action({ request }: Route.ActionArgs) {
  const session = await getShopperSession(request)
  const formData = await request.formData()
  const role = formData.get("role")

  if (role !== "customer" && role !== "vendor" && role !== "admin") {
    return data({ error: "Unknown demo view." }, { status: 400 })
  }

  session.set("demoRole", role)

  return redirect(homePageByRole[role], {
    headers: { "Set-Cookie": await commitShopperSession(session) },
  })
}
