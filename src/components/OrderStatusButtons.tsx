"use client";

import { updateOrderStatusAction } from "@/lib/actions";
import type { OrderStatus } from "@/lib/orders";

const actions: Array<{
  status: OrderStatus;
  label: string;
  confirm?: string;
}> = [
  { status: "confirmed", label: "Confirm order" },
  { status: "completed", label: "Mark completed" },
  {
    status: "cancelled",
    label: "Cancel order",
    confirm: "Cancel this order and return the items to stock?",
  },
  {
    status: "returned",
    label: "Mark returned",
    confirm: "Mark this order as returned and add the items back to stock?",
  },
];

export function OrderStatusButtons({
  id,
  status,
}: {
  id: string;
  status: OrderStatus;
}) {
  const available = actions.filter((action) => {
    if (status === "pending") return action.status === "confirmed" || action.status === "cancelled";
    if (status === "confirmed") {
      return action.status === "completed" || action.status === "cancelled" || action.status === "returned";
    }
    if (status === "completed") return action.status === "returned";
    return false;
  });

  if (available.length === 0) {
    return <p className="lede">This order is closed. The saved details stay here for reference.</p>;
  }

  return (
    <div className="order-status-actions">
      {available.map((action) => (
        <form
          key={action.status}
          action={updateOrderStatusAction}
          onSubmit={(event) => {
            if (action.confirm && !window.confirm(action.confirm)) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value={action.status} />
          <button
            className={action.status === "cancelled" || action.status === "returned" ? "btn ghost" : "btn"}
            type="submit"
          >
            {action.label}
          </button>
        </form>
      ))}
    </div>
  );
}
