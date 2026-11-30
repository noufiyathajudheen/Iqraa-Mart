function getStorageKey(orderReference: string) {
  return `payment-check-${orderReference}`
}

export function startPaymentCheck(orderReference: string) {
  try {
    sessionStorage.setItem(getStorageKey(orderReference), "1")
  } catch {
    return
  }
}

export function endPaymentCheck(orderReference: string) {
  try {
    sessionStorage.removeItem(getStorageKey(orderReference))
  } catch {
    return
  }
}

export function hasPaymentCheck(orderReference: string) {
  try {
    return sessionStorage.getItem(getStorageKey(orderReference)) !== null
  } catch {
    return false
  }
}
