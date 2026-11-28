import { createFileRoute, Link } from "@tanstack/react-router";

import { Panel, Row, Stat, Table, num, str, useAdminList } from "@/lib/admin-ui";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { data, isLoading } = useAdminList<Row>("/admin/dashboard", "/admin/dashboard");
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!data) return null;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Paid revenue" value={formatINR(num(data.revenue))} />
        <Stat label="Paid orders" value={num(data.totalOrders)} />
        <Stat label="Awaiting payment" value={num(data.pendingOrders)} />
        <Stat label="Customers" value={num(data.totalCustomers)} />
      </div>
      <Panel title="Recent orders">
        <Table
          headers={["Order", "Customer", "Total", "Status", "Placed"]}
          rows={(Array.isArray(data.recentOrders) ? data.recentOrders : []).map((order: Row) => [
            <Link
              key="link"
              to="/admin/order/$id"
              params={{ id: str(order.orderNumber) }}
              className="text-primary hover:underline"
            >
              {str(order.orderNumber)}
            </Link>,
            str(order.guestEmail),
            formatINR(num(order.total)),
            str(order.status),
            str(order.createdAt).slice(0, 10),
          ])}
        />
      </Panel>
      <Panel title="Low stock">
        <Table
          headers={["Product", "SKU", "Quantity"]}
          rows={(Array.isArray(data.lowStock) ? data.lowStock : []).map((item: Row) => [
            str(item.name),
            str(item.sku),
            num(item.quantity),
          ])}
        />
      </Panel>
    </div>
  );
}
