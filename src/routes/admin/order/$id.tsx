import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import { broadcastDataInvalidation } from "@/lib/query-invalidation";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/admin/order/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Order ${params.id} — Artsheaven admin` },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminOrderPage,
});

interface AdminOrderItem {
  id: string;
  productId?: string | null;
  variantId?: string | null;
  nameSnapshot: string;
  skuSnapshot?: string | null;
  imageSnapshot?: string | null;
  variantSnapshot?: unknown;
  customizations?: unknown;
  uploadedAssetIds?: string[];
  unitPrice: string | number;
  quantity: number;
  lineTotal: string | number;
}

interface AdminPayment {
  id: string;
  provider: string;
  status: string;
  amount: string | number;
  currency?: string;
  providerOrderId?: string | null;
  providerPaymentId?: string | null;
  method?: string | null;
  attempts?: number;
  failureReason?: string | null;
  metadata?: unknown;
  createdAt: string;
  updatedAt: string;
}

interface AdminRefund {
  id: string;
  paymentId: string;
  amount: string | number;
  reason?: string | null;
  status: string;
  providerRefundId?: string | null;
  createdAt: string;
}

interface AdminStatusChange {
  id: string;
  fromStatus?: string | null;
  toStatus: string;
  note?: string | null;
  changedByUserId?: string | null;
  createdAt: string;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  userId?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
  customerSnapshot: Record<string, unknown>;
  addressSnapshot: Record<string, unknown>;
  deliveryDate?: string | null;
  deliverySlotId?: string | null;
  giftWrapId?: string | null;
  cardMessage?: string | null;
  adminNotes?: string | null;
  subtotal: string | number;
  discount: string | number;
  deliveryFee: string | number;
  giftWrapFee: string | number;
  slotFee: string | number;
  tax: string | number;
  total: string | number;
  currency?: string;
  idempotencyKey?: string | null;
  guestToken?: string | null;
  paymentProvider: string;
  cancelledAt?: string | null;
  deliveredAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items: AdminOrderItem[];
  payments: AdminPayment[];
  refunds: AdminRefund[];
  statusHistory: AdminStatusChange[];
}

const ADMIN_STATUSES = [
  "PENDING",
  "PAYMENT_PENDING",
  "CONFIRMED",
  "PROCESSING",
  "CUSTOMIZATION_REQUIRED",
  "READY_TO_SHIP",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

const text = (value: unknown, fallback = "—") =>
  typeof value === "string" && value ? value : value == null ? fallback : String(value);
const read = (source: Record<string, unknown> | null | undefined, key: string) =>
  text(source?.[key]);
const money = (value: unknown) => formatINR(Number(value) || 0);
const timestamp = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};
const json = (value: unknown) => {
  if (value == null) return "—";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

function AdminOrderPage() {
  const { id } = Route.useParams();
  const { wraps, slots } = useStore();
  const client = useQueryClient();
  const [statusNote, setStatusNote] = useState("");

  const orderQuery = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: () => apiClient.get<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}`),
    retry: false,
  });

  const invalidate = () => {
    void client.invalidateQueries();
    broadcastDataInvalidation();
  };

  const updateStatus = useMutation({
    mutationFn: (status: string) =>
      apiClient.patch(`/admin/orders/${encodeURIComponent(id)}/status`, {
        status,
        ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
      }),
    onSuccess: () => {
      toast.success("Order status updated");
      setStatusNote("");
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Could not update status"),
  });

  const saveNotes = useMutation({
    mutationFn: (note: string) =>
      apiClient.patch(`/admin/orders/${encodeURIComponent(id)}/notes`, { note }),
    onSuccess: () => {
      toast.success("Internal notes saved");
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Could not save notes"),
  });

  if (orderQuery.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (orderQuery.isError || !orderQuery.data) {
    return (
      <div className="rounded-3xl border border-border bg-card p-6">
        <p className="text-sm text-destructive">
          {orderQuery.error instanceof Error ? orderQuery.error.message : "Order not found"}
        </p>
        <Link to="/admin" className="mt-3 inline-block text-sm text-primary hover:underline">
          Back to admin
        </Link>
      </div>
    );
  }

  const order = orderQuery.data;
  const slot = slots.find((item) => item.serverId === order.deliverySlotId);
  const wrap = wraps.find((item) => item.serverId === order.giftWrapId);
  const customer = order.customerSnapshot;
  const address = order.addressSnapshot;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Order detail</p>
          <h2 className="mt-1 font-display text-2xl text-plum">{order.orderNumber}</h2>
          <p className="text-xs text-muted-foreground">
            Placed {timestamp(order.createdAt)} · Internal ID {order.id}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin"
            className="rounded-xl border border-input px-3 py-2 text-xs font-medium hover:bg-secondary"
          >
            Back to admin
          </Link>
          <span className="rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-primary">
            {text(order.status)}
          </span>
        </div>
      </div>

      <DetailCard title="Order actions">
        <div className="grid gap-4 md:grid-cols-2">
          <form
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const status = String(data.get("status") ?? "");
              if (status) void updateStatus.mutateAsync(status);
            }}
            className="space-y-3 rounded-2xl border border-border p-4"
          >
            <p className="text-sm font-medium">Update status</p>
            <select
              name="status"
              key={`${order.id}-${order.status}`}
              defaultValue={order.status}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              {ADMIN_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <input
              name="note"
              value={statusNote}
              onChange={(event) => setStatusNote(event.target.value)}
              placeholder="Reason (optional)"
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            />
            <Button size="sm" type="submit" disabled={updateStatus.isPending}>
              {updateStatus.isPending ? "Updating…" : "Update status"}
            </Button>
          </form>

          <form
            key={`${order.id}-${order.updatedAt}`}
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              void saveNotes.mutateAsync(String(data.get("note") ?? ""));
            }}
            className="space-y-3 rounded-2xl border border-border p-4"
          >
            <p className="text-sm font-medium">Internal notes</p>
            <textarea
              name="note"
              defaultValue={order.adminNotes ?? ""}
              rows={4}
              placeholder="Only staff can see these notes"
              className="w-full rounded-xl border border-input bg-background p-3 text-sm"
            />
            <Button size="sm" type="submit" disabled={saveNotes.isPending}>
              {saveNotes.isPending ? "Saving…" : "Save notes"}
            </Button>
          </form>
        </div>
      </DetailCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <DetailCard title="Customer & contact">
          <Field label="Name" value={read(customer, "name")} />
          <Field label="Email" value={read(customer, "email")} />
          <Field label="Phone" value={read(customer, "phone")} />
          <Field label="Order email" value={text(order.guestEmail)} />
          <Field label="Order phone" value={text(order.guestPhone)} />
          <Field label="Account ID" value={text(order.userId)} />
        </DetailCard>

        <DetailCard title="Delivery">
          <Field label="Recipient" value={read(address, "name")} />
          <Field label="Recipient phone" value={read(address, "phone")} />
          <Field label="Address" value={read(address, "addressLine")} />
          <Field
            label="City / pincode"
            value={`${read(address, "city")} ${read(address, "pincode")}`.trim()}
          />
          <Field label="State" value={read(address, "state")} />
          <Field
            label="Delivery date"
            value={order.deliveryDate ? formatDate(order.deliveryDate) : "—"}
          />
          <Field
            label="Slot"
            value={
              slot ? `${slot.label} · ${slot.window}` : text(order.deliverySlotId, "Not selected")
            }
          />
          <Field
            label="Gift wrap"
            value={wrap ? `${wrap.name} — ${money(wrap.price)}` : text(order.giftWrapId, "None")}
          />
          <Field label="Card message" value={text(order.cardMessage)} />
        </DetailCard>
      </div>

      <DetailCard title={`Items (${order.items.length})`}>
        <SimpleTable
          headers={["Item", "SKU", "Details", "Qty", "Unit", "Line total"]}
          rows={order.items.map((item) => [
            <div key={item.id}>
              <p className="font-medium">{text(item.nameSnapshot)}</p>
              <p className="text-xs text-muted-foreground">
                Product {text(item.productId)} · Variant {text(item.variantId)}
              </p>
            </div>,
            text(item.skuSnapshot),
            <div key={`${item.id}-details`} className="max-w-sm space-y-2">
              <JsonBlock label="Variant" value={item.variantSnapshot} />
              <JsonBlock label="Customizations" value={item.customizations} />
              {item.uploadedAssetIds && item.uploadedAssetIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Uploaded assets: {item.uploadedAssetIds.join(", ")}
                </p>
              )}
            </div>,
            text(item.quantity),
            money(item.unitPrice),
            money(item.lineTotal),
          ])}
        />
      </DetailCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <DetailCard title="Payment summary">
          <Field label="Subtotal" value={money(order.subtotal)} />
          <Field label="Discount" value={`− ${money(order.discount)}`} />
          <Field label="Delivery fee" value={money(order.deliveryFee)} />
          <Field label="Gift wrap fee" value={money(order.giftWrapFee)} />
          <Field label="Slot fee" value={money(order.slotFee)} />
          <Field label="Tax" value={money(order.tax)} />
          <Field label="Total" value={money(order.total)} />
          <Field label="Currency" value={text(order.currency, "INR")} />
          <Field label="Provider (order)" value={text(order.paymentProvider)} />
        </DetailCard>

        <DetailCard title="Internal references">
          <Field label="Order ID" value={order.id} />
          <Field label="Idempotency key" value={text(order.idempotencyKey)} />
          <Field label="Guest token" value={text(order.guestToken)} />
          <Field label="Created" value={timestamp(order.createdAt)} />
          <Field label="Updated" value={timestamp(order.updatedAt)} />
          <Field label="Cancelled" value={timestamp(order.cancelledAt)} />
          <Field label="Delivered" value={timestamp(order.deliveredAt)} />
        </DetailCard>
      </div>

      <DetailCard title={`Payments (${order.payments.length})`}>
        <SimpleTable
          headers={["ID", "Provider", "Status", "Amount", "Provider IDs", "Details"]}
          rows={order.payments.map((payment) => [
            <span key={payment.id} className="text-xs">
              {payment.id}
            </span>,
            text(payment.provider),
            text(payment.status),
            money(payment.amount),
            <div key={`${payment.id}-ids`} className="text-xs">
              <p>Order: {text(payment.providerOrderId)}</p>
              <p>Payment: {text(payment.providerPaymentId)}</p>
            </div>,
            <div key={`${payment.id}-details`} className="space-y-1 text-xs">
              <p>Method: {text(payment.method)}</p>
              <p>Attempts: {text(payment.attempts)}</p>
              <p>Failure: {text(payment.failureReason)}</p>
              <JsonBlock label="Metadata" value={payment.metadata} />
              <p>Created: {timestamp(payment.createdAt)}</p>
              <p>Updated: {timestamp(payment.updatedAt)}</p>
            </div>,
          ])}
        />
      </DetailCard>

      <DetailCard title={`Refunds (${order.refunds.length})`}>
        <SimpleTable
          headers={["ID", "Payment", "Status", "Amount", "Reason", "Created"]}
          rows={order.refunds.map((refund) => [
            <span key={refund.id} className="text-xs">
              {refund.id}
            </span>,
            text(refund.paymentId),
            text(refund.status),
            money(refund.amount),
            text(refund.reason),
            timestamp(refund.createdAt),
          ])}
        />
      </DetailCard>

      <DetailCard title={`Status history (${order.statusHistory.length})`}>
        <SimpleTable
          headers={["When", "Change", "Note", "Changed by"]}
          rows={order.statusHistory.map((entry) => [
            timestamp(entry.createdAt),
            `${text(entry.fromStatus, "—")} → ${text(entry.toStatus)}`,
            text(entry.note),
            text(entry.changedByUserId, "System/customer"),
          ])}
        />
      </DetailCard>
    </div>
  );
}

function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5">
      <h3 className="mb-4 font-display text-lg text-plum">{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/60 py-2 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[65%] break-words text-right">{value}</span>
    </div>
  );
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Nothing here yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted-foreground">
          <tr>
            {headers.map((header) => (
              <th key={header} className="border-b border-border pb-2 pr-4">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={index} className="align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="py-3 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  if (value == null) return null;
  return (
    <details className="rounded-lg bg-secondary/60 p-2">
      <summary className="cursor-pointer text-xs font-medium">{label}</summary>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[0.65rem]">
        {json(value)}
      </pre>
    </details>
  );
}
