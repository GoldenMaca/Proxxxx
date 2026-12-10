"use client";

import {
  ArrowRight, Bell, CalendarDays, Check, CheckCircle2,
  ChevronDown, CircleHelp, ClipboardList, Download, Ellipsis,
  Home, LoaderCircle, LogOut, Minus, Plus, Search, Settings2, ShoppingBasket,
  ShoppingCart, Trash2, Users, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { catalog as sampleCatalog, demoProducts, demoSuppliers } from "@/lib/catalog";
import { cartCsv, cartTotal, supplierSubtotals } from "@/lib/cart";
import { createClient } from "@/lib/supabase/client";
import type {
  AppNotification, CartItem, CartStatus, CatalogProduct, Product, Role,
  SavedList, Supplier, WorkspaceContext,
} from "@/lib/models";

type Props = { demo: boolean };
type DashboardProps = Props & { initialWorkspaceId?: string };
type Tab = "Overview" | "Catalog" | "My cart" | "Saved lists" | "Notifications" | "Team";
type PersistedDemo = {
  items: CartItem[];
  lists: SavedList[];
  listItems: Record<string, CartItem[]>;
  notifications: AppNotification[];
  status: CartStatus;
  orderedCount: number;
  orderHistory: {
    id: string;
    cart_id: string;
    marked_at: string;
    cancellation_deadline: string;
    canceled_at: string | null;
    note: string;
  }[];
  cancellationWindow: 30 | 60;
};

const demoNow = new Date();
const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(demoNow);
const nextOrderDate = new Date(demoNow);
nextOrderDate.setDate(demoNow.getDate() + ((11 - demoNow.getDay()) % 7 || 7));
const nextOrderLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(nextOrderDate);
const sampleCart: CartItem[] = [
  { id: "sample-cart-tomatoes", product_id: "tomatoes", product_name: "Roma tomatoes", supplier_name: "Cedar Grove Produce Co. · Demo", supplier_id: "supplier-grove", brand: "Field & Ferry", pack_size: "25 lb case", unit: "case", quantity: 2, price: 28.5, note: "", added_by: "Maya Chen", added_at: new Date().toISOString() },
  { id: "sample-cart-avocados", product_id: "avocados", product_name: "Hass avocados", supplier_name: "Cedar Grove Produce Co. · Demo", supplier_id: "supplier-grove", brand: "Orchard Lane", pack_size: "48 ct case", unit: "case", quantity: 1, price: 42, note: "Ripe by Thursday, please", added_by: "Maya Chen", added_at: new Date().toISOString() },
  { id: "sample-cart-oat-milk", product_id: "oat-milk", product_name: "Barista oat milk", supplier_name: "Little Dock Dairy · Demo", supplier_id: "supplier-dock", brand: "Morrow Oat", pack_size: "6 × 32 fl oz", unit: "case", quantity: 2, price: 22.8, note: "", added_by: "Jordan Lee", added_at: new Date().toISOString() },
];
const sampleLists: SavedList[] = [
  { id: "weekly-produce", name: "Weekly produce", cadence: "Weekly", last_used: "Used yesterday", item_count: 5 },
  { id: "truck-restock", name: "Truck restock", cadence: "Every 2 weeks", last_used: "Used 6 days ago", item_count: 8 },
];
const demoListItems: Record<string, CartItem[]> = {
  "weekly-produce": [sampleCart[0]!, sampleCart[1]!, { ...sampleCart[0]!, id: "saved-spinach", product_id: "spinach", product_name: "Baby spinach", brand: "Field & Ferry", pack_size: "4 × 2.5 lb bags", quantity: 1, price: 31.25 }],
  "truck-restock": [sampleCart[2]!, { ...sampleCart[0]!, id: "saved-eggs", product_id: "eggs", product_name: "Pasture-raised eggs", supplier_name: "Little Dock Dairy · Demo", supplier_id: "supplier-dock", brand: "Sunny Nook", pack_size: "15 dozen flat", quantity: 1, price: 48 }],
};

function price(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function productMark(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function localId() {
  return globalThis.crypto?.randomUUID?.() ?? `gc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function niceRole(role: string | null | undefined): Role {
  return role === "Owner" || role === "Manager" ? role : "Staff";
}

function LockKeyholeSmall() {
  return <Settings2 size={16} aria-hidden="true" />;
}

export default function Dashboard({ demo, initialWorkspaceId = "" }: DashboardProps) {
  const router = useRouter();
  const supabase = useMemo(() => demo ? null : createClient(), [demo]);
  const [tab, setTab] = useState<Tab>("Overview");
  const [search, setSearch] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("All suppliers");
  const [categoryFilter, setCategoryFilter] = useState("All items");
  const [cartItems, setCartItems] = useState<CartItem[]>(demo ? sampleCart : []);
  const [products, setProducts] = useState<CatalogProduct[]>(demo ? sampleCatalog : []);
  const [lists, setLists] = useState<SavedList[]>(demo ? sampleLists : []);
  const [listItems, setListItems] = useState<Record<string, CartItem[]>>(demo ? demoListItems : {});
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [cartStatus, setCartStatus] = useState<CartStatus>("Draft");
  const [suppliers, setSuppliers] = useState<Supplier[]>(demo ? demoSuppliers : []);
  const [workspace, setWorkspace] = useState<WorkspaceContext | null>(demo ? {
    id: "demo-workspace", name: "Juniper Kitchen", type: "restaurant", role: "Owner", userId: "demo-user",
  } : null);
  const [workspaces, setWorkspaces] = useState<WorkspaceContext[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(initialWorkspaceId);
  const [members, setMembers] = useState<{ user_id: string; role: Role }[]>([]);
  const [userEmail, setUserEmail] = useState("maya@juniperkitchen.example");
  const [cartId, setCartId] = useState(demo ? "demo-cart" : "");
  const [orderedCount, setOrderedCount] = useState(0);
  const [orderHistory, setOrderHistory] = useState<PersistedDemo["orderHistory"]>([]);
  const [cancellationWindow, setCancellationWindow] = useState<30 | 60>(30);
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [saveListOpen, setSaveListOpen] = useState(false);
  const [saveListName, setSaveListName] = useState("");
  const [unavailableProduct, setUnavailableProduct] = useState<CatalogProduct | null>(null);
  const [substituteId, setSubstituteId] = useState("");
  const [unavailableNote, setUnavailableNote] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"Manager" | "Staff">("Staff");
  const [inviteSent, setInviteSent] = useState(false);
  const [orderDate, setOrderDate] = useState("");
  const [demoLoaded, setDemoLoaded] = useState(!demo);
  const orderDisplayDate = orderDate
    ? new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" })
      .format(new Date(`${orderDate}T12:00:00`))
    : nextOrderLabel;

  const canManage = workspace?.role === "Owner" || workspace?.role === "Manager";
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const cartValue = cartTotal(cartItems);
  const subtotals = supplierSubtotals(cartItems);
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesTerm = !term || [
        product.name, product.brand, product.supplier.name, product.category, product.pack_size,
      ].some((value) => value.toLowerCase().includes(term));
      const matchesSupplier = supplierFilter === "All suppliers" || product.supplier.id === supplierFilter;
      const matchesCategory = categoryFilter === "All items" || product.category === categoryFilter;
      return matchesTerm && matchesSupplier && matchesCategory;
    });
  }, [products, search, supplierFilter, categoryFilter]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }, []);

  useEffect(() => {
    if (demo) {
      try {
        const saved = localStorage.getItem("greencart-demo-v1");
        if (saved) {
          const value = JSON.parse(saved) as Partial<PersistedDemo>;
          if (Array.isArray(value.items)) setCartItems(value.items);
          if (Array.isArray(value.lists)) setLists(value.lists);
          if (value.listItems) setListItems(value.listItems);
          if (Array.isArray(value.notifications)) setNotifications(value.notifications);
          if (value.status) setCartStatus(value.status);
          if (typeof value.orderedCount === "number") setOrderedCount(value.orderedCount);
          if (Array.isArray(value.orderHistory)) setOrderHistory(value.orderHistory.map((record) => ({
            ...record,
            cart_id: record.cart_id ?? "",
            cancellation_deadline: record.cancellation_deadline
              ?? new Date(new Date(record.marked_at).getTime() + 30 * 60_000).toISOString(),
            canceled_at: record.canceled_at ?? null,
          })));
          if (value.cancellationWindow === 30 || value.cancellationWindow === 60) setCancellationWindow(value.cancellationWindow);
        }
      } catch {
        localStorage.removeItem("greencart-demo-v1");
      }
      setDemoLoaded(true);
      setLoading(false);
      return;
    }

    let active = true;
    async function loadWorkspace() {
      setLoading(true);
      setError("");
      try {
        const { data: { user }, error: userError } = await supabase!.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          router.replace("/");
          return;
        }
        setUserEmail(user.email ?? "Team member");
        const { data: memberships, error: memberError } = await supabase!
          .from("workspace_members")
          .select("workspace_id, role, workspace:workspaces(id, name, type, cancellation_window_minutes)")
          .order("created_at");
        if (memberError) throw memberError;
        const availableWorkspaces = (memberships ?? []).flatMap((entry) => {
          const entryWorkspace = Array.isArray(entry.workspace) ? entry.workspace[0] : entry.workspace;
          return entryWorkspace ? [{
            id: entryWorkspace.id,
            name: entryWorkspace.name,
            type: entryWorkspace.type,
            role: niceRole(entry.role),
            userId: user.id,
          }] : [];
        });
        setWorkspaces(availableWorkspaces);
        if (availableWorkspaces.length === 0) {
          router.replace("/businesses");
          return;
        }
        const selected = availableWorkspaces.find((entry) => entry.id === selectedWorkspaceId);
        if (!selected) {
          setSelectedWorkspaceId(availableWorkspaces[0]!.id);
          return;
        }
        const membership = memberships?.find((entry) => entry.workspace_id === selected.id);
        const workspaceData = Array.isArray(membership?.workspace)
          ? membership.workspace[0]
          : membership?.workspace;
        if (!membership || !workspaceData) {
          router.replace("/businesses");
          return;
        }
        const context: WorkspaceContext = {
          id: workspaceData.id,
          name: workspaceData.name,
          type: workspaceData.type,
          role: niceRole(membership.role),
          userId: user.id,
        };
        const [supplierResult, productResult, memberResult, cartResult, listResult, noticeResult, orderResult] = await Promise.all([
          supabase!.from("suppliers").select("id,name,short_name,color").order("short_name"),
          supabase!.from("products").select("id,supplier_id,name,brand,category,pack_size,unit,demo_price,availability,supplier:suppliers(id,name,short_name,color)").order("name"),
          supabase!.from("workspace_members").select("user_id,role").eq("workspace_id", context.id),
          supabase!.from("carts").select("id,status,planned_for").eq("workspace_id", context.id).order("updated_at", { ascending: false }).limit(1),
          supabase!.from("saved_lists").select("id,name,reminder_cadence,last_used_at,saved_list_items(count)").eq("workspace_id", context.id).order("updated_at", { ascending: false }),
          supabase!.from("notifications").select("id,product_id,product_name,supplier_name,note,substitute_product_id,is_read,created_at").eq("workspace_id", context.id).order("created_at", { ascending: false }),
          supabase!.from("order_records").select("id,cart_id,marked_at,cancellation_deadline,canceled_at,note").eq("workspace_id", context.id).order("marked_at", { ascending: false }),
        ]);
        for (const result of [supplierResult, productResult, memberResult, cartResult, listResult, noticeResult, orderResult]) {
          if (result.error) throw result.error;
        }
        if (!active) return;
        const availableSuppliers = (supplierResult.data ?? []) as Supplier[];
        const productRows = (productResult.data ?? []) as (Product & { supplier: Supplier | Supplier[] | null })[];
        setWorkspace(context);
        setCancellationWindow(workspaceData.cancellation_window_minutes === 60 ? 60 : 30);
        setSuppliers(availableSuppliers);
        setProducts(productRows.flatMap((product) => {
          const supplier = Array.isArray(product.supplier) ? product.supplier[0] : product.supplier;
          return supplier ? [{ ...product, demo_price: Number(product.demo_price), supplier }] : [];
        }));
        setMembers((memberResult.data ?? []).map((member) => ({
          user_id: member.user_id,
          role: niceRole(member.role),
        })));
        let currentCart = cartResult.data?.[0];
        if (!currentCart) {
          const { data: createdCart, error: createError } = await supabase!
            .from("carts")
            .insert({ workspace_id: context.id, created_by: context.userId })
            .select("id,status,planned_for")
            .single();
          if (createError) throw createError;
          currentCart = createdCart;
        }
        setCartId(currentCart.id);
        setCartStatus(currentCart.status as CartStatus);
        setOrderDate(currentCart.planned_for ?? "");
        const [cartItemResult, savedItemResult] = await Promise.all([
          supabase!.from("cart_items").select("id,product_id,product_name,supplier_name,supplier_id,brand,pack_size,unit,quantity,price_snapshot,note,added_by,added_at").eq("workspace_id", context.id).eq("cart_id", currentCart.id).order("added_at"),
          supabase!.from("saved_list_items").select("saved_list_id,id,product_id,product_name,supplier_name,supplier_id,brand,pack_size,unit,quantity,price_snapshot,note").eq("workspace_id", context.id),
        ]);
        if (cartItemResult.error) throw cartItemResult.error;
        if (savedItemResult.error) throw savedItemResult.error;
        if (!active) return;
        setCartItems((cartItemResult.data ?? []).map((item) => ({
          id: item.id, product_id: item.product_id ?? "", product_name: item.product_name,
          supplier_name: item.supplier_name, supplier_id: item.supplier_id ?? "",
          brand: item.brand, pack_size: item.pack_size, unit: item.unit, quantity: item.quantity,
          price: Number(item.price_snapshot), note: item.note, added_by: item.added_by === user.id ? "You" : "Team member",
          added_at: item.added_at,
        })));
        const groupedSavedItems = (savedItemResult.data ?? []).reduce<Record<string, CartItem[]>>((grouped, item) => {
          grouped[item.saved_list_id] ??= [];
          grouped[item.saved_list_id]!.push({
            id: item.id, product_id: item.product_id ?? "", product_name: item.product_name,
            supplier_name: item.supplier_name, supplier_id: item.supplier_id ?? "",
            brand: item.brand, pack_size: item.pack_size, unit: item.unit, quantity: item.quantity,
            price: Number(item.price_snapshot), note: item.note, added_by: "", added_at: "",
          });
          return grouped;
        }, {});
        setListItems(groupedSavedItems);
        setLists((listResult.data ?? []).map((list) => ({
          id: list.id, name: list.name, cadence: list.reminder_cadence,
          last_used: list.last_used_at ? `Used ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(list.last_used_at))}` : "Not used yet",
          item_count: Array.isArray(list.saved_list_items) ? Number(list.saved_list_items[0]?.count ?? 0) : 0,
        })));
        setNotifications((noticeResult.data ?? []).map((notice) => ({
          id: notice.id, product_id: notice.product_id ?? "", product_name: notice.product_name,
          supplier_name: notice.supplier_name, note: notice.note,
          substitute_product_id: notice.substitute_product_id, read: notice.is_read,
          created_at: notice.created_at,
        })));
        setOrderedCount(orderResult.data?.length ?? 0);
        setOrderHistory(orderResult.data ?? []);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load your workspace.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadWorkspace();
    return () => { active = false; };
  }, [demo, router, selectedWorkspaceId, supabase]);

  useEffect(() => {
    if (!demo || !demoLoaded) return;
    const value: PersistedDemo = { items: cartItems, lists, listItems, notifications, status: cartStatus, orderedCount, orderHistory, cancellationWindow };
    localStorage.setItem("greencart-demo-v1", JSON.stringify(value));
  }, [demo, demoLoaded, cartItems, lists, listItems, notifications, cartStatus, orderedCount, orderHistory, cancellationWindow]);

  function availabilityOf(product: CatalogProduct): Product["availability"] {
    return notifications.some((notice) => notice.product_id === product.id)
      ? "Unavailable"
      : product.availability;
  }

  async function prepareCartEdit() {
    if (cartStatus === "Draft") return true;
    if (cartStatus === "Marked as ordered") {
      setError("Start a fresh cart before changing an order that is already marked.");
      return false;
    }
    if (!canManage) return false;
    if (!demo) {
      const { error: statusError } = await supabase!.rpc("update_cart_state", {
        target_cart: cartId, requested_status: "Draft", planned_date: orderDate || null,
      });
      if (statusError) {
        setError(statusError.message);
        return false;
      }
    }
    setCartStatus("Draft");
    return true;
  }

  async function addProduct(product: CatalogProduct) {
    setError("");
    try {
      if (availabilityOf(product) === "Unavailable") {
        setError(`${product.name} is marked unavailable in this workspace. Review its availability note before adding it.`);
        return;
      }
      let targetCartId = cartId;
      if (cartStatus !== "Draft" && cartStatus !== "Marked as ordered") {
        if (!canManage) {
          setError("This cart is already in review. Start a new cart to add items.");
          return;
        }
        if (!demo) {
          const { error: statusError } = await supabase!.rpc("update_cart_state", {
            target_cart: cartId, requested_status: "Draft", planned_date: orderDate || null,
          });
          if (statusError) throw statusError;
        }
        setCartStatus("Draft");
      }
      if (cartStatus === "Marked as ordered") {
        if (!demo) {
          const { data: newCart, error: cartError } = await supabase!.from("carts")
            .insert({ workspace_id: workspace!.id, created_by: workspace!.userId })
            .select("id,status").single();
          if (cartError) throw cartError;
          targetCartId = newCart.id;
          setCartId(targetCartId);
        }
        setCartStatus("Draft");
      }
      const existing = cartStatus === "Marked as ordered" || !canManage
        ? undefined
        : cartItems.find((item) => item.product_id === product.id);
      if (existing) {
        if (existing.quantity >= 999) {
          setError("The maximum quantity for one item is 999.");
          return;
        }
        const quantity = existing.quantity + 1;
        if (!demo) {
          const { error: updateError } = await supabase!.from("cart_items").update({ quantity }).eq("id", existing.id).eq("workspace_id", workspace!.id);
          if (updateError) throw updateError;
        }
        setCartItems((items) => items.map((item) => item.id === existing.id ? { ...item, quantity } : item));
      } else {
        const item: CartItem = {
          id: demo ? localId() : "",
          product_id: product.id,
          product_name: product.name,
          supplier_name: product.supplier.name,
          supplier_id: product.supplier.id,
          brand: product.brand,
          pack_size: product.pack_size,
          unit: product.unit,
          quantity: 1,
          price: product.demo_price,
          note: "",
          added_by: demo ? "Maya Chen" : "You",
          added_at: new Date().toISOString(),
        };
        if (!demo) {
          const { data: inserted, error: insertError } = await supabase!.from("cart_items").insert({
            workspace_id: workspace!.id,
            cart_id: targetCartId,
            product_id: product.id,
            product_name: product.name,
            supplier_name: product.supplier.name,
            supplier_id: product.supplier.id,
            brand: product.brand,
            pack_size: product.pack_size,
            unit: product.unit,
            quantity: 1,
            price_snapshot: product.demo_price,
            added_by: workspace!.userId,
          }).select("id").single();
          if (insertError) throw insertError;
          item.id = inserted.id;
        }
        setCartItems((items) => cartStatus === "Marked as ordered" ? [item] : [...items, item]);
      }
      notify(`${product.name} added to your cart`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not add that item.");
    }
  }

  async function setQuantity(item: CartItem, quantity: number) {
    if (quantity < 1 || quantity > 999) return;
    try {
      if (!await prepareCartEdit()) return;
      if (!demo) {
        const { error: updateError } = await supabase!.from("cart_items").update({ quantity }).eq("id", item.id).eq("workspace_id", workspace!.id);
        if (updateError) throw updateError;
      }
      setCartItems((items) => items.map((row) => row.id === item.id ? { ...row, quantity } : row));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not change quantity.");
    }
  }

  async function removeItem(item: CartItem) {
    try {
      if (!await prepareCartEdit()) return;
      if (!demo) {
        const { error: deleteError } = await supabase!.from("cart_items").delete().eq("id", item.id).eq("workspace_id", workspace!.id);
        if (deleteError) throw deleteError;
      }
      setCartItems((items) => items.filter((row) => row.id !== item.id));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not remove that item.");
    }
  }

  async function saveList(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = saveListName.trim();
    if (!name) {
      setError("Enter a name for this saved list.");
      return;
    }
    if (name.length > 80) {
      setError("List names must be 80 characters or fewer.");
      return;
    }
    if (cartItems.length === 0) {
      setError("Add at least one product before saving a list.");
      return;
    }
    try {
      const newId = demo ? localId() : "";
      let savedId = newId;
      if (!demo) {
        const { data: saved, error: listError } = await supabase!.from("saved_lists")
          .insert({ workspace_id: workspace!.id, name, created_by: workspace!.userId })
          .select("id").single();
        if (listError) throw listError;
        savedId = saved.id;
        const { error: itemsError } = await supabase!.from("saved_list_items").insert(cartItems.map((item) => ({
          workspace_id: workspace!.id, saved_list_id: savedId, product_id: item.product_id || null,
          product_name: item.product_name, supplier_name: item.supplier_name, supplier_id: item.supplier_id || null,
          brand: item.brand, pack_size: item.pack_size, unit: item.unit, quantity: item.quantity, price_snapshot: item.price, note: item.note,
        })));
        if (itemsError) throw itemsError;
      }
      const newList: SavedList = { id: savedId, name, cadence: "None", last_used: "Not used yet", item_count: cartItems.length };
      setLists((items) => [newList, ...items]);
      setListItems((items) => ({ ...items, [savedId]: cartItems.map((item) => ({ ...item, id: localId() })) }));
      setSaveListOpen(false);
      setSaveListName("");
      notify("List saved for next time");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not save your list.");
    }
  }

  async function copyList(list: SavedList) {
    const contents = listItems[list.id] ?? [];
    if (!contents.length) {
      setError("This list has no saved items yet.");
      return;
    }
    const replaceCart = canManage || cartStatus !== "Draft";
    if (replaceCart && cartItems.length > 0 && cartStatus !== "Marked as ordered" &&
        !window.confirm("Replace your current planning cart with this list?")) return;
    try {
      let targetCartId = cartId;
      let copiedItems: CartItem[];
      if (!demo && cartStatus !== "Draft") {
        const { data: newCart, error: cartError } = await supabase!.from("carts")
          .insert({ workspace_id: workspace!.id, created_by: workspace!.userId })
          .select("id").single();
        if (cartError) throw cartError;
        targetCartId = newCart.id;
        setCartId(targetCartId);
      }
      if (!demo) {
        if (replaceCart && cartStatus === "Draft") {
          const { error: clearError } = await supabase!.from("cart_items").delete().eq("workspace_id", workspace!.id).eq("cart_id", targetCartId);
          if (clearError) throw clearError;
        }
        const { data: insertedItems, error: insertError } = await supabase!.from("cart_items").insert(contents.map((item) => ({
          workspace_id: workspace!.id, cart_id: targetCartId, product_id: item.product_id || null,
          product_name: item.product_name, supplier_name: item.supplier_name, supplier_id: item.supplier_id || null,
          brand: item.brand, pack_size: item.pack_size, unit: item.unit, quantity: item.quantity,
          price_snapshot: item.price, note: item.note, added_by: workspace!.userId,
        }))).select("id");
        if (insertError) throw insertError;
        copiedItems = contents.map((item, index) => ({
          ...item,
          id: insertedItems?.[index]?.id ?? localId(),
          added_by: "You",
          added_at: new Date().toISOString(),
        }));
        if (canManage) {
          const { error: useError } = await supabase!.from("saved_lists").update({ last_used_at: new Date().toISOString() }).eq("workspace_id", workspace!.id).eq("id", list.id);
          if (useError) throw useError;
        }
      } else {
        copiedItems = contents.map((item) => ({
          ...item,
          id: localId(),
          added_by: "Maya Chen",
          added_at: new Date().toISOString(),
        }));
      }
      setCartItems((items) => replaceCart ? copiedItems : [...items, ...copiedItems]);
      if (canManage || cartStatus === "Marked as ordered") setCartStatus("Draft");
      setLists((items) => items.map((entry) => entry.id === list.id ? { ...entry, last_used: "Used just now" } : entry));
      setTab("My cart");
      notify(`${list.name} copied to your cart`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not copy this list.");
    }
  }

  async function deleteList(list: SavedList) {
    if (!window.confirm(`Delete “${list.name}”? This cannot be undone.`)) return;
    try {
      if (!demo) {
        const { error: deleteError } = await supabase!.from("saved_lists").delete().eq("id", list.id).eq("workspace_id", workspace!.id);
        if (deleteError) throw deleteError;
      }
      setLists((items) => items.filter((entry) => entry.id !== list.id));
      setListItems((items) => { const next = { ...items }; delete next[list.id]; return next; });
      notify("List deleted");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not delete the list.");
    }
  }

  async function changeCadence(list: SavedList, cadence: SavedList["cadence"]) {
    try {
      if (!demo) {
        const { error: updateError } = await supabase!.from("saved_lists")
          .update({ reminder_cadence: cadence }).eq("id", list.id).eq("workspace_id", workspace!.id);
        if (updateError) throw updateError;
      }
      setLists((items) => items.map((entry) => entry.id === list.id ? { ...entry, cadence } : entry));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update reminder.");
    }
  }

  async function markUnavailable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!unavailableProduct) {
      setError("Choose a catalog item to mark unavailable.");
      return;
    }
    if (!substituteId && !unavailableNote.trim()) {
      setError("Choose a substitute or add a note for your team.");
      return;
    }
    const substitute = products.find((product) => product.id === substituteId);
    try {
      const notice: AppNotification = {
        id: demo ? localId() : "",
        product_id: unavailableProduct.id,
        product_name: unavailableProduct.name,
        supplier_name: unavailableProduct.supplier.name,
        note: substitute ? `Suggested substitute: ${substitute.name}` : unavailableNote.trim(),
        substitute_product_id: substitute?.id ?? null,
        read: false,
        created_at: new Date().toISOString(),
      };
      if (!demo) {
        const { data: inserted, error: insertError } = await supabase!.from("notifications").insert({
          workspace_id: workspace!.id, product_id: unavailableProduct.id, product_name: unavailableProduct.name,
          supplier_name: unavailableProduct.supplier.name, note: notice.note,
          substitute_product_id: substitute?.id ?? null, created_by: workspace!.userId,
        }).select("id").single();
        if (insertError) throw insertError;
        notice.id = inserted.id;
      }
      setNotifications((items) => [notice, ...items]);
      setUnavailableProduct(null);
      setSubstituteId("");
      setUnavailableNote("");
      notify("Unavailable item shared with your team");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not save this availability note.");
    }
  }

  async function markNotificationRead(notification: AppNotification) {
    try {
      if (!demo) {
        const { error: updateError } = await supabase!.from("notifications")
          .update({ is_read: true }).eq("id", notification.id).eq("workspace_id", workspace!.id);
        if (updateError) throw updateError;
      }
      setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update this notification.");
    }
  }

  async function setStatus(nextStatus: CartStatus) {
    try {
      if (!demo) {
        if (nextStatus === "Marked as ordered") {
          const { data: records, error: recordError } = await supabase!.rpc("mark_cart_ordered", {
            target_cart: cartId,
            planned_date: orderDate || null,
          });
          if (recordError) throw recordError;
          if (records?.[0]) setOrderHistory((entries) => [records[0], ...entries]);
        } else {
          const { error: updateError } = await supabase!.rpc("update_cart_state", {
            target_cart: cartId, requested_status: nextStatus, planned_date: orderDate || null,
          });
          if (updateError) throw updateError;
        }
      } else if (nextStatus === "Marked as ordered") {
        const markedAt = new Date();
        setOrderHistory((entries) => [{
          id: localId(), cart_id: cartId, marked_at: markedAt.toISOString(),
          cancellation_deadline: new Date(markedAt.getTime() + cancellationWindow * 60_000).toISOString(),
          canceled_at: null,
          note: "Marked as ordered in GreenCart; no order was sent.",
        }, ...entries]);
      }
      setCartStatus(nextStatus);
      if (nextStatus === "Marked as ordered") setOrderedCount((count) => count + 1);
      notify(nextStatus === "Marked as ordered" ? "Added to your in-app order history" : `Cart marked ${nextStatus.toLowerCase()}`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update the cart status.");
    }
  }

  async function cancelOrder(record: PersistedDemo["orderHistory"][number]) {
    if (!window.confirm("Cancel this in-app order record? GreenCart did not send an order to a supplier.")) return;
    try {
      if (!demo) {
        const { data: updatedRecords, error: cancelError } = await supabase!.rpc("cancel_order_record", {
          target_order: record.id,
        });
        if (cancelError) throw cancelError;
        const updatedRecord = updatedRecords?.[0];
        if (!updatedRecord) throw new Error("The in-app order record could not be cancelled.");
        setOrderHistory((records) => records.map((entry) => entry.id === record.id
          ? { ...entry, canceled_at: updatedRecord.canceled_at }
          : entry));
      } else {
        setOrderHistory((records) => records.map((entry) => entry.id === record.id
          ? { ...entry, canceled_at: new Date().toISOString() }
          : entry));
      }
      if (cartId === record.cart_id) setCartStatus("Draft");
      notify("In-app order record cancelled. No supplier was contacted.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not cancel this in-app order record.");
    }
  }

  async function changeCancellationWindow(minutes: 30 | 60) {
    try {
      if (!demo) {
        const { error: settingsError } = await supabase!.rpc("set_workspace_cancellation_window", {
          target_workspace: workspace!.id,
          requested_minutes: minutes,
        });
        if (settingsError) throw settingsError;
      }
      setCancellationWindow(minutes);
      notify(`In-app cancellation window set to ${minutes} minutes.`);
    } catch (settingsError) {
      setError(settingsError instanceof Error ? settingsError.message : "Could not update the cancellation window.");
    }
  }

  async function newCart() {
    try {
      if (cartItems.length && !window.confirm("Start a fresh cart? Your current list will stay in this workspace.")) return;
      if (!demo) {
        const { data: created, error: createError } = await supabase!.from("carts").insert({
          workspace_id: workspace!.id, created_by: workspace!.userId, planned_for: orderDate || null,
        }).select("id").single();
        if (createError) throw createError;
        setCartId(created.id);
      }
      setCartItems([]);
      setCartStatus("Draft");
      setTab("Catalog");
      notify("Fresh planning cart started");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not start a new cart.");
    }
  }

  async function saveNote(item: CartItem, note: string) {
    try {
      if (!demo) {
        const { error: updateError } = await supabase!.rpc("update_cart_item_note", {
          item_id: item.id,
          new_note: note,
        });
        if (updateError) throw updateError;
      }
      setCartItems((items) => items.map((entry) => entry.id === item.id ? { ...entry, note } : entry));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not save the note.");
    }
  }

  async function createInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      const email = inviteEmail.trim().toLowerCase();
      let token = "";
      if (!demo) {
        const { data: invitation, error: inviteError } = await supabase!.from("workspace_invites").insert({
          workspace_id: workspace!.id, invited_email: email,
          role: inviteRole, invited_by: workspace!.userId,
        }).select("token").single();
        if (inviteError) throw inviteError;
        token = invitation.token;
        const callback = new URL("/auth/callback", window.location.origin);
        callback.searchParams.set("invite", token);
        callback.searchParams.set("next", "/businesses");
        const { error: emailError } = await supabase!.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: callback.toString(),
            shouldCreateUser: true,
            data: { invite_token: token },
          },
        });
        if (emailError) {
          const { error: revokeError } = await supabase!.from("workspace_invites").delete().eq("token", token);
          if (revokeError) throw new Error(`${emailError.message} The pending invite could not be removed: ${revokeError.message}`);
          throw emailError;
        }
      }
      setInviteSent(true);
      notify(demo ? "Invites need Supabase email to be configured." : "Invitation email sent.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not create an invitation.");
    }
  }

  async function changeRole(userId: string, role: Role) {
    try {
      if (!demo) {
        const { error: roleError } = await supabase!.from("workspace_members")
          .update({ role }).eq("workspace_id", workspace!.id).eq("user_id", userId);
        if (roleError) throw roleError;
      }
      setMembers((rows) => rows.map((row) => row.user_id === userId ? { ...row, role } : row));
      notify("Workspace role updated");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update that role.");
    }
  }

  function exportCart() {
    if (!cartItems.length) return;
    const blob = new Blob([cartCsv(cartItems)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "greencart-planning-list.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function signOut() {
    if (demo) {
      router.push("/");
      return;
    }
    const { error: signOutError } = await supabase!.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    router.push("/");
    router.refresh();
  }

  const tabs: { name: Tab; icon: typeof ShoppingBasket }[] = [
    { name: "Overview", icon: Home },
    { name: "Catalog", icon: ShoppingBasket },
    { name: "My cart", icon: ShoppingCart },
    { name: "Saved lists", icon: ClipboardList },
    { name: "Notifications", icon: Bell },
    { name: "Team", icon: Users },
  ];

  if (loading) {
    return <main className="loading-screen"><LoaderCircle className="spin" size={26} /><span>Getting your kitchen ready…</span></main>;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand sidebar-brand" href="/"><span className="brand-icon brand-letter">g</span> GreenCart</a>
        <label className="workspace-switch"><span className="workspace-avatar">{workspace?.name.slice(0, 1) ?? "G"}</span><select aria-label="Switch business workspace" value={selectedWorkspaceId || workspace?.id || ""} onChange={(event) => setSelectedWorkspaceId(event.target.value)}>{workspaces.map((business) => <option value={business.id} key={business.id}>{business.name}</option>)}</select></label>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          {tabs.map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${tab === name ? "active" : ""}`} onClick={() => setTab(name)}>
              <Icon size={18} strokeWidth={1.8} /><span>{name}</span>
              {name === "My cart" && cartItems.length > 0 && <span className="nav-count">{cartItems.length}</span>}
              {name === "Notifications" && unreadCount > 0 && <span className="nav-count alert-count">{unreadCount}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-help"><span className="help-mark"><CircleHelp size={17} /></span><div><strong>Need a hand?</strong><small>Explore our quick guide</small></div><ArrowRight size={14} /></div>
          <div className="profile-row"><span className="profile-avatar">{userEmail.slice(0, 1).toUpperCase()}</span><div className="profile-copy"><strong>{demo ? "Maya Chen" : userEmail.split("@")[0]}</strong><small>{workspace?.role ?? "Staff"}</small></div><button className="icon-quiet" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={17} /></button></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><a href="/businesses" title="Choose another business">{workspace?.name ?? "Workspace"}</a><span>/</span><strong>{tab}</strong></div>
          <div className="topbar-right">
            {demo && <span className="demo-mode-chip"><span /> Sample data</span>}
            <button className="icon-button notification-button" aria-label={`${unreadCount} unread notifications`} onClick={() => setTab("Notifications")}><Bell size={18} />{unreadCount > 0 && <i />}</button>
            <button className="user-bubble" aria-label="Sign out" title="Sign out" onClick={signOut}>{userEmail.slice(0, 1).toUpperCase()}</button>
          </div>
        </header>

        {error && <div className="error-banner" role="alert"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button></div>}

        <div className="content-wrap">
          {tab === "Overview" && (
            <>
              <section className="welcome-row">
                <div><p className="eyebrow">{dateLabel.toUpperCase()}</p><h1>Today’s buying list</h1><p className="muted">Check the plan and add anything the kitchen needs.</p></div>
                <button className="button button-primary start-button" onClick={() => cartStatus === "Draft" ? setTab("Catalog") : void newCart()}><Plus size={17} /> Start a cart</button>
              </section>
              {demo && <div className="sample-banner"><span><strong>Local demo</strong> — supplier names, prices, and stock are fictional. Changes stay in this browser.</span></div>}
              <section className="overview-grid">
                <article className="next-order-card">
                  <div className="card-kicker"><span className="kicker-icon"><CalendarDays size={16} /></span><span>NEXT PLANNED ORDER</span><span className="soft-tag">Planning only</span></div>
                  <div className="order-date"><h2>{orderDisplayDate}</h2><p>{Object.keys(subtotals).length} suppliers · {cartItems.length} items on your list</p></div>
                  <div className="supplier-peeks">{suppliers.slice(0, 3).map((supplier) => <span key={supplier.id} className={`supplier-dot ${supplier.color}`} title={supplier.short_name}>{supplier.short_name.slice(0, 1)}</span>)}<span className="supplier-peek-label">{suppliers.slice(0, 2).map((supplier) => supplier.short_name).join(" · ")}</span></div>
                  <button className="text-arrow" onClick={() => setTab("My cart")}>Review your cart <ArrowRight size={15} /></button>
                </article>
                <article className="estimate-card">
                  <div className="card-kicker"><span className="kicker-icon light"><ShoppingBasket size={16} /></span><span>CART ESTIMATE</span></div>
                  <strong className="estimate-value">{price(cartValue)}</strong>
                  <p className="muted">Across {Object.keys(subtotals).length} demo suppliers</p>
                  <span className="estimate-foot">Planning estimate, not a live quote</span>
                </article>
              </section>
              <section className="home-lower-grid">
                <article className="panel recent-panel">
                  <div className="panel-heading"><div><p className="eyebrow">YOUR USUALS</p><h2>Recently used</h2></div><button className="text-button" onClick={() => setTab("Catalog")}>Browse catalog <ArrowRight size={14} /></button></div>
                  <div className="recent-list">{products.slice(0, 3).map((product, index) => <div className="recent-item" key={product.id}><span className={`food-thumb food-${index}`}>{productMark(product.name)}</span><div className="recent-copy"><strong>{product.name}</strong><small>{product.supplier.short_name} · {product.pack_size}</small></div><strong className="recent-price">{price(product.demo_price)}</strong><button className="add-small" aria-label={`Add ${product.name}`} onClick={() => void addProduct(product)}><Plus size={16} /></button></div>)}</div>
                </article>
                <article className="panel reminders-panel">
                  <div className="panel-heading"><div><p className="eyebrow">LIST REMINDERS</p><h2>Coming up</h2></div></div>
                  {lists.filter((list) => list.cadence !== "None").length ? lists.filter((list) => list.cadence !== "None").slice(0, 2).map((list) => <div className="reminder-row" key={list.id}><span className="reminder-icon"><CalendarDays size={17} /></span><div><strong>{list.name}</strong><small>{list.cadence} reminder · review before use</small></div><button className="icon-quiet" aria-label={`Copy ${list.name} to cart`} onClick={() => void copyList(list)}><ArrowRight size={16} /></button></div>) : <div className="empty-mini"><p>No saved-list reminders yet.</p><button className="text-button" onClick={() => setTab("Saved lists")}>Set a reminder</button></div>}
                </article>
              </section>
              <section className="panel low-stock-panel">
                <div className="panel-heading"><div><p className="eyebrow">KEEP AN EYE OUT</p><h2>Low-stock reminders <span className="low-dot" /></h2></div><button className="text-button" onClick={() => setTab("Catalog")}>View catalog <ArrowRight size={14} /></button></div>
                <div className="low-stock-items">{products.filter((product) => availabilityOf(product) === "Low stock").map((product) => <div className="low-stock-item" key={product.id}><span className="product-initials">{productMark(product.name)}</span><div><strong>{product.name}</strong><small>{product.supplier.short_name} · Demo availability</small></div><button className="button button-outline small" onClick={() => void addProduct(product)}>Add to cart <Plus size={14} /></button></div>)}</div>
              </section>
            </>
          )}

          {tab === "Catalog" && (
            <section className="page-section">
              <div className="page-heading"><div><p className="eyebrow">SAMPLE CATALOG</p><h1>Find your next staple</h1><p className="muted">Browse fictional products from demo suppliers. Prices and stock are illustrative only.</p></div><span className="catalog-count">{products.length} sample items</span></div>
              <div className="catalog-toolbar"><label className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search items, brands, pack sizes…" /></label><label className="select-wrap"><span className="sr-only">Filter by supplier</span><select value={supplierFilter} onChange={(event) => setSupplierFilter(event.target.value)}><option>All suppliers</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.short_name}</option>)}</select><ChevronDown size={14} /></label><label className="select-wrap"><span className="sr-only">Filter by category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option>All items</option>{Array.from(new Set(products.map((product) => product.category))).map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={14} /></label></div>
              <div className="catalog-grid">{filteredProducts.map((product) => { const availability = availabilityOf(product); return <article className="product-card" key={product.id}><div className={`product-illustration ${product.supplier.color}`}><span>{productMark(product.name)}</span><small>DEMO ITEM</small><button aria-label={`Mark ${product.name} unavailable`} title="Mark unavailable for your workspace" onClick={() => { setSubstituteId(""); setUnavailableNote(""); setUnavailableProduct(product); }}><Ellipsis size={18} /></button></div><div className="product-info"><div className="product-supplier">{product.supplier.short_name}<span>·</span> Demo supplier</div><h3>{product.name}</h3><p className="brand-label">{product.brand}</p><div className="pack-label"><span>PACK SIZE</span><strong>{product.pack_size}</strong></div><div className="product-bottom"><div><strong>{price(product.demo_price)}</strong><small>demo price / {product.unit}</small></div><button className="add-product-button" disabled={availability === "Unavailable"} onClick={() => void addProduct(product)} aria-label={`Add ${product.name} to cart`} title={availability === "Unavailable" ? "This item is marked unavailable in your workspace" : "Add to cart"}><Plus size={17} /></button></div><div className={`availability ${availability.toLowerCase().replace(" ", "-")}`}><span />{availability}<span className="availability-demo">· demo</span></div></div></article>; })}</div>
              {filteredProducts.length === 0 && <div className="empty-state"><h3>No matching items</h3><p>Try a different search or clear one of the filters.</p><button className="button button-outline" onClick={() => { setSearch(""); setSupplierFilter("All suppliers"); setCategoryFilter("All items"); }}>Clear filters</button></div>}
            </section>
          )}

          {tab === "My cart" && (
            <section className="page-section cart-page">
              <div className="page-heading"><div><p className="eyebrow">YOUR PLANNING CART</p><h1>One list, many suppliers</h1><p className="muted">Fine-tune quantities and notes before you review the estimate.</p></div><span className={`status-pill status-${cartStatus.toLowerCase().replaceAll(" ", "-")}`}><i />{cartStatus}</span></div>
              <div className="estimate-disclaimer"><CircleHelp size={16} /><span>This is a planning estimate using fictional demo prices — not a live quote or purchase.</span></div>
              <div className="cart-layout"><div className="cart-main">
                {cartItems.length === 0 ? <div className="empty-state cart-empty"><h3>No items on the list yet.</h3><p>Add products from the catalog to start planning across suppliers.</p><button className="button button-primary" onClick={() => setTab("Catalog")}><Plus size={16} /> Browse the catalog</button></div> : (
                  Object.entries(subtotals).map(([supplierName, subtotal]) => {
                    const group = cartItems.filter((item) => item.supplier_name === supplierName);
                    return (
                      <section className="supplier-cart-group" key={supplierName}>
                        <div className="supplier-group-heading">
                          <span className={`supplier-dot ${suppliers.find((supplier) => supplier.name === supplierName)?.color ?? "sage"}`}>{supplierName.charAt(0)}</span>
                          <div><strong>{supplierName}</strong><small>{group.length} {group.length === 1 ? "item" : "items"} · demo supplier</small></div>
                          <span className="group-subtotal">{price(subtotal)}</span>
                        </div>
                        {group.map((item) => {
                          const ordered = cartStatus === "Marked as ordered";
                          return (
                            <div className="cart-line" key={item.id}>
                              <span className="cart-food">{productMark(item.product_name)}</span>
                              <div className="cart-product-copy">
                                <strong>{item.product_name}</strong>
                                <small>{item.brand} · {item.pack_size}</small>
                                <div className="added-by">Added by {item.added_by} · {new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(item.added_at))}</div>
                                <input className="item-note" maxLength={500} placeholder="Add a note for your team…" defaultValue={item.note} aria-label={`Note for ${item.product_name}`} onBlur={(event) => { if (event.target.value !== item.note) void saveNote(item, event.target.value); }} />
                              </div>
                              <div className="quantity-stepper">
                                <button aria-label={`Decrease ${item.product_name} quantity`} disabled={item.quantity <= 1 || !canManage || ordered} onClick={() => void setQuantity(item, item.quantity - 1)}><Minus size={13} /></button>
                                <span>{item.quantity}</span>
                                <button aria-label={`Increase ${item.product_name} quantity`} disabled={item.quantity >= 999 || !canManage || ordered} onClick={() => void setQuantity(item, item.quantity + 1)}><Plus size={13} /></button>
                              </div>
                              <div className="line-price"><strong>{price(item.price * item.quantity)}</strong><small>{price(item.price)} / {item.unit}</small></div>
                              <button className="remove-line" aria-label={`Remove ${item.product_name}`} disabled={!canManage || ordered} onClick={() => void removeItem(item)}><Trash2 size={16} /></button>
                            </div>
                          );
                        })}
                      </section>
                    );
                  })
                )}
              </div><aside className="cart-summary"><div className="summary-title"><h2>Cart total</h2></div><p className="summary-note">Planned date and price estimate.</p><label className="date-label" htmlFor="planned-date">Planned order date</label><input id="planned-date" type="date" value={orderDate} disabled={!canManage || cartStatus === "Marked as ordered"} onChange={async (event) => { const nextDate = event.target.value; setOrderDate(nextDate); if (!demo && cartId) { const { error: dateError } = await supabase!.rpc("update_cart_state", { target_cart: cartId, requested_status: cartStatus, planned_date: nextDate || null }); if (dateError) setError(dateError.message); } }} /><div className="summary-lines">{Object.entries(subtotals).map(([supplierName, subtotal]) => <div key={supplierName}><span>{supplierName.replace(" · Demo", "")}</span><strong>{price(subtotal)}</strong></div>)}</div><div className="summary-total"><span>Estimated total</span><strong>{price(cartValue)}</strong></div><p className="summary-caveat">Demo prices only; excludes taxes, delivery, and supplier price changes.</p><button className="button button-outline full-width" disabled={!cartItems.length} onClick={exportCart}><Download size={16} /> Export order list</button><button className="button button-dark full-width mark-button" disabled={!cartItems.length || !canManage || cartStatus === "Marked as ordered"} onClick={() => void setStatus("Marked as ordered")}><Check size={16} /> Mark as ordered</button>{canManage && cartItems.length > 0 && <button className="button button-pale full-width" onClick={() => setSaveListOpen(true)}><ClipboardList size={16} /> Save as a list</button>}<p className="no-order-copy">No order is sent from GreenCart.</p></aside></div>
              {cartItems.length > 1 && <button className="clear-cart-button" onClick={async () => { if (!window.confirm("Remove every item from this cart?")) return; try { if (!await prepareCartEdit()) return; if (!demo) { const { error: deleteError } = await supabase!.from("cart_items").delete().eq("workspace_id", workspace!.id).eq("cart_id", cartId); if (deleteError) throw deleteError; } setCartItems([]); } catch (actionError) { setError(actionError instanceof Error ? actionError.message : "Could not clear the cart."); } }} disabled={!canManage || cartStatus === "Marked as ordered"}><Trash2 size={15} /> Clear all items</button>}
              {canManage && cartItems.length > 0 && <div className="approval-actions"><span>Need a second look?</span>{cartStatus === "Draft" && <button className="button button-outline small" onClick={() => void setStatus("Ready for review")}>Send for review</button>}{cartStatus === "Ready for review" && <button className="button button-primary small" onClick={() => void setStatus("Approved")}>Approve cart</button>}{cartStatus === "Approved" && <span className="approved-hint"><CheckCircle2 size={15} /> Approved and ready to export</span>}</div>}
              <section className="panel order-history-panel"><div className="panel-heading"><div><p className="eyebrow">A RECORD OF YOUR ACTIONS</p><h2>In-app order history</h2></div><span className="catalog-count">{orderedCount} {orderedCount === 1 ? "record" : "records"}</span></div>{orderHistory.length ? orderHistory.slice(0, 5).map((record) => { const canCancel = canManage && !record.canceled_at && Date.now() < new Date(record.cancellation_deadline).getTime(); return <div className="history-row" key={record.id}><span className="history-check">{record.canceled_at ? <X size={14} /> : <Check size={14} />}</span><div><strong>{record.canceled_at ? "Cancelled in GreenCart" : "Marked as ordered"}</strong><small>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(record.marked_at))}{canCancel && ` · Cancel available until ${new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(record.cancellation_deadline))}`}</small></div><span className="history-note">No supplier order was sent</span>{canCancel && <button className="text-button cancel-order-button" onClick={() => void cancelOrder(record)}>Cancel in GreenCart</button>}</div>; }) : <p className="history-empty">When your team marks a planning cart as ordered, that in-app action will appear here.</p>}</section>
            </section>
          )}

          {tab === "Saved lists" && (
            <section className="page-section"><div className="page-heading"><div><p className="eyebrow">YOUR KITCHEN ROUTINES</p><h1>Saved lists</h1><p className="muted">Keep your dependable orders close. Reminders create a nudge, never a purchase.</p></div><button className="button button-primary" onClick={() => setTab("My cart")}><Plus size={16} /> Build a list</button></div>
              <div className="list-cards">{lists.map((list, index) => <article className="saved-list-card" key={list.id}><div className={`list-card-art art-${index % 3}`}><span className="list-card-index">0{index + 1}</span><span className="list-card-caption">{list.item_count} items</span></div><div className="list-card-body"><div className="list-card-overline"><span>{list.cadence === "None" ? "SAVED LIST" : `${list.cadence.toUpperCase()} REMINDER`}</span><button className="icon-quiet" aria-label={`Delete ${list.name}`} onClick={() => void deleteList(list)} disabled={!canManage}><Trash2 size={15} /></button></div><h2>{list.name}</h2><p>{list.item_count} items <span>·</span> {list.last_used}</p><div className="cadence-control"><label htmlFor={`cadence-${list.id}`}>Reminder</label><select id={`cadence-${list.id}`} value={list.cadence} disabled={!canManage} onChange={(event) => void changeCadence(list, event.target.value as SavedList["cadence"])}><option>None</option><option>Weekly</option><option>Every 2 weeks</option></select><ChevronDown size={13} /></div><button className="button button-dark full-width" onClick={() => void copyList(list)}><ShoppingCart size={15} /> Copy to cart</button></div></article>)}</div>
              {lists.length === 0 && <div className="empty-state"><h3>No saved lists yet.</h3><p>Save a filled planning cart to use as a starting point next time.</p><button className="button button-primary" onClick={() => setTab("Catalog")}>Browse the catalog</button></div>}
              <div className="reminder-disclaimer"><span>Reminders tell you when to review a list. They never create or send orders.</span></div>
            </section>
          )}

          {tab === "Notifications" && (
            <section className="page-section"><div className="page-heading"><div><p className="eyebrow">A LITTLE HEADS-UP</p><h1>Availability notes</h1><p className="muted">Your team’s notes about items to double-check with demo suppliers.</p></div><span className="notification-total">{unreadCount} unread</span></div>
              <div className="notification-list">{notifications.map((notice) => <article className={`notification-card ${notice.read ? "is-read" : ""}`} key={notice.id}><span className="notice-icon">!</span><div className="notice-copy"><div className="notice-title"><strong>{notice.product_name}</strong><span>{notice.supplier_name}</span></div><p>{notice.note || "Marked unavailable. Find a substitute before exporting."}</p>{notice.substitute_product_id && <div className="substitution-chip"><CheckCircle2 size={13} /> Suggested substitute: {products.find((product) => product.id === notice.substitute_product_id)?.name ?? "Catalog item"} · confirm before adding</div>}<small>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(notice.created_at))}</small></div>{!notice.read && <button className="text-button" onClick={() => void markNotificationRead(notice)}>Mark read</button>}</article>)}</div>
              {notifications.length === 0 && <div className="empty-state"><h3>Nothing needs your attention</h3><p>When an item is marked unavailable, your team will see it here.</p><button className="button button-outline" onClick={() => setTab("Catalog")}>Browse demo items</button></div>}
            </section>
          )}

          {tab === "Team" && (
            <section className="page-section"><div className="page-heading"><div><p className="eyebrow">BETTER TOGETHER</p><h1>Your workspace team</h1><p className="muted">Roles keep the right tools in the right hands.</p></div>{workspace?.role === "Owner" && <button className="button button-primary" onClick={() => { setInviteOpen(true); setInviteSent(false); setInviteEmail(""); }}><Plus size={16} /> Invite a teammate</button>}</div>
              <div className="role-guide"><div><span className="role-mark owner">O</span><div><strong>Owner</strong><small>Workspace, roles, and business settings</small></div></div><div><span className="role-mark manager">M</span><div><strong>Manager</strong><small>Edit lists, carts, and order history</small></div></div><div><span className="role-mark staff">S</span><div><strong>Staff</strong><small>Add items and view shared lists</small></div></div></div>
              <div className="panel member-panel"><div className="panel-heading"><div><p className="eyebrow">PEOPLE IN YOUR KITCHEN</p><h2>{members.length || 2} teammates</h2></div><span className="team-workspace">{workspace?.name}</span></div>{(members.length ? members : [{ user_id: "demo-user", role: "Owner" as Role }, { user_id: "jordan-demo", role: "Manager" as Role }]).map((member, index) => { const currentMember = member.user_id === workspace?.userId || member.user_id === "demo-user"; return <div className="member-row" key={member.user_id}><span className={`member-avatar avatar-${index % 4}`}>{demo ? (index === 0 ? "M" : "J") : member.user_id.slice(0, 1).toUpperCase()}</span><div className="member-name"><strong>{currentMember ? (demo ? "Maya Chen · You" : "You") : demo ? "Jordan Lee" : `Team member ${member.user_id.slice(0, 6)}`}</strong><small>{currentMember ? userEmail : demo ? "jordan@juniperkitchen.example" : `Member ID · ${member.user_id.slice(0, 8)}`}</small></div>{workspace?.role === "Owner" && member.user_id !== workspace.userId && member.user_id !== "demo-user" ? <select aria-label="Change team member role" value={member.role} onChange={(event) => void changeRole(member.user_id, event.target.value as Role)}><option>Staff</option><option>Manager</option></select> : <span className={`role-badge ${member.role.toLowerCase()}`}>{member.role}</span>}</div>; })}</div>
              <section className="panel cancellation-settings"><div><p className="eyebrow">IN-APP CANCELLATION WINDOW</p><h2>Give the team time to catch a mistake.</h2><p>Owners choose how long a “Marked as ordered” record can be cancelled in GreenCart. This does not cancel an order with a supplier.</p></div>{workspace?.role === "Owner" ? <label htmlFor="cancellation-window">Cancellation time<select id="cancellation-window" value={cancellationWindow} onChange={(event) => void changeCancellationWindow(Number(event.target.value) as 30 | 60)}><option value={30}>30 minutes</option><option value={60}>1 hour</option></select></label> : <span className="cancellation-window-readonly">{cancellationWindow} minutes · set by Owner</span>}</section>
              <div className="permission-note"><LockKeyholeSmall /> Staff can add products and read shared lists, but only Owners and Managers can change quantities, save or delete lists, approve carts, mark orders, or cancel them during the allowed window.</div>
            </section>
          )}
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">{tabs.map(({ name, icon: Icon }) => <button key={name} onClick={() => setTab(name)} className={tab === name ? "active" : ""}><Icon size={18} />{name === "Overview" ? "Home" : name === "My cart" ? "Cart" : name === "Notifications" ? "Alerts" : name === "Saved lists" ? "Lists" : name}</button>)}</nav>
      {toast && <div className="toast-message" role="status"><CheckCircle2 size={17} />{toast}</div>}

      {saveListOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSaveListOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="save-list-heading"><button className="modal-close" aria-label="Close dialog" onClick={() => setSaveListOpen(false)}><X size={18} /></button><p className="eyebrow">SAVE FOR NEXT TIME</p><h2 id="save-list-heading">Name this list</h2><p className="muted">Your quantities and notes will be saved as a starting point.</p><form className="auth-form" onSubmit={(event) => void saveList(event)}><label htmlFor="list-name">List name</label><input id="list-name" value={saveListName} maxLength={80} onChange={(event) => setSaveListName(event.target.value)} placeholder="e.g. Weekly produce" required autoFocus /><button className="button button-primary full-width" type="submit">Save this list <ArrowRight size={16} /></button></form></section></div>}

      {unavailableProduct && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setUnavailableProduct(null); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="unavailable-heading"><button className="modal-close" aria-label="Close dialog" onClick={() => setUnavailableProduct(null)}><X size={18} /></button><p className="eyebrow">AVAILABILITY NOTE</p><h2 id="unavailable-heading">Can’t get {unavailableProduct.name}?</h2><p className="muted">Flag it for your team. Nothing will be substituted automatically.</p><form className="auth-form" onSubmit={(event) => void markUnavailable(event)}><label htmlFor="substitute">Choose a substitute <span className="label-optional">(optional)</span></label><select id="substitute" value={substituteId} onChange={(event) => setSubstituteId(event.target.value)}><option value="">I’ll find one later</option>{products.filter((product) => product.id !== unavailableProduct.id && product.category === unavailableProduct.category).map((product) => <option key={product.id} value={product.id}>{product.name} · {product.pack_size}</option>)}</select>{!substituteId && <><label htmlFor="unavailable-note">Note for your team</label><textarea id="unavailable-note" value={unavailableNote} onChange={(event) => setUnavailableNote(event.target.value)} placeholder="For example: ask about another size." rows={3} required /></>}<button className="button button-primary full-width" type="submit">Save note <ArrowRight size={16} /></button></form></section></div>}

      {inviteOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInviteOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="invite-heading"><button className="modal-close" aria-label="Close dialog" onClick={() => setInviteOpen(false)}><X size={18} /></button><p className="eyebrow">TEAM ACCESS</p><h2 id="invite-heading">Invite a teammate</h2><p className="muted">We’ll email a sign-in link to this address. It expires after 7 days and only works for the invited email.</p>{demo ? <div className="invite-demo-note"><LockKeyholeSmall /> Email invitations need Supabase Auth and email delivery to be configured.</div> : inviteSent ? <div className="invite-success"><CheckCircle2 size={18} /><p>Invitation email sent to <strong>{inviteEmail || "the invited address"}</strong>. They can sign in or create an account from that email.</p></div> : <form className="auth-form" onSubmit={(event) => void createInvite(event)}><label htmlFor="invite-email">Teammate email</label><input id="invite-email" type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="teammate@yourbusiness.com" required /><label htmlFor="invite-role">Workspace role</label><select id="invite-role" value={inviteRole} onChange={(event) => setInviteRole(event.target.value as "Manager" | "Staff")}><option>Staff</option><option>Manager</option></select><button className="button button-primary full-width" type="submit">Send invitation <ArrowRight size={16} /></button></form>}{(!demo && inviteSent) && <button className="button button-dark full-width" onClick={() => setInviteOpen(false)}>Done</button>}</section></div>}
    </div>
  );
}
