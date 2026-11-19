import { Badge } from "~/components/ui/badge"
import { getStockStatus } from "~/lib/stock"

export function StockBadge({ stock }: { stock: number }) {
  const status = getStockStatus(stock)

  if (status === "out-of-stock") {
    return <Badge variant="destructive">Out of stock</Badge>
  }
  if (status === "low-stock") {
    return (
      <Badge className="bg-accent text-accent-foreground">
        Low stock: {stock}
      </Badge>
    )
  }
  return <Badge variant="secondary">In stock: {stock}</Badge>
}
