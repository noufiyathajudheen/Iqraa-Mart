import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

const uploadFolder = path.join(process.cwd(), "uploads")
const maxImageSize = 5 * 1024 * 1024
const fileNamePattern = /^[a-z0-9-]+\.(jpg|png|webp)$/

const extensionByType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}

const typeByExtension: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
}

export type ImageChoices = {
  imageOrder: string[]
  newFiles: File[]
}

export function readImageChoices(formData: FormData) {
  const imageOrder = formData.getAll("imageOrder").map(String)
  const newFiles: File[] = []
  for (const value of formData.getAll("images")) {
    if (value instanceof File && value.size > 0) {
      newFiles.push(value)
    }
  }
  const choices: ImageChoices = { imageOrder, newFiles }
  return choices
}

export function getImageError(
  choices: ImageChoices,
  savedImageUrls: string[],
  maxImageCount: number
) {
  const { imageOrder, newFiles } = choices
  if (imageOrder.length === 0) {
    return "Add at least one product image."
  }
  if (imageOrder.length > maxImageCount) {
    return `Add up to ${maxImageCount} images.`
  }

  let newImageCount = 0
  for (const entry of imageOrder) {
    if (entry === "new") {
      newImageCount += 1
    } else if (!savedImageUrls.includes(entry)) {
      return "One of the images couldn't be found. Please add it again."
    }
  }
  if (newImageCount !== newFiles.length) {
    return "Some images didn't upload. Please add them again."
  }

  for (const file of newFiles) {
    if (!extensionByType[file.type]) {
      return `${file.name} isn't a JPG, PNG or WebP image.`
    }
    if (file.size > maxImageSize) {
      return `${file.name} is bigger than 5 MB.`
    }
  }
  return null
}

async function saveImage(file: File) {
  const fileName = `${crypto.randomUUID()}.${extensionByType[file.type]}`
  await mkdir(uploadFolder, { recursive: true })
  const fileBytes = Buffer.from(await file.arrayBuffer())
  await writeFile(path.join(uploadFolder, fileName), fileBytes)
  return `/uploads/${fileName}`
}

export async function saveImages(choices: ImageChoices) {
  const imageUrls: string[] = []
  let newFileIndex = 0
  for (const entry of choices.imageOrder) {
    if (entry === "new") {
      imageUrls.push(await saveImage(choices.newFiles[newFileIndex]))
      newFileIndex += 1
    } else {
      imageUrls.push(entry)
    }
  }
  return imageUrls
}

export async function readImage(fileName: string) {
  if (!fileNamePattern.test(fileName)) {
    return null
  }
  try {
    const fileBytes = await readFile(path.join(uploadFolder, fileName))
    const extension = fileName.split(".")[1]
    return { fileBytes, contentType: typeByExtension[extension] }
  } catch {
    return null
  }
}
