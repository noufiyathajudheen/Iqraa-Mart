type PagePlaceholderProps = {
  title: string
}

export function PagePlaceholder({ title }: PagePlaceholderProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:py-14">
      <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This page is coming soon.
      </p>
    </div>
  )
}
