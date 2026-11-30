import { queryOptions } from "@tanstack/react-query"

import { apiRequest, readList } from "~/lib/api/client"
import type { AddressInput, ApiAddress, ApiProfile } from "~/lib/api/types"

export type ProfileInput = {
  full_name: string
  phone_number: string
}

export function getProfile(cookie?: string | null) {
  return apiRequest<ApiProfile>("/customer/profile/", { cookie })
}

export function updateProfile(input: ProfileInput) {
  return apiRequest<ApiProfile>("/customer/profile/", {
    method: "PUT",
    body: input,
  })
}

export async function getAddresses() {
  const body = await apiRequest<ApiAddress[] | { results: ApiAddress[] }>(
    "/customer/addresses/"
  )
  return readList(body)
}

export function createAddress(input: AddressInput) {
  return apiRequest<ApiAddress>("/customer/addresses/", {
    method: "POST",
    body: input,
  })
}

export function updateAddress(addressId: string, input: AddressInput) {
  return apiRequest<ApiAddress>(`/customer/addresses/${addressId}/`, {
    method: "PUT",
    body: input,
  })
}

export function deleteAddress(addressId: string) {
  return apiRequest<null>(`/customer/addresses/${addressId}/`, {
    method: "DELETE",
  })
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getProfile(),
})

export const addressListQuery = queryOptions({
  queryKey: ["addresses"],
  queryFn: getAddresses,
})
