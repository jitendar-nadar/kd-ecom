import { revalidatePath } from "next/cache";
import { cancelCustomerOrder } from "@/lib/orders";
import { publicJson, publicOptions } from "@/lib/public-api";

export async function POST(request: Request) {
  let body: { number?: unknown; phone?: unknown };
  try {
    body = (await request.json()) as { number?: unknown; phone?: unknown };
  } catch {
    return publicJson({ error: "Send the order number and mobile number as JSON." }, 400);
  }

  const result = await cancelCustomerOrder(
    typeof body.number === "string" ? body.number : "",
    typeof body.phone === "string" ? body.phone : "",
  );

  if ("error" in result && result.error) {
    return publicJson({ error: result.error }, 409);
  }

  if (!("order" in result) || !result.order) {
    return publicJson({ error: "Could not cancel that order." }, 409);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${result.order.id}`);

  return publicJson({ ok: true, order: result.order });
}

export async function OPTIONS() {
  return publicOptions();
}
