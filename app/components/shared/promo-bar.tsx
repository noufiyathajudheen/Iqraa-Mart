import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { useLocation } from "react-router"

import { toast } from "~/components/ui/toast"
import { describeCouponLimit } from "~/lib/api/catalog"
import type { ApiCoupon } from "~/lib/api/types"
import { cn } from "~/lib/utils"

export const promoHiddenCookie = "promo=hidden"

const quietPaths = ["/checkout", "/payment", "/order"]

const iconButtonStyle =
  "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring pointer-fine:hover:bg-muted"

function isQuietPath(pathname: string) {
  return quietPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  )
}

type PromoBarProps = {
  couponList: ApiCoupon[]
  isHidden: boolean
}

export function PromoBar({ couponList, isHidden }: PromoBarProps) {
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(!isHidden)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [copiedCode, setCopiedCode] = useState("")

  const coupon = couponList[currentIndex] ?? couponList[0]
  if (!isOpen || !coupon || isQuietPath(location.pathname)) {
    return null
  }

  const hasManyCoupons = couponList.length > 1
  const isCopied = copiedCode === coupon.code
  const limitText = describeCouponLimit(coupon)

  function showCoupon(step: number) {
    setCurrentIndex(
      (currentIndex + step + couponList.length) % couponList.length
    )
  }

  function closeBar() {
    setIsOpen(false)
    document.cookie = `${promoHiddenCookie}; path=/; samesite=lax`
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(coupon.code)
      setCopiedCode(coupon.code)
      toast.add({
        title: `${coupon.code} copied`,
        description: "Enter it in your cart to use it.",
        type: "success",
      })
    } catch {
      toast.add({ title: `Use code ${coupon.code} in your cart` })
    }
  }

  return (
    <aside
      aria-label="Offers"
      className="dark border-b bg-background text-foreground"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-1 px-1 md:px-3">
        {hasManyCoupons && (
          <div className="flex shrink-0">
            <button
              type="button"
              onClick={() => showCoupon(-1)}
              aria-label="Previous offer"
              className={cn(iconButtonStyle, "hidden sm:inline-flex")}
            >
              <ChevronLeftIcon aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => showCoupon(1)}
              aria-label="Next offer"
              className={iconButtonStyle}
            >
              <ChevronRightIcon aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-4 py-1.5 text-center sm:py-0">
          <div aria-live="polite">
            <p
              key={coupon.code}
              className="animate-in text-sm leading-snug font-medium duration-300 ease-out fade-in motion-reduce:animate-none"
            >
              {coupon.description}
              {limitText && (
                <span className="hidden font-normal text-muted-foreground md:inline">
                  {" "}
                  {limitText}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={copyCode}
            aria-label={
              isCopied ? `${coupon.code} copied` : `Copy code ${coupon.code}`
            }
            className="group inline-flex h-11 cursor-pointer items-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <span className="inline-flex h-7 items-center gap-2 rounded-full bg-accent px-3 text-xs font-semibold tracking-wide text-accent-foreground">
              {coupon.code}
              {isCopied ? (
                <CheckIcon aria-hidden="true" className="size-3.5" />
              ) : (
                <CopyIcon aria-hidden="true" className="size-3.5" />
              )}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={closeBar}
          aria-label="Close offers"
          className={iconButtonStyle}
        >
          <XIcon aria-hidden="true" className="size-4" />
        </button>
      </div>
    </aside>
  )
}
