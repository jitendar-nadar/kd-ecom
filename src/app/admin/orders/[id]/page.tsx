import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderStatusButtons } from "@/components/OrderStatusButtons";
import { PageTransition } from "@/components/PageTransition";
import { isAdmin } from "@/lib/auth";
import {
  formatOrderDate,
  getOrder,
  orderHoldsStock,
  orderStatusLabel,
  orderStockNote,
} from "@/lib/orders";
import { formatPrice, shop } from "@/lib/shop";

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { id } = await params;
  const error = firstValue((await searchParams).error).trim();
  const order = await getOrder(id);
  if (!order) notFound();

  return (
    <PageTransition>
      <main className="shell">
        <p className="breadcrumb">
          <Link href="/admin/orders" transitionTypes={["nav-back"]}>
            Orders
          </Link>
          {" / "}
          {order.number}
        </p>
        <div className="admin-form-layout">
          <div className="panel">
            <p className="kicker">Order</p>
            <h1>{order.number}</h1>
            <p className="lede">
              {orderStatusLabel(order.status)} · {formatOrderDate(order.createdAt)}
            </p>
            <p className="lede">{orderStockNote(order)}</p>
            {error ? <p className="form-error">{error}</p> : null}
            <ul className="order-item-list">
              {order.items.map((item) => (
                <li key={`${item.id}-${item.shade}`} className="bag-item">
                  <div className="admin-thumb">
                    {item.image ? (
                      <Image src={item.image} alt="" fill sizes="72px" />
                    ) : (
                      <span>{item.brand.slice(0, 2)}</span>
                    )}
                  </div>
                  <div className="bag-item-copy">
                    <strong>
                      {item.brand} {item.name}
                    </strong>
                    {item.shade ? <p>Shade: {item.shade}</p> : null}
                    <p>
                      Qty {item.quantity} · {formatPrice(item.price)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="bag-total">
              Items <strong>{formatPrice(order.itemsTotal)}</strong>
            </p>
            {order.deliveryFee > 0 ? (
              <p className="bag-total">
                Delivery <strong>{formatPrice(order.deliveryFee)}</strong>
              </p>
            ) : null}
            <p className="bag-total">
              Total <strong>{formatPrice(order.total)}</strong>
            </p>
          </div>
          <aside className="admin-help">
            <h2>Customer</h2>
            <ul>
              <li>{order.customer.name}</li>
              <li>
                <a href={`tel:+91${order.customer.phone}`}>{order.customer.phone}</a>
              </li>
              <li>
                {order.customer.fulfillment === "delivery"
                  ? `Delivery in ${shop.deliveryArea}`
                  : `Pickup in ${shop.place}`}
              </li>
              {order.customer.note ? <li>{order.customer.note}</li> : null}
            </ul>
            <h2>Update status</h2>
            <OrderStatusButtons
              id={order.id}
              status={order.status}
              stockHeld={orderHoldsStock(order)}
            />
            <p className="field-help">
              Pending orders do not reduce stock. Confirming an order reduces stock.
              Cancelling or returning an order adds the items back only if stock was
              already held.
            </p>
          </aside>
        </div>
      </main>
    </PageTransition>
  );
}
