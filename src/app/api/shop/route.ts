import { publicJson, publicOptions, shopPayload } from "@/lib/public-api";

export async function GET() {
  return publicJson({ shop: shopPayload() });
}

export async function OPTIONS() {
  return publicOptions();
}
