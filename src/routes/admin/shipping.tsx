import { createFileRoute } from "@tanstack/react-router";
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
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/admin/shipping")({
  head: () => ({
    meta: [
      { title: "Shipping — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ShippingPage,
});

function ShippingPage() {
  const zones = useAdminList<Row[]>("shipping-zones", "/admin/shipping/zones");
  const slots = useAdminList<Row[]>("shipping-slots", "/checkout/slots");
  const wraps = useAdminList<Row[]>("shipping-wraps", "/checkout/wraps");
  const invalidate = useInvalidateAdmin();
  return (
    <div className="space-y-6">
      <Panel title="Delivery zones">
        <Table
          headers={["Name", "Prefixes", "Fee", "Free above", "Days", ""]}
          rows={(zones.data ?? []).map((zone) => [
            str(zone.name),
            Array.isArray(zone.pincodePrefixes) ? zone.pincodePrefixes.join(", ") : "—",
            formatINR(num(zone.deliveryFee)),
            zone.freeAbove ? formatINR(num(zone.freeAbove)) : "—",
            `${num(zone.estimatedDaysMin)}–${num(zone.estimatedDaysMax)}`,
            <Button
              key={zone.id as string}
              size="sm"
              variant="outline"
              onClick={() => {
                void apiClient
                  .delete(`/admin/shipping/zones/${encodeURIComponent(str(zone.id))}`)
                  .then(() => {
                    invalidate();
                    toast.success("Zone deleted");
                  });
              }}
            >
              Delete
            </Button>,
          ])}
        />
        <div className="mt-5 border-t border-border pt-5">
          <JsonForm
            submitLabel="Add zone"
            fields={[
              { name: "name", label: "Name", required: true },
              {
                name: "pincodePrefixes",
                label: "Pincode prefixes (comma separated)",
                required: true,
              },
              { name: "deliveryFee", label: "Delivery fee", type: "number", required: true },
              { name: "freeAbove", label: "Free above", type: "number" },
            ]}
            onSubmit={async (values) => {
              await apiClient.post("/admin/shipping/zones", {
                name: values.name,
                pincodePrefixes: values.pincodePrefixes
                  .split(",")
                  .map((p) => p.trim())
                  .filter(Boolean),
                deliveryFee: Number(values.deliveryFee),
                ...(values.freeAbove ? { freeAbove: Number(values.freeAbove) } : {}),
              });
              invalidate();
            }}
          />
        </div>
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Delivery slots">
          <Table
            headers={["Code", "Label", "Window", "Fee"]}
            rows={(slots.data ?? []).map((slot) => [
              str(slot.code),
              str(slot.label),
              str(slot.windowText),
              formatINR(num(slot.fee)),
            ])}
          />
          <div className="mt-5 border-t border-border pt-5">
            <JsonForm
              submitLabel="Add slot"
              fields={[
                { name: "code", label: "Code", required: true },
                { name: "label", label: "Label", required: true },
                { name: "windowText", label: "Window (e.g. 9 AM – 12 PM)", required: true },
                { name: "fee", label: "Fee", type: "number" },
              ]}
              onSubmit={async (values) => {
                await apiClient.post("/admin/shipping/slots", {
                  code: values.code,
                  label: values.label,
                  windowText: values.windowText,
                  fee: Number(values.fee || 0),
                });
                invalidate();
              }}
            />
          </div>
        </Panel>
        <Panel title="Gift wraps">
          <Table
            headers={["Code", "Name", "Price"]}
            rows={(wraps.data ?? []).map((wrap) => [
              str(wrap.code),
              str(wrap.name),
              formatINR(num(wrap.price)),
            ])}
          />
          <div className="mt-5 border-t border-border pt-5">
            <JsonForm
              submitLabel="Add wrap"
              fields={[
                { name: "code", label: "Code", required: true },
                { name: "name", label: "Name", required: true },
                { name: "description", label: "Description" },
                { name: "price", label: "Price", type: "number", required: true },
              ]}
              onSubmit={async (values) => {
                await apiClient.post("/admin/shipping/wraps", {
                  code: values.code,
                  name: values.name,
                  description: values.description,
                  price: Number(values.price),
                });
                invalidate();
              }}
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}
