import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Row, Table, num, str, useAdminPagedList, useInvalidateAdmin } from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";

export const Route = createFileRoute("/admin/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  const { data, isLoading } = useAdminPagedList<Row>("inventory", "/admin/inventory?limit=50");
  const invalidate = useInvalidateAdmin();
  const adjust = useMutation({
    mutationFn: ({ id, delta, reason }: { id: string; delta: number; reason: string }) =>
      apiClient.post(`/admin/inventory/${encodeURIComponent(id)}/adjust`, { delta, reason }),
    onSuccess: invalidate,
  });
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
      <h2 className="mb-4 font-display text-xl text-plum">Stock levels</h2>
      <Table
        headers={["Product", "SKU", "Quantity", "Adjust"]}
        rows={(data?.items ?? []).map((item) => [
          str(item.product?.name ?? item.name),
          str(item.product?.sku ?? item.sku),
          num(item.quantity),
          <form
            key={item.id as string}
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              void adjust
                .mutateAsync({
                  id: str(item.id),
                  delta: Number(data.get("delta")) || 0,
                  reason: String(data.get("reason") || "Manual adjustment"),
                })
                .then(() => toast.success("Stock adjusted"))
                .catch((error: unknown) =>
                  toast.error(error instanceof Error ? error.message : "Adjustment failed"),
                );
            }}
          >
            <input
              name="delta"
              type="number"
              required
              placeholder="± qty"
              className="h-9 w-20 rounded-xl border border-input bg-background px-2 text-xs"
            />
            <input
              name="reason"
              placeholder="Reason"
              className="h-9 w-28 rounded-xl border border-input bg-background px-2 text-xs"
            />
            <Button size="sm" variant="outline" type="submit">
              Apply
            </Button>
          </form>,
        ])}
      />
    </div>
  );
}
