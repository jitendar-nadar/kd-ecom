import { getListedProducts, getProduct } from "@/lib/products";
import { similarProducts } from "@/lib/catalog";
import {
  publicJson,
  publicOptions,
  publicProduct,
  requestOrigin,
  shopPayload,
} from "@/lib/public-api";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product || !product.listed) {
    return publicJson({ error: "That product is not listed." }, 404);
  }

  const origin = requestOrigin(request);
  const related = similarProducts(product, await getListedProducts());

  return publicJson({
    shop: shopPayload(),
    product: publicProduct(product, origin),
    related: related.map((item) => publicProduct(item, origin)),
  });
}

export async function OPTIONS() {
  return publicOptions();
}
