"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useBag } from "@/components/BagProvider";
import {
  bagItemKey,
  bagTotal,
  isValidIndianMobile,
  normalizePhone,
  type BagIssue,
  type BagItem,
  type CustomerDetails,
} from "@/lib/bag";
import { shopOpenState } from "@/lib/hours";
import { rememberOrder } from "@/lib/order-store";
import {
  bagOrderMessage,
  deliveryFeeFor,
  formatPrice,
  orderTotal,
  shop,
  whatsappHref,
} from "@/lib/shop";

type CheckResponse = {
  ok: boolean;
  blocking: boolean;
  priceChanged: boolean;
  items: Array<{
    id: string;
    quantity: number;
    shade: string;
    previousPrice: number | null;
    product: {
      id: string;
      brand: string;
      name: string;
      price: number;
      stock: number;
      shades: string[];
      shadeStock: Record<string, number>;
      image: string | null;
      listed: boolean;
    };
  }>;
  issues: BagIssue[];
  error?: string;
};

export function BagCheckout() {
  const { items, ready, setQuantity, removeItem, replaceItems, clearBag } = useBag();
  const [customer, setCustomer] = useState<CustomerDetails>({
    name: "",
    phone: "",
    fulfillment: "pickup",
    note: "",
  });
  const [issues, setIssues] = useState<BagIssue[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [priceReview, setPriceReview] = useState(false);
  const [sent, setSent] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  const itemsTotal = useMemo(() => bagTotal(items), [items]);
  const fee = deliveryFeeFor(customer.fulfillment);
  const total = orderTotal(itemsTotal, customer.fulfillment);
  const hours = shopOpenState();

  function updateCustomer(patch: Partial<CustomerDetails>) {
    setCustomer((current) => ({ ...current, ...patch }));
    setError("");
  }

  function validateCustomer() {
    const name = customer.name.trim();
    const phone = normalizePhone(customer.phone);
    if (name.length < 2) return "Add your name.";
    if (!phone || !isValidIndianMobile(phone)) {
      return "Add a valid 10-digit Indian mobile number.";
    }
    if (customer.fulfillment === "delivery" && customer.note.trim().length < 6) {
      return "Add the delivery address in Valliyur.";
    }
    return null;
  }

  async function sendOrder() {
    const customerError = validateCustomer();
    if (customerError) {
      setError(customerError);
      return;
    }
    if (items.length === 0) {
      setError("Add products to the bag before sending the order.");
      return;
    }
    if (!hours.open) {
      setError(hours.closedMessage);
      return;
    }

    setChecking(true);
    setError("");
    setNotice("");
    setIssues([]);

    try {
      const response = await fetch("/api/bag/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            shade: item.shade,
            price: item.price,
          })),
        }),
      });
      const result = (await response.json()) as CheckResponse;
      if (!response.ok) {
        setError(result.error ?? "Could not check the bag. Try again.");
        return;
      }

      const liveItems = mergeCheckedItems(items, result);
      replaceItems(liveItems);
      setIssues(result.issues);

      if (result.blocking) {
        setPriceReview(false);
        setError("The bag changed. Review the items below before sending.");
        return;
      }

      if (result.priceChanged && !priceReview) {
        setPriceReview(true);
        setNotice("Some prices changed. Review the updated total, then send the order.");
        return;
      }

      const phone = normalizePhone(customer.phone) ?? customer.phone.trim();
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: liveItems.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            shade: item.shade,
            price: item.price,
          })),
          customer: {
            ...customer,
            name: customer.name.trim(),
            phone,
            note: customer.note.trim(),
          },
        }),
      });
      const saved = (await orderResponse.json()) as {
        ok?: boolean;
        error?: string;
        blocking?: boolean;
        priceChanged?: boolean;
        issues?: BagIssue[];
        order?: { number: string };
      };
      if (!orderResponse.ok || !saved.order) {
        if (saved.issues) setIssues(saved.issues);
        if (saved.priceChanged) {
          setPriceReview(true);
          setNotice("Some prices changed. Review the updated total, then send the order.");
        }
        setError(saved.error ?? "Could not save the order. Try again.");
        return;
      }

      const href = whatsappHref(
        bagOrderMessage(
          liveItems,
          {
            ...customer,
            name: customer.name.trim(),
            phone,
            note: customer.note.trim(),
          },
          saved.order.number,
        ),
      );
      const opened = window.open(href, "_blank", "noopener,noreferrer");
      if (!opened) {
        await fetch("/api/orders/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ number: saved.order.number, phone }),
        });
        setError(
          `WhatsApp did not open. Order ${saved.order.number} was cancelled so stock stays available. Allow pop-ups and try again.`,
        );
        return;
      }
      rememberOrder({
        number: saved.order.number,
        phone,
        createdAt: new Date().toISOString(),
      });
      clearBag();
      setOrderNumber(saved.order.number);
      setPriceReview(false);
      setSent(true);
    } catch {
      setError("Could not check the bag. Try again.");
    } finally {
      setChecking(false);
    }
  }

  if (!ready) {
    return (
      <div className="panel">
        <p className="kicker">Bag</p>
        <h1>Your bag</h1>
        <p className="lede">Loading the products you added.</p>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="panel">
        <p className="kicker">Order</p>
        <h1>WhatsApp is open with your order.</h1>
        <p className="lede">
          {orderNumber ? `Order ${orderNumber} is saved for the shop. ` : ""}
          Send the message to confirm it with the shop. The bag is cleared on this device.
          Hours: {shop.hours}. You can check the order status later with the order number
          and mobile number.
        </p>
        <p className="not-found-actions">
          <Link className="btn" href="/">
            Browse products
          </Link>
          <Link className="btn ghost" href="/orders">
            Check order status
          </Link>
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="panel">
        <p className="kicker">Bag</p>
        <h1>Your bag is empty.</h1>
        <p className="lede">Add listed products, choose a shade if needed, then send the order on WhatsApp.</p>
        <p className="not-found-actions">
          <Link className="btn" href="/">
            Browse products
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="bag-layout">
      <section className="panel">
        <p className="kicker">Bag</p>
        <h1>Review your order</h1>
        <p className="lede">
          The shop rechecks stock, shades, listing, and prices before WhatsApp opens.
        </p>
        <ul className="bag-list">
          {items.map((item) => {
            const itemIssues = issues.filter(
              (issue) => issue.id === item.id && issue.shade === item.shade,
            );
            return (
              <li key={bagItemKey(item.id, item.shade)} className="bag-item">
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
                  <p>{formatPrice(item.price)}</p>
                  {itemIssues.map((issue) => (
                    <p key={`${issue.code}-${issue.message}`} className="form-error">
                      {issue.message}
                    </p>
                  ))}
                  <div className="bag-item-actions">
                    <label>
                      Qty
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, item.stock)}
                        value={item.quantity}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          if (!Number.isFinite(next)) return;
                          setQuantity(item.id, item.shade, Math.max(1, Math.round(next)));
                          setPriceReview(false);
                        }}
                      />
                    </label>
                    <button
                      className="text-button danger"
                      type="button"
                      onClick={() => removeItem(item.id, item.shade)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="bag-total">
          Items <strong>{formatPrice(itemsTotal)}</strong>
        </p>
        {fee > 0 ? (
          <p className="bag-total">
            Delivery <strong>{formatPrice(fee)}</strong>
          </p>
        ) : null}
        <p className="bag-total">
          Total <strong>{formatPrice(total)}</strong>
        </p>
      </section>

      <section className="panel">
        <p className="kicker">Your details</p>
        <h2>Send on WhatsApp</h2>
        <p className="lede">
          Pickup in {shop.place}. Delivery in {shop.deliveryArea} is {formatPrice(shop.deliveryFee)}.
          Hours: {shop.hours}.
          {hours.open ? "" : ` ${hours.closedMessage}`}
        </p>
        <form
          className="stack-form"
          onSubmit={(event) => {
            event.preventDefault();
            void sendOrder();
          }}
        >
          <label>
            Name
            <input
              value={customer.name}
              onChange={(event) => updateCustomer({ name: event.target.value })}
              autoComplete="name"
              required
            />
          </label>
          <label>
            Phone
            <input
              value={customer.phone}
              onChange={(event) => updateCustomer({ phone: event.target.value })}
              inputMode="tel"
              autoComplete="tel"
              placeholder="10-digit mobile number"
              required
            />
          </label>
          <fieldset className="fulfillment-picker">
            <legend>Pickup or delivery</legend>
            <label className="check">
              <input
                type="radio"
                name="fulfillment"
                checked={customer.fulfillment === "pickup"}
                onChange={() => updateCustomer({ fulfillment: "pickup" })}
              />
              Pickup in {shop.place}
            </label>
            <label className="check">
              <input
                type="radio"
                name="fulfillment"
                checked={customer.fulfillment === "delivery"}
                onChange={() => updateCustomer({ fulfillment: "delivery" })}
              />
              Delivery in {shop.deliveryArea} · {formatPrice(shop.deliveryFee)}
            </label>
          </fieldset>
          <label>
            {customer.fulfillment === "delivery" ? "Delivery address" : "Pickup note"}
            <textarea
              rows={3}
              value={customer.note}
              onChange={(event) => updateCustomer({ note: event.target.value })}
              placeholder={
                customer.fulfillment === "delivery"
                  ? "House, street, and area in Valliyur"
                  : "Preferred pickup time, if any"
              }
              required={customer.fulfillment === "delivery"}
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          {notice ? <p className="bag-notice">{notice}</p> : null}
          <button className="btn whatsapp" type="submit" disabled={checking || !hours.open}>
            {checking
              ? "Checking bag…"
              : !hours.open
                ? "Shop is closed"
                : priceReview
                  ? "Send updated order"
                  : "Check bag and send"}
          </button>
        </form>
      </section>
    </div>
  );
}

function mergeCheckedItems(current: BagItem[], result: CheckResponse): BagItem[] {
  return current.map((item) => {
    const checked = result.items.find(
      (entry) => entry.id === item.id && entry.shade === item.shade,
    );
    if (!checked) return item;
    const shadeStock = checked.product.shadeStock ?? {};
    const stock =
      item.shade && checked.product.shades.length > 0
        ? (shadeStock[item.shade] ?? 0)
        : checked.product.stock;
    return {
      ...item,
      brand: checked.product.brand,
      name: checked.product.name,
      price: checked.product.price,
      stock,
      shades: checked.product.shades,
      shadeStock,
      image: checked.product.image,
    };
  });
}
