export function shadeQuantity(
  product: {
    stock: number;
    shades: string[];
    shadeStock: Record<string, number>;
  },
  shade: string,
) {
  if (product.shades.length === 0) return product.stock;
  return product.shadeStock[shade] ?? 0;
}

export function shadeStockLabel(
  product: {
    stock: number;
    shades: string[];
    shadeStock: Record<string, number>;
  },
  shade: string,
) {
  const quantity = shadeQuantity(product, shade);
  if (quantity <= 0) return "Sold out";
  if (quantity <= 3) return `Only ${quantity} left`;
  return `In stock · ${quantity}`;
}
