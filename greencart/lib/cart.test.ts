import { describe, expect, it } from "vitest";
import { cartCsv, cartTotal, supplierSubtotals } from "./cart";
import type { CartItem } from "./models";

const items: CartItem[] = [
  { id: "1", product_id: "tomatoes", product_name: "Roma tomatoes", supplier_name: "Cedar Grove", supplier_id: "s1", brand: "Field & Ferry", pack_size: "25 lb case", unit: "case", quantity: 2, price: 28.5, note: "", added_by: "Maya", added_at: "2026-01-01" },
  { id: "2", product_id: "eggs", product_name: "Eggs, 15 dozen", supplier_name: "Little Dock", supplier_id: "s2", brand: "Sunny Nook", pack_size: "15 dozen flat", unit: "flat", quantity: 1, price: 48, note: "Keep chilled", added_by: "Maya", added_at: "2026-01-01" },
];

describe("cart helpers", () => {
  it("calculates quantities, supplier subtotals, and an empty cart total", () => {
    expect(cartTotal(items)).toBe(105);
    expect(cartTotal([])).toBe(0);
    expect(supplierSubtotals(items)).toEqual({ "Cedar Grove": 57, "Little Dock": 48 });
    expect(cartTotal([{ ...items[0]!, price: 0.1, quantity: 3 }])).toBe(0.3);
  });

  it("exports a supplier-grouped CSV and safely quotes values", () => {
    const csv = cartCsv([{ ...items[0]!, note: 'Need "large", please' }, items[1]!]);
    expect(csv.indexOf('"Cedar Grove"')).toBeLessThan(csv.indexOf('"Little Dock"'));
    expect(csv).toContain('"Need ""large"", please"');
    expect(csv).toContain('"Estimated total","105.00"');
  });
});
