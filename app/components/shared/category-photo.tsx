import { LayoutGridIcon } from "lucide-react"
import { useState } from "react"

import { productPhotoStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

type CategoryPhotoProps = {
  imageUrl: string | null
  fallbackUrl: string | null
}

export function CategoryPhoto({ imageUrl, fallbackUrl }: CategoryPhotoProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([])
  const shownUrl = [imageUrl, fallbackUrl].find(
    (url) => url && !failedUrls.includes(url)
  )

  function markFailed(url: string) {
    setFailedUrls((urls) => [...urls, url])
  }

  if (!shownUrl) {
    return (
      <div className="flex size-full items-center justify-center bg-secondary text-secondary-foreground">
        <LayoutGridIcon aria-hidden="true" className="size-8" />
      </div>
    )
  }

  function checkLoadedImage(image: HTMLImageElement | null) {
    if (image && image.complete && image.naturalWidth === 0 && shownUrl) {
      markFailed(shownUrl)
    }
  }

  return (
    <img
      key={shownUrl}
      src={shownUrl}
      alt=""
      loading="lazy"
      ref={checkLoadedImage}
      onError={() => markFailed(shownUrl)}
      className={cn(
        productPhotoStyle,
        "transition-transform duration-700 ease-out motion-reduce:transition-none pointer-fine:group-hover:scale-[1.04]"
      )}
    />
  )
}
