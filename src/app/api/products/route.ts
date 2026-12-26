import { getListedProducts } from "@/lib/products";
import {
  publicJson,
  publicOptions,
  publicProduct,
  requestOrigin,
  shopPayload,
} from "@/lib/public-api";

export async function GET(request: Request) {
  const origin = requestOrigin(request);
  const products = await getListedProducts();

  return publicJson({
    shop: shopPayload(),
    products: products.map((product) => publicProduct(product, origin)),
  });
}

export async function OPTIONS() {
  return publicOptions();
}
