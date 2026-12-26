import { readProductImage } from "@/lib/images";
import { publicOptions } from "@/lib/public-api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const image = await readProductImage(id);

  if (!image) {
    return new Response("Photograph not found.", { status: 404 });
  }

  return new Response(new Uint8Array(image.buffer), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=60",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function OPTIONS() {
  return publicOptions();
}
