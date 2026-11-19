import { Badge } from "~/components/ui/badge"
import type { OrderStatus } from "~/lib/types"
import { cn } from "~/lib/utils"

const badgeSizeStyle = "h-6 px-2.5 text-xs"

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === "delivered") {
    return <Badge className={badgeSizeStyle}>Delivered</Badge>
  }
  if (status === "shipped") {
    return (
      <Badge variant="secondary" className={badgeSizeStyle}>
        Shipped
      </Badge>
    )
  }
  if (status === "processing") {
    return (
      <Badge variant="secondary" className={badgeSizeStyle}>
        Processing
      </Badge>
    )
  }
  if (status === "cancelled") {
    return (
      <Badge variant="destructive" className={badgeSizeStyle}>
        Cancelled
      </Badge>
    )
  }
  return (
    <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
      Pending
    </Badge>
  )
}
