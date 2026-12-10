export type Role = "Owner" | "Manager" | "Staff";
export type CartStatus =
  | "Draft"
  | "Ready for review"
  | "Approved"
  | "Marked as ordered";

export type Supplier = {
  id: string;
  name: string;
  short_name: string;
  color: string;
};

export type Product = {
  id: string;
  supplier_id: string;
  name: string;
  brand: string;
  category: string;
  pack_size: string;
  unit: string;
  demo_price: number;
  availability: "Available" | "Low stock" | "Unavailable";
};

export type CartItem = {
  id: string;
  product_id: string;
  product_name: string;
  supplier_name: string;
  supplier_id: string;
  brand: string;
  pack_size: string;
  unit: string;
  quantity: number;
  price: number;
  note: string;
  added_by: string;
  added_at: string;
};

export type SavedList = {
  id: string;
  name: string;
  cadence: "None" | "Weekly" | "Every 2 weeks";
  last_used: string;
  item_count: number;
};

export type AppNotification = {
  id: string;
  product_id: string;
  product_name: string;
  supplier_name: string;
  note: string;
  substitute_product_id: string | null;
  read: boolean;
  created_at: string;
};

export type CatalogProduct = Product & { supplier: Supplier };

export type WorkspaceContext = {
  id: string;
  name: string;
  type: string;
  role: Role;
  userId: string;
};
