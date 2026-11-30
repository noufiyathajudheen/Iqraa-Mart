import { cn } from "~/lib/utils"

type PageHeaderProps = {
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  isLarge?: boolean
  className?: string
}

export function PageHeader({
  title,
  description,
  children,
  isLarge = false,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h1
          className={cn(
            "font-semibold tracking-tight text-balance wrap-break-word",
            isLarge ? "text-4xl md:text-5xl" : "text-2xl md:text-3xl"
          )}
        >
          {title}
        </h1>
        {description && (
          <p
            className={cn(
              "max-w-2xl text-muted-foreground",
              isLarge
                ? "mt-3 text-base md:text-lg"
                : "mt-1.5 text-sm md:text-base"
            )}
          >
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {children}
        </div>
      )}
    </div>
  )
}
