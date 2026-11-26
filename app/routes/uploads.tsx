import { readImage } from "~/lib/uploads.server"
import type { Route } from "./+types/uploads"

export async function loader({ params }: Route.LoaderArgs) {
  const image = await readImage(params.fileName)
  if (!image) {
    return new Response("Image not found", { status: 404 })
  }

  return new Response(image.fileBytes, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
