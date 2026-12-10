import type { CartItem } from "./models";

export function cartTotal(items: CartItem[]) {
  const cents = items.reduce(
    (total, item) => total + Math.round(item.price * 100) * item.quantity,
    0,
  );
  return cents / 100;
}

export function supplierSubtotals(items: CartItem[]) {
  return items.reduce<Record<string, number>>((totals, item) => {
    const currentCents = Math.round((totals[item.supplier_name] ?? 0) * 100);
    totals[item.supplier_name] =
      (currentCents + Math.round(item.price * 100) * item.quantity) / 100;
    return totals;
  }, {});
}

export function cartCsv(items: CartItem[]) {
  const quote = (value: string | number) =>
    `"${String(value).replaceAll('"', '""')}"`;
  const rows = [
    ["Supplier", "Item", "Brand", "Pack size", "Quantity", "Demo unit price", "Subtotal", "Notes"],
  ];
  const sortedItems = [...items].sort((a, b) =>
    a.supplier_name.localeCompare(b.supplier_name),
  );
  for (const item of sortedItems) {
    rows.push([
      item.supplier_name,
      item.product_name,
      item.brand,
      item.pack_size,
      String(item.quantity),
      item.price.toFixed(2),
      (item.price * item.quantity).toFixed(2),
      item.note,
    ]);
  }
  rows.push(["", "", "", "", "", "Estimated total", cartTotal(items).toFixed(2), ""]);
  return rows.map((row) => row.map(quote).join(",")).join("\r\n");
}
