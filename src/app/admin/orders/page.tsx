import Link from "next/link";
import { redirect } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { isAdmin } from "@/lib/auth";
import {
  formatOrderDate,
  orderHoldsStock,
  orderStatusLabel,
  orderStatuses,
  readOrders,
  type OrderStatus,
} from "@/lib/orders";
import { shopOpenState } from "@/lib/hours";
import { formatPrice } from "@/lib/shop";

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function statusClass(status: OrderStatus) {
  if (status === "confirmed" || status === "completed") return "status-pill live";
  if (status === "cancelled" || status === "returned") return "status-pill out";
  return "status-pill";
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    status?: string | string[];
  }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");

  const params = await searchParams;
  const q = firstValue(params.q).trim();
  const status = firstValue(params.status).trim();
  const orders = await readOrders();
  const hours = shopOpenState();
  const pendingCount = orders.filter((order) => order.status === "pending").length;
  const returnedCount = orders.filter((order) => order.status === "returned").length;
  const visible = orders.filter((order) => {
    if (status && order.status !== status) return false;
    if (!q) return true;
    const haystack =
      `${order.number} ${order.customer.name} ${order.customer.phone} ${order.customer.note}`.toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((term) => haystack.includes(term));
  });

  return (
    <PageTransition>
      <main className="shell">
        <div className="admin-head">
          <div>
            <p className="kicker">Sales</p>
            <h1>Orders</h1>
            <p className="lede">
              Saved WhatsApp orders for later reference, confirmation, and returns.
              Pending orders do not reduce stock until you confirm them.
            </p>
            {hours.open ? null : <p className="form-error">{hours.closedMessage}</p>}
          </div>
        </div>

        <div className="admin-stats">
          <article>
            <p>Total orders</p>
            <strong>{orders.length}</strong>
          </article>
          <article>
            <p>Pending</p>
            <strong>{pendingCount}</strong>
          </article>
          <article>
            <p>Returned</p>
            <strong>{returnedCount}</strong>
          </article>
          <article>
            <p>Completed</p>
            <strong>{orders.filter((order) => order.status === "completed").length}</strong>
          </article>
        </div>

        <form className="listing-filters admin-filters" action="/admin/orders" method="get">
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Order number, name, or phone"
            />
          </label>
          <label>
            Status
            <select name="status" defaultValue={status}>
              <option value="">All orders</option>
              {orderStatuses.map((item) => (
                <option key={item} value={item}>
                  {orderStatusLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <button className="btn" type="submit">
            Filter orders
          </button>
          {q || status ? (
            <Link className="btn ghost" href="/admin/orders">
              Clear
            </Link>
          ) : null}
        </form>

        <p className="listing-count">
          Showing {visible.length} of {orders.length} {orders.length === 1 ? "order" : "orders"}
        </p>

        {orders.length === 0 ? (
          <div className="empty">
            <h3>No orders yet.</h3>
            <p>Orders appear here after a customer sends the bag on WhatsApp.</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            <h3>No orders match these filters.</h3>
            <p>Try another search or status.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Fulfillment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.number}</strong>
                      <p className="order-meta">{formatOrderDate(order.createdAt)}</p>
                    </td>
                    <td data-label="Customer">
                      {order.customer.name}
                      <p className="order-meta">{order.customer.phone}</p>
                    </td>
                    <td data-label="Fulfillment">
                      {order.customer.fulfillment === "delivery" ? "Delivery" : "Pickup"}
                    </td>
                    <td data-label="Total">{formatPrice(order.total)}</td>
                    <td data-label="Status">
                      <span className={statusClass(order.status)}>
                        {orderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td data-label="Stock">
                      {orderHoldsStock(order) ? "Held" : "Not held"}
                    </td>
                    <td data-label="Actions">
                      <Link
                        className="admin-action"
                        href={`/admin/orders/${order.id}`}
                        transitionTypes={["nav-forward"]}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </PageTransition>
  );
}
