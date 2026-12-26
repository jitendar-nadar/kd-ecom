import { NextResponse } from "next/server";
import { shopOpenState } from "@/lib/hours";
import { isInStock, type Product } from "@/lib/products";
import { categories, shop } from "@/lib/shop";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function publicJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders });
}

export function publicOptions() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export function shopPayload() {
  const hours = shopOpenState();
  return {
    name: shop.name,
    mark: shop.mark,
    tagline: shop.tagline,
    place: shop.place,
    phoneDisplay: shop.phoneDisplay,
    phoneTel: shop.phoneTel,
    whatsapp: shop.whatsapp,
    hours: shop.hours,
    open: hours.open,
    closedMessage: hours.closedMessage,
    deliveryArea: shop.deliveryArea,
    deliveryFee: shop.deliveryFee,
    categories: [...categories],
  };
}

export function publicProduct(product: Product, origin: string) {
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    description: product.description,
    category: product.category,
    size: product.size,
    price: product.price,
    stock: product.stock,
    inStock: isInStock(product),
    shades: product.shades,
    shadeStock: product.shadeStock,
    image: product.image,
    imageUrl: product.image ? new URL(product.image, origin).toString() : null,
    listed: product.listed,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export function requestOrigin(request: Request) {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedHost) {
    return `${forwardedProto || url.protocol.replace(":", "")}://${forwardedHost}`;
  }
  return url.origin;
}
