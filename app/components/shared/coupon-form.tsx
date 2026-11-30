import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { TicketPercentIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { toast } from "~/components/ui/toast"
import { couponListQuery, describeCouponLimit } from "~/lib/api/catalog"
import { applyCoupon, removeCoupon } from "~/lib/api/checkout"
import { getErrorMessage } from "~/lib/api/client"
import type { ApiCartCoupon } from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"

export function CouponForm({ coupon }: { coupon: ApiCartCoupon | null }) {
  const queryClient = useQueryClient()
  const [typedCode, setTypedCode] = useState("")
  const couponResult = useQuery({
    ...couponListQuery,
    enabled: coupon !== null,
  })
  const couponDetails = couponResult.data?.find(
    (item) => item.code === coupon?.code
  )
  const limitText = couponDetails ? describeCouponLimit(couponDetails) : ""

  function refreshTotals() {
    queryClient.invalidateQueries({ queryKey: ["cart"] })
    queryClient.invalidateQueries({ queryKey: ["checkout-summary"] })
  }

  const applyMutation = useMutation({
    mutationFn: applyCoupon,
    onSuccess(result) {
      if (result.is_valid) {
        setTypedCode("")
        refreshTotals()
      }
    },
  })

  const removeMutation = useMutation({
    mutationFn: removeCoupon,
    onSuccess() {
      applyMutation.reset()
      refreshTotals()
    },
    onError(error) {
      toast.add({ title: getErrorMessage(error), type: "error" })
    },
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = typedCode.trim().toUpperCase()
    if (code === "") {
      return
    }
    applyMutation.mutate(code)
  }

  if (coupon) {
    return (
      <div className="mb-4">
        <div className="flex items-center justify-between gap-3 rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">
          <span className="flex min-w-0 items-center gap-2">
            <TicketPercentIcon aria-hidden="true" className="size-4 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate">
                Coupon <span className="font-semibold">{coupon.code}</span>{" "}
                applied
              </span>
              {coupon.description && (
                <span className="block truncate text-xs">
                  {coupon.description}
                </span>
              )}
              {limitText && <span className="block text-xs">{limitText}</span>}
            </span>
          </span>
          <button
            type="button"
            onClick={() => removeMutation.mutate()}
            disabled={removeMutation.isPending}
            aria-label={`Remove coupon ${coupon.code}`}
            className="-mr-2 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait pointer-fine:hover:bg-background/60"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
        {coupon.warning && (
          <p role="alert" className="mt-1.5 text-sm text-destructive">
            {coupon.warning}
          </p>
        )}
      </div>
    )
  }

  let errorMessage = ""
  if (applyMutation.isError) {
    errorMessage = getErrorMessage(applyMutation.error)
  } else if (applyMutation.data && !applyMutation.data.is_valid) {
    errorMessage = applyMutation.data.message || "This coupon can't be used."
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mb-4">
      <label htmlFor="coupon-code" className="text-sm font-medium">
        Coupon code
      </label>
      <div className="mt-1.5 flex gap-2">
        <Input
          id="coupon-code"
          name="code"
          value={typedCode}
          onChange={(event) => setTypedCode(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? "coupon-error" : undefined}
          className="h-11 flex-1 px-3 text-base uppercase md:text-sm"
        />
        <Button
          type="submit"
          variant="outline"
          disabled={applyMutation.isPending || typedCode.trim() === ""}
          className={buttonSizeStyle}
        >
          {applyMutation.isPending ? "Checking..." : "Apply"}
        </Button>
      </div>
      {errorMessage && (
        <p
          id="coupon-error"
          role="alert"
          className="mt-1.5 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}
    </form>
  )
}
