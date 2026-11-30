import { cn } from "~/lib/utils"

type SellerAvatarProps = {
  storeName: string
  logo: string | null
  className?: string
}

export function SellerAvatar({
  storeName,
  logo,
  className,
}: SellerAvatarProps) {
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        className={cn("size-14 shrink-0 rounded-full object-cover", className)}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary text-xl font-semibold text-secondary-foreground",
        className
      )}
    >
      {storeName.charAt(0).toUpperCase()}
    </span>
  )
}
