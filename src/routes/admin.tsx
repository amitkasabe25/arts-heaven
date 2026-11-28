import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ADMIN_SECTIONS, type AdminSectionPath } from "@/lib/admin-nav";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin — Artsheaven" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminLayout,
});

const STAFF_ROLES = new Set(["SUPER_ADMIN", "STORE_MANAGER", "ORDER_MANAGER", "INVENTORY_MANAGER"]);

/**
 * Shared admin shell. Every /admin/* page renders through this layout; only the
 * <Outlet /> content changes with the URL. Staff access is checked once here so
 * all nested admin routes are protected by the same rule.
 */
function AdminLayout() {
  const { isAuthenticated, user, login, logout } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const isStaff = !!user?.roles?.some((role) => STAFF_ROLES.has(role));

  if (!isAuthenticated || !isStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dream px-4">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-soft">
          <h1 className="font-display text-3xl text-plum">Staff sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This area is restricted to Artsheaven staff accounts.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setBusy(true);
              void login(email, password, true)
                .then(() => toast.success("Signed in"))
                .catch((error: unknown) =>
                  toast.error(error instanceof Error ? error.message : "Sign in failed"),
                )
                .finally(() => setBusy(false));
            }}
          >
            <label className="block text-sm font-medium">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-background px-4 outline-none focus:border-primary"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-2xl border border-input bg-background px-4 outline-none focus:border-primary"
              />
            </label>
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <Link to="/" className="mt-5 block text-center text-sm text-primary hover:underline">
            Back to the store
          </Link>
        </div>
      </div>
    );
  }

  const isOrderDetail = pathname.startsWith("/admin/order/");
  const activeSection = ADMIN_SECTIONS.find(
    (section) => pathname === section.to || (section.to === "/admin/order" && isOrderDetail),
  );
  const activePath: AdminSectionPath = activeSection?.to ?? "/admin/dashboard";

  return (
    <div className="min-h-screen bg-dream">
      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6 lg:px-8">
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-6 rounded-3xl border border-border bg-card p-4">
            <Link to="/" className="block px-3 font-display text-xl italic text-plum">
              Arts<span className="text-primary">heaven</span>
            </Link>
            <p className="mb-5 px-3 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground">
              Admin console
            </p>
            <nav className="space-y-1">
              {ADMIN_SECTIONS.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  activeProps={{ className: "bg-secondary font-medium text-primary" }}
                  inactiveProps={{ className: "hover:bg-secondary/60" }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition"
                >
                  <Icon className="size-4" /> {label}
                </Link>
              ))}
            </nav>
            <Button
              variant="ghost"
              className="mt-5 w-full justify-start"
              onClick={() => void logout()}
            >
              <LogOut className="size-4" /> Sign out
            </Button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl text-plum">
                {isOrderDetail
                  ? "Order detail"
                  : (activeSection?.label ?? (pathname === "/admin" ? "Dashboard" : "Not found"))}
              </h1>
              <p className="text-sm text-muted-foreground">Signed in as {user?.email ?? "staff"}</p>
            </div>
            <select
              value={activePath}
              onChange={(event) => {
                void navigate({ to: event.target.value as AdminSectionPath });
              }}
              className="h-10 rounded-2xl border border-input bg-card px-3 text-sm lg:hidden"
              aria-label="Admin section"
            >
              {ADMIN_SECTIONS.map((section) => (
                <option key={section.to} value={section.to}>
                  {section.label}
                </option>
              ))}
            </select>
          </div>

          {/* The active child route decides what renders here. */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
