import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { Row, Table, num, str, useAdminPagedList, useInvalidateAdmin } from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/admin/order/")({
  head: () => ({
    meta: [
      { title: "Orders — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OrderManagementPage,
});

/** Order management: the list of orders, with links to each staff-only detail page. */
function OrderManagementPage() {
  const { data, isLoading } = useAdminPagedList<Row>("orders", "/admin/orders?limit=50");
  const invalidate = useInvalidateAdmin();
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.patch(`/admin/orders/${encodeURIComponent(id)}/status`, { status }),
    onSuccess: invalidate,
  });
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {data?.meta?.total ?? 0} orders · select an order to see full details
        </p>
      </div>
      <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
        <h2 className="mb-4 font-display text-xl text-plum">All orders</h2>
        <Table
          headers={["Order", "Customer", "Total", "Payment", "Status", "Update"]}
          rows={(data?.items ?? []).map((order) => [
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
            str(order.paymentProvider),
            str(order.status),
            <select
              key={`status-${order.id as string}`}
              defaultValue={str(order.status)}
              onChange={(event) => {
                void updateStatus
                  .mutateAsync({ id: str(order.id), status: event.target.value })
                  .then(() => toast.success("Status updated"))
                  .catch((error: unknown) =>
                    toast.error(error instanceof Error ? error.message : "Update failed"),
                  );
              }}
              className="h-9 rounded-xl border border-input bg-background px-2 text-xs"
            >
              {[
                "PENDING",
                "PAYMENT_PENDING",
                "CONFIRMED",
                "PROCESSING",
                "READY_TO_SHIP",
                "SHIPPED",
                "OUT_FOR_DELIVERY",
                "DELIVERED",
                "CANCELLED",
              ].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>,
          ])}
        />
      </div>
    </div>
  );
}
