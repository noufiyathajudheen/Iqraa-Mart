import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

import type { DeliveryMethod, PaymentMethod } from "~/lib/api/types"

export type CheckoutState = {
  addressId: string
  deliveryMethod: DeliveryMethod
  paymentMethod: PaymentMethod
  customerNotes: string
}

export const initialCheckout: CheckoutState = {
  addressId: "",
  deliveryMethod: "STANDARD",
  paymentMethod: "ONLINE_RAZORPAY",
  customerNotes: "",
}

const checkoutSlice = createSlice({
  name: "checkout",
  initialState: initialCheckout,
  reducers: {
    addressChosen(state, action: PayloadAction<string>) {
      state.addressId = action.payload
    },
    deliveryChosen(state, action: PayloadAction<DeliveryMethod>) {
      state.deliveryMethod = action.payload
    },
    paymentChosen(state, action: PayloadAction<PaymentMethod>) {
      state.paymentMethod = action.payload
    },
    notesChanged(state, action: PayloadAction<string>) {
      state.customerNotes = action.payload
    },
    checkoutReset() {
      return initialCheckout
    },
  },
})

export const {
  addressChosen,
  deliveryChosen,
  paymentChosen,
  notesChanged,
  checkoutReset,
} = checkoutSlice.actions
export default checkoutSlice.reducer
