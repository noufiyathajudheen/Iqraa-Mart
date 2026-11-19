import { Badge } from "~/components/ui/badge"
import type { PaymentStatus } from "~/lib/types"
import { cn } from "~/lib/utils"

const badgeSizeStyle = "h-6 px-2.5 text-xs"

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === "paid") {
    return (
      <Badge variant="outline" className={badgeSizeStyle}>
        Paid
      </Badge>
    )
  }
  if (status === "refunded") {
    return (
      <Badge variant="secondary" className={badgeSizeStyle}>
        Refunded
      </Badge>
    )
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive" className={badgeSizeStyle}>
        Failed
      </Badge>
    )
  }
  return (
    <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
      Awaiting payment
    </Badge>
  )
}
