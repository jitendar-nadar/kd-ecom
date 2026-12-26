import { shop } from "@/lib/shop";

const kolkata = "Asia/Kolkata";

function kolkataParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: kolkata,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    weekday: value("weekday"),
    minutes: Number(value("hour")) * 60 + Number(value("minute")),
  };
}

export function shopOpenState(now = new Date()) {
  const { weekday, minutes } = kolkataParts(now);

  if (weekday === "Mon") {
    return {
      open: false,
      closedMessage: `The shop is closed on Monday. Hours: ${shop.hours}.`,
    };
  }

  const weekend = weekday === "Sat" || weekday === "Sun";
  const start = weekend ? 9 * 60 : 10 * 60;
  const end = 20 * 60;

  if (minutes < start || minutes >= end) {
    return {
      open: false,
      closedMessage: `The shop is closed now. Hours: ${shop.hours}.`,
    };
  }

  return { open: true, closedMessage: "" };
}

export function isShopOpen(now = new Date()) {
  return shopOpenState(now).open;
}
