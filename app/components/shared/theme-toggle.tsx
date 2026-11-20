import { MoonIcon, SunIcon } from "lucide-react"

import { cn } from "~/lib/utils"

const oneYearInSeconds = 60 * 60 * 24 * 365

export function ThemeToggle({ className }: { className?: string }) {
  function switchTheme() {
    const isDark = document.documentElement.classList.toggle("dark")
    const theme = isDark ? "dark" : "light"
    document.cookie = `theme=${theme}; path=/; max-age=${oneYearInSeconds}; samesite=lax`
  }

  return (
    <button
      type="button"
      onClick={switchTheme}
      aria-label="Switch between light and dark mode"
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-md text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-muted pointer-fine:hover:bg-muted",
        className
      )}
    >
      <MoonIcon aria-hidden="true" className="size-5 dark:hidden" />
      <SunIcon aria-hidden="true" className="hidden size-5 dark:block" />
    </button>
  )
}
