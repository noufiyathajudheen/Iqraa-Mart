import { CircleCheckIcon, CircleXIcon, ClockIcon } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { Button, buttonVariants } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "~/components/ui/dialog"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatPrice } from "~/lib/utils"
import {
  Receipt,
  ReceiptRow,
  ReceiptTotal,
  VoidStamp,
} from "~/components/shared/receipt"

type PaymentResultTone = "success" | "failed" | "pending"

type PaymentResultProps = {
  tone: PaymentResultTone
  title: string
  description: string
  orderId: string
  total: number
  paymentMethodName: string
  children: React.ReactNode
}

function ResultIcon({ tone }: { tone: PaymentResultTone }) {
  if (tone === "success") {
    return (
      <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <CircleCheckIcon aria-hidden="true" className="size-7" />
      </span>
    )
  }
  if (tone === "failed") {
    return (
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <CircleXIcon aria-hidden="true" className="size-7" />
      </span>
    )
  }
  return (
    <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
      <ClockIcon aria-hidden="true" className="size-7" />
    </span>
  )
}

export function PaymentResult({
  tone,
  title,
  description,
  orderId,
  total,
  paymentMethodName,
  children,
}: PaymentResultProps) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 md:py-16">
      <Receipt className="px-6 pt-8 sm:px-8">
        <div className="flex flex-col items-center text-center">
          <ResultIcon tone={tone} />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          <p role="status" className="mt-2 text-muted-foreground">
            {description}
          </p>
        </div>

        <dl className="mt-6 border-t border-dashed pt-3">
          <ReceiptRow label="Order ID" value={orderId} />
          <ReceiptRow label="Payment method" value={paymentMethodName} />
          <ReceiptTotal
            label="Amount"
            value={
              <>
                {tone === "failed" && <VoidStamp label="Not charged" />}{" "}
                {formatPrice(total)}
              </>
            }
          />
        </dl>

        <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          {children}
        </div>
      </Receipt>
    </div>
  )
}

type PaymentResultDialogProps = {
  tone: "success" | "failed"
  title: string
  description: string
  total: number
  actionLabel: string
  actionTo: string
}

export function PaymentResultDialog({
  tone,
  title,
  description,
  total,
  actionLabel,
  actionTo,
}: PaymentResultDialogProps) {
  const [isOpen, setIsOpen] = useState(true)

  let amountLabel = "Amount paid"
  if (tone === "failed") {
    amountLabel = "Not charged"
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="gap-0 p-6 text-center sm:max-w-sm">
        <div className="flex justify-center">
          <ResultIcon tone={tone} />
        </div>
        <DialogTitle className="mt-4 text-xl font-semibold tracking-tight">
          {title}
        </DialogTitle>
        <DialogDescription className="mt-1.5">{description}</DialogDescription>
        <p className="mt-5 flex items-baseline justify-between border-t border-dashed pt-4 text-left">
          <span className="text-sm text-muted-foreground">{amountLabel}</span>
          <span
            className={cn(
              "text-xl font-semibold tracking-tight tabular-nums",
              tone === "failed" && "text-muted-foreground line-through"
            )}
          >
            {formatPrice(total)}
          </span>
        </p>
        <DialogFooter className="mt-6 flex-col sm:flex-col">
          <Link
            to={actionTo}
            className={cn(buttonVariants(), buttonSizeStyle, "w-full")}
          >
            {actionLabel}
          </Link>
          <DialogClose
            render={
              <Button
                variant="outline"
                className={cn(buttonSizeStyle, "w-full")}
              />
            }
          >
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
