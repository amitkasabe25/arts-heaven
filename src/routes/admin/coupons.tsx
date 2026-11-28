import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  FormValues,
  JsonForm,
  Panel,
  Row,
  Table,
  num,
  str,
  useAdminList,
  useInvalidateAdmin,
} from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";

export const Route = createFileRoute("/admin/coupons")({
  head: () => ({
    meta: [
      { title: "Coupons — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CouponsPage,
});

function CouponsPage() {
  const { data, isLoading } = useAdminList<Row[]>("coupons", "/coupons?limit=50");
  const invalidate = useInvalidateAdmin();
  const create = useMutation({
    mutationFn: (values: FormValues) =>
      apiClient.post("/coupons", {
        code: values.code.toUpperCase(),
        type: values.type,
        value: Number(values.value),
        ...(values.minSubtotal ? { minSubtotal: Number(values.minSubtotal) } : {}),
        ...(values.usageLimit ? { usageLimit: Number(values.usageLimit) } : {}),
      }),
    onSuccess: invalidate,
  });
  const toggle = useMutation({
    mutationFn: (id: string) => apiClient.patch(`/coupons/${encodeURIComponent(id)}`, {}),
    onSuccess: invalidate,
  });
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="space-y-6">
      <Panel title="Create coupon">
        <JsonForm
          submitLabel="Create coupon"
          fields={[
            { name: "code", label: "Code", required: true, placeholder: "e.g. SPRING10" },
            { name: "type", label: "Type (PERCENT/FIXED)", required: true, placeholder: "PERCENT" },
            { name: "value", label: "Value", type: "number", required: true },
            { name: "minSubtotal", label: "Minimum subtotal", type: "number" },
            { name: "usageLimit", label: "Usage limit", type: "number" },
          ]}
          onSubmit={async (values) => {
            await create.mutateAsync(values);
          }}
        />
      </Panel>
      <Panel title="Coupons">
        <Table
          headers={["Code", "Type", "Value", "Used", "Active", ""]}
          rows={(data ?? []).map((coupon) => [
            str(coupon.code),
            str(coupon.type),
            num(coupon.value),
            num(coupon.usedCount),
            coupon.isActive ? "Yes" : "No",
            <Button
              key={coupon.id as string}
              size="sm"
              variant="outline"
              onClick={() =>
                void toggle.mutateAsync(str(coupon.id)).then(() => toast.success("Coupon updated"))
              }
            >
              {coupon.isActive ? "Disable" : "Enable"}
            </Button>,
          ])}
        />
      </Panel>
    </div>
  );
}
