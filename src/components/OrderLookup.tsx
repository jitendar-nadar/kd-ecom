"use client";

import { useEffect, useState } from "react";
import { isValidIndianMobile, normalizePhone } from "@/lib/bag";
import { readSavedOrders, rememberOrder, type SavedOrderRef } from "@/lib/order-store";
import { formatPrice } from "@/lib/shop";

type PublicOrder = {
  id: string;
  number: string;
  status: string;
  statusLabel: string;
  items: Array<{
    id: string;
    brand: string;
    name: string;
    shade: string;
    quantity: number;
    price: number;
  }>;
  itemsTotal: number;
  deliveryFee: number;
  total: number;
  fulfillment: "pickup" | "delivery";
};

type SavedRow = SavedOrderRef & { live?: PublicOrder; error?: string };

export function OrderLookup() {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [rows, setRows] = useState<SavedRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const saved = readSavedOrders();
    void Promise.all(
      saved.map(async (item) => {
        try {
          const live = await fetchOrder(item.number, item.phone);
          return { ...item, live };
        } catch (caught) {
          return {
            ...item,
            error: caught instanceof Error ? caught.message : "Could not load this order.",
          };
        }
      }),
    ).then(setRows);
  }, []);

  async function lookup(nextNumber: string, nextPhone: string) {
    const normalized = normalizePhone(nextPhone);
    if (!nextNumber.trim() || !normalized || !isValidIndianMobile(normalized)) {
      setError("Add the order number and the 10-digit mobile number used for the order.");
      setOrder(null);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const live = await fetchOrder(nextNumber, normalized);
      rememberOrder({
        number: live.number,
        phone: normalized,
        createdAt: new Date().toISOString(),
      });
      setNumber(live.number);
      setPhone(normalized);
      setOrder(live);
      setRows((current) => {
        const next = [
          { number: live.number, phone: normalized, createdAt: new Date().toISOString(), live },
          ...current.filter((item) => item.number !== live.number),
        ];
        return next;
      });
    } catch (caught) {
      setOrder(null);
      setError(caught instanceof Error ? caught.message : "Could not load this order.");
    } finally {
      setLoading(false);
    }
  }

  async function onCancel() {
    if (!order) return;
    setCancelling(true);
    setError("");
    try {
      const response = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: order.number, phone }),
      });
      const data = (await response.json()) as { order?: PublicOrder; error?: string };
      if (!response.ok || !data.order) {
        throw new Error(data.error ?? "Could not cancel this order.");
      }
      setOrder(data.order);
      setRows((current) =>
        current.map((item) =>
          item.number === data.order?.number ? { ...item, live: data.order } : item,
        ),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not cancel this order.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="order-lookup">
      <section className="panel">
        <p className="kicker">Orders</p>
        <h1>Check an order</h1>
        <p className="lede">
          Enter the order number and the mobile number used at checkout. Status stays
          here after WhatsApp is sent.
        </p>
        <form
          className="stack-form"
          onSubmit={(event) => {
            event.preventDefault();
            void lookup(number, phone);
          }}
        >
          <label>
            Order number
            <input
              value={number}
              onChange={(event) => setNumber(event.target.value.toUpperCase())}
              placeholder="KAV-20261226-001"
              autoCapitalize="characters"
              required
            />
          </label>
          <label>
            Mobile number
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              placeholder="10-digit mobile number"
              required
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Checking…" : "Check order"}
          </button>
        </form>
      </section>

      {order ? (
        <section className="panel">
          <p className="kicker">Status</p>
          <h2>{order.number}</h2>
          <p className="lede">{order.statusLabel}</p>
          <ul className="order-item-list">
            {order.items.map((item) => (
              <li key={`${item.id}-${item.shade}`} className="bag-item">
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
            Total <strong>{formatPrice(order.total)}</strong>
          </p>
          <p>
            {order.fulfillment === "delivery" ? "Delivery in Valliyur" : "Pickup in Valliyur"}
          </p>
          {order.status === "pending" ? (
            <p className="not-found-actions">
              <button
                className="btn ghost"
                type="button"
                disabled={cancelling}
                onClick={() => void onCancel()}
              >
                {cancelling ? "Cancelling…" : "Cancel pending order"}
              </button>
            </p>
          ) : null}
        </section>
      ) : null}

      {rows.length > 0 ? (
        <section className="panel">
          <p className="kicker">This browser</p>
          <h2>Recent orders</h2>
          <ul className="recent-orders">
            {rows.map((row) => (
              <li key={row.number}>
                <button
                  className="recent-order"
                  type="button"
                  onClick={() => {
                    setNumber(row.number);
                    setPhone(row.phone);
                    void lookup(row.number, row.phone);
                  }}
                >
                  <strong>{row.number}</strong>
                  <span>{row.live?.statusLabel || row.error || "Pending"}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

async function fetchOrder(number: string, phone: string) {
  const query = new URLSearchParams({ number, phone });
  const response = await fetch(`/api/orders?${query.toString()}`);
  const data = (await response.json()) as { order?: PublicOrder; error?: string };
  if (!response.ok || !data.order) {
    throw new Error(data.error ?? "Could not load this order.");
  }
  return data.order;
}
