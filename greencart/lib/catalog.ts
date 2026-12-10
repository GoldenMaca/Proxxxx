import type { CatalogProduct, Product, Supplier } from "./models";

export const demoSuppliers: Supplier[] = [
  { id: "supplier-grove", name: "Cedar Grove Produce Co. · Demo", short_name: "Cedar Grove", color: "sage" },
  { id: "supplier-dock", name: "Little Dock Dairy · Demo", short_name: "Little Dock", color: "blue" },
  { id: "supplier-pantry", name: "Northstar Pantry · Demo", short_name: "Northstar", color: "gold" },
];

export const demoProducts: Product[] = [
  { id: "tomatoes", supplier_id: "supplier-grove", name: "Roma tomatoes", brand: "Field & Ferry", category: "Produce", pack_size: "25 lb case", unit: "case", demo_price: 28.5, availability: "Available" },
  { id: "avocados", supplier_id: "supplier-grove", name: "Hass avocados", brand: "Orchard Lane", category: "Produce", pack_size: "48 ct case", unit: "case", demo_price: 42, availability: "Low stock" },
  { id: "spinach", supplier_id: "supplier-grove", name: "Baby spinach", brand: "Field & Ferry", category: "Produce", pack_size: "4 × 2.5 lb bags", unit: "case", demo_price: 31.25, availability: "Available" },
  { id: "lemons", supplier_id: "supplier-grove", name: "Lemons", brand: "Orchard Lane", category: "Produce", pack_size: "115 ct case", unit: "case", demo_price: 36.75, availability: "Available" },
  { id: "mozzarella", supplier_id: "supplier-dock", name: "Fresh mozzarella", brand: "Little Dock", category: "Dairy", pack_size: "6 × 1 lb tubs", unit: "case", demo_price: 39, availability: "Available" },
  { id: "oat-milk", supplier_id: "supplier-dock", name: "Barista oat milk", brand: "Morrow Oat", category: "Dairy", pack_size: "6 × 32 fl oz", unit: "case", demo_price: 22.8, availability: "Available" },
  { id: "eggs", supplier_id: "supplier-dock", name: "Pasture-raised eggs", brand: "Sunny Nook", category: "Dairy", pack_size: "15 dozen flat", unit: "flat", demo_price: 48, availability: "Low stock" },
  { id: "olive-oil", supplier_id: "supplier-pantry", name: "Extra virgin olive oil", brand: "Golden Hour", category: "Pantry", pack_size: "4 × 1 gal jugs", unit: "case", demo_price: 76.5, availability: "Available" },
  { id: "flour", supplier_id: "supplier-pantry", name: "All-purpose flour", brand: "Mill House", category: "Pantry", pack_size: "50 lb bag", unit: "bag", demo_price: 24.25, availability: "Available" },
];

export const catalog: CatalogProduct[] = demoProducts.map((product) => ({
  ...product,
  supplier: demoSuppliers.find((supplier) => supplier.id === product.supplier_id)!,
}));
