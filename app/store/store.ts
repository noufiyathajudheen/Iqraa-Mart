import { configureStore } from "@reduxjs/toolkit"
import { useDispatch, useSelector } from "react-redux"

import authReducer, { type AuthUser } from "~/store/auth-slice"
import checkoutReducer, {
  initialCheckout,
  type CheckoutState,
} from "~/store/checkout-slice"

const checkoutStorageKey = "checkout-choices"

function loadCheckout() {
  const checkout: CheckoutState = { ...initialCheckout }
  if (typeof window === "undefined") {
    return checkout
  }
  try {
    const savedText = sessionStorage.getItem(checkoutStorageKey)
    const saved = savedText ? JSON.parse(savedText) : null
    if (saved && typeof saved.addressId === "string") {
      checkout.addressId = saved.addressId
    }
    if (saved && saved.deliveryMethod === "EXPRESS") {
      checkout.deliveryMethod = "EXPRESS"
    }
    if (saved && saved.paymentMethod === "COD") {
      checkout.paymentMethod = "COD"
    }
  } catch {
    return checkout
  }
  return checkout
}

function saveCheckout(checkout: CheckoutState) {
  try {
    const { addressId, deliveryMethod, paymentMethod } = checkout
    sessionStorage.setItem(
      checkoutStorageKey,
      JSON.stringify({ addressId, deliveryMethod, paymentMethod })
    )
  } catch {
    return
  }
}

export function createStore(user: AuthUser | null) {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      checkout: checkoutReducer,
    },
    preloadedState: {
      auth: { user },
      checkout: loadCheckout(),
    },
  })

  if (typeof window !== "undefined") {
    let lastCheckout = store.getState().checkout
    store.subscribe(() => {
      const checkout = store.getState().checkout
      if (checkout !== lastCheckout) {
        lastCheckout = checkout
        saveCheckout(checkout)
      }
    })
  }

  return store
}

type AppStore = ReturnType<typeof createStore>
export type RootState = ReturnType<AppStore["getState"]>
export type AppDispatch = AppStore["dispatch"]

export const useAppSelector = useSelector.withTypes<RootState>()
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
