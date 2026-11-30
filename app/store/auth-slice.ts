import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export type AuthUser = {
  id: string
  email: string
  fullName: string
}

type AuthState = {
  user: AuthUser | null
}

const initialState: AuthState = {
  user: null,
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload
    },
    signedOut(state) {
      state.user = null
    },
  },
})

export const { signedIn, signedOut } = authSlice.actions
export default authSlice.reducer

type ApiUserFields = {
  id: string
  email: string
  full_name: string
}

export function toAuthUser(apiUser: ApiUserFields) {
  const user: AuthUser = {
    id: apiUser.id,
    email: apiUser.email,
    fullName: apiUser.full_name,
  }
  return user
}
