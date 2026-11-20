type SummaryCardProps = {
  label: string
  value: string
  note: string
}

export function SummaryCard({ label, value, note }: SummaryCardProps) {
  return (
    <div className="border-t pt-3 pb-5">
      <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-2 text-2xl font-semibold tracking-tight tabular-nums md:text-3xl">
        {value}
      </dd>
      <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>
    </div>
  )
}
