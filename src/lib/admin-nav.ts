import {
  Boxes,
  ClipboardList,
  Gift,
  LayoutDashboard,
  Package,
  Percent,
  Settings2,
  Star,
  Truck,
  Users,
} from "lucide-react";

/**
 * Single source of truth for the admin console navigation and page titles.
 * Every entry is a real TanStack route — there is no local section state.
 */
export const ADMIN_SECTIONS = [
  { id: "dashboard", label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { id: "catalogue", label: "Catalogue", to: "/admin/catalogue", icon: Package },
  { id: "orders", label: "Orders", to: "/admin/order", icon: ClipboardList },
  { id: "inventory", label: "Inventory", to: "/admin/inventory", icon: Boxes },
  { id: "coupons", label: "Coupons", to: "/admin/coupons", icon: Percent },
  { id: "shipping", label: "Shipping", to: "/admin/shipping", icon: Truck },
  { id: "reviews", label: "Reviews", to: "/admin/reviews", icon: Star },
  { id: "banners", label: "Banners", to: "/admin/banners", icon: Gift },
  { id: "settings", label: "Settings", to: "/admin/settings", icon: Settings2 },
  { id: "users", label: "Users", to: "/admin/users", icon: Users },
] as const;

export type AdminSectionPath = (typeof ADMIN_SECTIONS)[number]["to"];
