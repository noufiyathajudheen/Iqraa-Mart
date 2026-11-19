import * as React from "react"

const MOBILE_BREAKPOINT = 768
const mobileMediaQuery = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function subscribeToScreenSize(onChange: () => void) {
  const mediaQueryList = window.matchMedia(mobileMediaQuery)
  mediaQueryList.addEventListener("change", onChange)
  return () => mediaQueryList.removeEventListener("change", onChange)
}

function getIsMobile() {
  return window.matchMedia(mobileMediaQuery).matches
}

function getIsMobileOnServer() {
  return false
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribeToScreenSize,
    getIsMobile,
    getIsMobileOnServer
  )
}
