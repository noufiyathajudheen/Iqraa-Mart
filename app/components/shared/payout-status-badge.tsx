import { Badge } from "~/components/ui/badge"
import type { PayoutStatus } from "~/lib/types"
import { cn } from "~/lib/utils"

const badgeSizeStyle = "h-6 px-2.5 text-xs"

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  if (status === "paid") {
    return <Badge className={badgeSizeStyle}>Paid</Badge>
  }
  if (status === "processing") {
    return (
      <Badge variant="secondary" className={badgeSizeStyle}>
        Processing
      </Badge>
    )
  }
  return (
    <Badge className={cn(badgeSizeStyle, "bg-accent text-accent-foreground")}>
      Pending
    </Badge>
  )
}
