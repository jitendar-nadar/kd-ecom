import { checkBagItems, type CheckItemInput } from "@/lib/bag-check";
import { publicJson, publicOptions } from "@/lib/public-api";

export async function POST(request: Request) {
  let body: { items?: unknown };
  try {
    body = (await request.json()) as { items?: unknown };
  } catch {
    return publicJson({ error: "Send the bag as JSON." }, 400);
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return publicJson({ error: "Add products to the bag before checking it." }, 400);
  }

  return publicJson(await checkBagItems(body.items as CheckItemInput[], request));
}

export async function OPTIONS() {
  return publicOptions();
}
