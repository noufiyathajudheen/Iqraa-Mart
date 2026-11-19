import { CircleCheckIcon, CircleXIcon, ClockIcon } from "lucide-react"

import { formatPrice } from "~/lib/utils"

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
      <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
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
      <div className="flex flex-col items-center rounded-xl border bg-card p-6 text-center text-card-foreground sm:p-8">
        <ResultIcon tone={tone} />
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
        <p role="status" className="mt-2 text-muted-foreground">
          {description}
        </p>

        <dl className="mt-6 grid w-full gap-2 rounded-lg bg-muted p-4 text-left text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Order ID</dt>
            <dd className="font-medium tabular-nums">{orderId}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="font-medium tabular-nums">{formatPrice(total)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Payment method</dt>
            <dd className="font-medium">{paymentMethodName}</dd>
          </div>
        </dl>

        <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          {children}
        </div>
      </div>
    </div>
  )
}
