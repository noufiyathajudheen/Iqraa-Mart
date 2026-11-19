import { Link } from "react-router"

import { cn } from "~/lib/utils"

type LogoProps = {
  className?: string
  onClick?: () => void
}

export function Logo({ className, onClick }: LogoProps) {
  return (
    <Link
      to="/"
      aria-label="Iqraa Mart home"
      onClick={onClick}
      className={cn(
        "inline-flex items-baseline gap-1.5 rounded-sm text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      <span className="text-primary">Iqraa</span>
      <span className="text-foreground">Mart</span>
    </Link>
  )
}
