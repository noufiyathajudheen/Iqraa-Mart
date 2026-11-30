import { cn } from "~/lib/utils"

type SummaryProps = {
  title?: string
  children: React.ReactNode
  className?: string
}

export function Summary({ title, children, className }: SummaryProps) {
  return (
    <section
      aria-label={title}
      className={cn("rounded-xl bg-muted p-6 md:p-7", className)}
    >
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  )
}

type SummaryRowProps = {
  label: React.ReactNode
  value: React.ReactNode
}

export function SummaryRow({ label, value }: SummaryRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-1.5 text-sm">
      <dt className="min-w-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium wrap-break-word tabular-nums">
        {value}
      </dd>
    </div>
  )
}

type SummaryTotalProps = {
  label: string
  value: React.ReactNode
}

export function SummaryTotal({ label, value }: SummaryTotalProps) {
  return (
    <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-input pt-4">
      <dt className="text-base font-semibold">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
    </div>
  )
}
