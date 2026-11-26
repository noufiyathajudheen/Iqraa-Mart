import { ImagePlusIcon, Trash2Icon } from "lucide-react"
import { useRef, useState, type ChangeEvent } from "react"

import { Button, buttonVariants } from "~/components/ui/button"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"

export const maxImageCount = 8

type ImageItem = {
  previewUrl: string
  savedUrl: string | null
  file: File | null
}

type ImageUploaderProps = {
  savedImageUrls?: string[]
  error?: string
}

function toSavedItems(savedImageUrls: string[]) {
  const items: ImageItem[] = savedImageUrls.map((url) => ({
    previewUrl: url,
    savedUrl: url,
    file: null,
  }))
  return items
}

export function ImageUploader({
  savedImageUrls = [],
  error,
}: ImageUploaderProps) {
  const [imageItems, setImageItems] = useState<ImageItem[]>(
    toSavedItems(savedImageUrls)
  )
  const [notice, setNotice] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isFull = imageItems.length >= maxImageCount

  function updateImages(nextItems: ImageItem[]) {
    setImageItems(nextItems)
    const fileList = new DataTransfer()
    for (const item of nextItems) {
      if (item.file) {
        fileList.items.add(item.file)
      }
    }
    if (fileInputRef.current) {
      fileInputRef.current.files = fileList.files
    }
  }

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const pickedFiles = Array.from(event.target.files ?? [])
    const freeSlots = maxImageCount - imageItems.length
    const addedItems: ImageItem[] = pickedFiles
      .slice(0, freeSlots)
      .map((file) => ({
        previewUrl: URL.createObjectURL(file),
        savedUrl: null,
        file,
      }))

    if (pickedFiles.length > freeSlots) {
      setNotice(
        `Only the first ${freeSlots} were added. The limit is ${maxImageCount} images.`
      )
    } else {
      setNotice("")
    }
    updateImages([...imageItems, ...addedItems])
    event.target.value = ""
  }

  function removeImage(index: number) {
    const removedItem = imageItems[index]
    if (removedItem.file) {
      URL.revokeObjectURL(removedItem.previewUrl)
    }
    updateImages(imageItems.filter((item, itemIndex) => itemIndex !== index))
    setNotice("")
  }

  function makeMain(index: number) {
    const mainItem = imageItems[index]
    const otherItems = imageItems.filter(
      (item, itemIndex) => itemIndex !== index
    )
    updateImages([mainItem, ...otherItems])
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        ref={fileInputRef}
        type="file"
        name="images"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
      />
      {imageItems.map((item) => (
        <input
          key={item.previewUrl}
          type="hidden"
          name="imageOrder"
          value={item.savedUrl ?? "new"}
        />
      ))}

      {imageItems.length === 0 ? (
        <div className="flex flex-col items-center rounded-md border border-dashed px-6 py-10 text-center">
          <ImagePlusIcon
            aria-hidden="true"
            className="size-8 text-muted-foreground"
          />
          <p className="mt-3 text-sm font-medium">No images yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick one or more photos. Square photos look best.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {imageItems.map((item, index) => (
            <li key={item.previewUrl} className="flex flex-col">
              <div className="relative aspect-square overflow-hidden rounded-sm border bg-muted">
                <img
                  src={item.previewUrl}
                  alt={`Product image ${index + 1}`}
                  className="size-full object-cover"
                />
                {index === 0 && (
                  <span className="absolute top-2 left-2 rounded-xs bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
                    Main
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                {index === 0 ? (
                  <span className="text-xs text-muted-foreground">
                    Main image
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => makeMain(index)}
                    className="-ml-2 h-11 px-2 text-xs"
                  >
                    Make main
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => removeImage(index)}
                  aria-label={`Remove image ${index + 1}`}
                  className="-mr-2 size-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2Icon aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          id="image-picker"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePick}
          disabled={isFull}
          aria-describedby={error ? "image-error" : undefined}
          className="peer sr-only"
        />
        <label
          htmlFor="image-picker"
          className={cn(
            buttonVariants({ variant: "outline" }),
            buttonSizeStyle,
            "cursor-pointer peer-focus-visible:border-ring peer-focus-visible:ring-2 peer-focus-visible:ring-ring/40 peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
          )}
        >
          <ImagePlusIcon aria-hidden="true" />
          {imageItems.length === 0 ? "Add images" : "Add more images"}
        </label>
        <span className="text-sm text-muted-foreground tabular-nums">
          {imageItems.length} of {maxImageCount}
        </span>
      </div>

      {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
      {error && (
        <p id="image-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
