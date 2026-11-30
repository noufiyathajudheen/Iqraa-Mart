import { apiRequest } from "~/lib/api/client"
import type { ApiAuthResponse, ApiMessageResponse } from "~/lib/api/types"

export type RegisterInput = {
  email: string
  full_name: string
  password: string
  password_confirm: string
  phone_number: string
}

export type LoginInput = {
  email: string
  password: string
}

export type PasswordResetConfirmInput = {
  uid: string
  token: string
  password: string
  password_confirm: string
}

export function register(input: RegisterInput) {
  return apiRequest<ApiAuthResponse>("/auth/register/", {
    method: "POST",
    body: input,
  })
}

export function login(input: LoginInput) {
  return apiRequest<ApiAuthResponse>("/auth/login/", {
    method: "POST",
    body: input,
  })
}

export function logout() {
  return apiRequest<ApiMessageResponse>("/auth/logout/", {
    method: "POST",
    body: {},
  })
}

export function requestPasswordReset(email: string) {
  return apiRequest<ApiMessageResponse>("/auth/password-reset/", {
    method: "POST",
    body: { email },
  })
}

export function confirmPasswordReset(input: PasswordResetConfirmInput) {
  return apiRequest<ApiMessageResponse>("/auth/password-reset/confirm/", {
    method: "POST",
    body: input,
  })
}

export function readResponseMessage(response: ApiMessageResponse) {
  return response.message ?? response.detail ?? ""
}
