type SummaryCardProps = {
  label: string
  value: string
  note: string
}

export function SummaryCard({ label, value, note }: SummaryCardProps) {
  return (
    <div className="rounded-xl border bg-card p-4 text-card-foreground">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
      <dd className="mt-0.5 text-sm text-muted-foreground">{note}</dd>
    </div>
  )
}
