import { revalidatePath } from "next/cache";
import { createOrder, lookupCustomerOrder } from "@/lib/orders";
import { publicJson, publicOptions } from "@/lib/public-api";
import type { CheckItemInput } from "@/lib/bag-check";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = await lookupCustomerOrder(
    url.searchParams.get("number") ?? "",
    url.searchParams.get("phone") ?? "",
  );

  if ("error" in result) {
    return publicJson({ error: result.error }, 404);
  }

  return publicJson({ order: result.order });
}

export async function POST(request: Request) {
  let body: { items?: unknown; customer?: unknown };
  try {
    body = (await request.json()) as { items?: unknown; customer?: unknown };
  } catch {
    return publicJson({ error: "Send the order as JSON." }, 400);
  }

  const result = await createOrder({
    items: Array.isArray(body.items) ? (body.items as CheckItemInput[]) : [],
    customer: body.customer,
    request,
  });

  if (!result.ok) {
    return publicJson(
      {
        error: result.error,
        ...(result.check ?? {}),
      },
      result.status,
    );
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  for (const item of result.order.items) {
    revalidatePath(`/products/${item.id}`);
  }

  return publicJson({
    ok: true,
    order: {
      id: result.order.id,
      number: result.order.number,
      status: result.order.status,
      total: result.order.total,
    },
  });
}

export async function OPTIONS() {
  return publicOptions();
}
