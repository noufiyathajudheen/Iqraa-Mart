import { cn } from "~/lib/utils"

type ReceiptProps = {
  title?: string
  children: React.ReactNode
  className?: string
}

export function Receipt({ title, children, className }: ReceiptProps) {
  return (
    <div className={cn("drop-shadow-[0_1.5px_0_var(--input)]", className)}>
      <section
        aria-label={title}
        className="border border-b-0 bg-card px-5 pt-5 pb-8 text-card-foreground perforated-edge"
      >
        {title && (
          <h2 className="mb-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {title}
          </h2>
        )}
        {children}
      </section>
    </div>
  )
}

type ReceiptRowProps = {
  label: React.ReactNode
  value: React.ReactNode
  isStruck?: boolean
  isSaving?: boolean
}

export function ReceiptRow({
  label,
  value,
  isStruck = false,
  isSaving = false,
}: ReceiptRowProps) {
  return (
    <div
      className={cn(
        "flex items-baseline gap-2 py-1 text-sm",
        isStruck && "text-muted-foreground line-through"
      )}
    >
      <dt className="min-w-0">{label}</dt>
      <span
        aria-hidden="true"
        className="min-w-4 flex-1 border-b border-dotted border-input"
      />
      <dd
        className={cn(
          "shrink-0 font-medium tabular-nums",
          isSaving && "text-primary"
        )}
      >
        {value}
      </dd>
    </div>
  )
}

type ReceiptTotalProps = {
  label: string
  value: React.ReactNode
}

export function ReceiptTotal({ label, value }: ReceiptTotalProps) {
  return (
    <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-input pt-3">
      <dt className="text-base font-semibold">{label}</dt>
      <dd className="text-xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
    </div>
  )
}

export function VoidStamp({ label = "Void" }: { label?: string }) {
  return (
    <span className="ml-2 inline-flex -rotate-3 items-center rounded-xs border border-destructive px-1 text-xs font-semibold tracking-wide text-destructive uppercase no-underline">
      {label}
    </span>
  )
}
