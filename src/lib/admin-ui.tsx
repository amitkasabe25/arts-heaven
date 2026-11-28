/* eslint-disable react-refresh/only-export-components */
// Shared admin building blocks (types, hooks and presentational components).
// This is a helper module, not a Fast Refresh component boundary.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import { broadcastDataInvalidation } from "@/lib/query-invalidation";
import { cn } from "@/lib/utils";

/** Loose row shape for admin API responses. Explicit fields keep dot access
 * valid under `noPropertyAccessFromIndexSignature` while the index signature
 * tolerates the many optional fields returned by different endpoints. */
export interface Row {
  [key: string]: unknown;
  id?: string;
  name?: string;
  sku?: string | null;
  slug?: string;
  category?: { slug?: string } | string | null;
  sellingPrice?: string | number;
  stockQty?: number;
  status?: string;
  orderNumber?: string;
  guestEmail?: string | null;
  total?: string | number;
  paymentProvider?: string;
  createdAt?: string;
  product?: { name?: string; sku?: string | null } | null;
  quantity?: number;
  code?: string;
  type?: string;
  value?: string | number;
  usedCount?: number;
  isActive?: boolean;
  pincodePrefixes?: string[];
  deliveryFee?: string | number;
  freeAbove?: string | number | null;
  estimatedDaysMin?: number;
  estimatedDaysMax?: number;
  rating?: number;
  title?: string | null;
  user?: { name?: string } | null;
  link?: string | null;
  position?: number;
  key?: string;
  email?: string;
  roles?: string[];
  description?: string | null;
  revenue?: number;
  totalOrders?: number;
  pendingOrders?: number;
  totalCustomers?: number;
  recentOrders?: Row[];
  lowStock?: Row[];
  items?: Row[];
  subtitle?: string | null;
  imageUrl?: string;
  label?: string;
  windowText?: string;
  fee?: string | number;
  price?: string | number;
}

/** Every JsonForm field is always present as a string (empty when untouched). */
export interface FormValues {
  [key: string]: string;
  code: string;
  sku: string;
  type: string;
  value: string;
  minSubtotal: string;
  usageLimit: string;
  name: string;
  pincodePrefixes: string;
  deliveryFee: string;
  freeAbove: string;
  label: string;
  windowText: string;
  fee: string;
  description: string;
  price: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  link: string;
  position: string;
  key: string;
  slug: string;
  categoryId: string;
  basePrice: string;
  sellingPrice: string;
  compareAtPrice: string;
  stockQty: string;
  shortDescription: string;
  thumbnail: string;
  bannerImage: string;
  status: string;
  displayOrder: string;
  isVisible: string;
  email: string;
  password: string;
  roles: string;
  isActive: string;
}

export const str = (value: unknown, fallback = "—") =>
  typeof value === "string" && value ? value : value == null ? fallback : String(value);
export const num = (value: unknown) => Number(value) || 0;
export const parseJsonObject = (value: string): Record<string, unknown> => {
  const parsed = JSON.parse(value) as unknown;
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Value must be a JSON object");
  }
  return parsed as Record<string, unknown>;
};
export const categoryName = (category: Row["category"]): string =>
  typeof category === "string" ? category : (category?.slug ?? "—");

export function useAdminList<T>(name: string, path: string) {
  return useQuery({
    queryKey: ["admin", name, path],
    queryFn: () => apiClient.get<T>(path),
  });
}

/** For endpoints returning `{ data: T[], meta }`; the envelope unwraps `data`. */
export function useAdminPagedList<T>(name: string, path: string) {
  return useQuery({
    queryKey: ["admin", name, path],
    queryFn: () => apiClient.getPaged<T[]>(path),
  });
}

export function useInvalidateAdmin() {
  const client = useQueryClient();
  // Admin writes can affect public queries too (catalogue, settings, banners).
  // Invalidate this tab now, then tell other open tabs to do the same.
  return () => {
    void client.invalidateQueries();
    broadcastDataInvalidation();
  };
}

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl text-plum">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Table({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Nothing here yet.</p>;
  }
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
            <tr key={index} className="align-middle">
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

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl text-plum">{value}</p>
    </div>
  );
}

export interface JsonFormField {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  textarea?: boolean;
  options?: Array<{ label: string; value: string }>;
  /** Renders a local file picker that uploads first and submits the returned URL. */
  imageOwnerType?: "PRODUCT" | "CATEGORY";
}

export function ImageUploadField({
  name,
  label,
  ownerType,
}: {
  name: string;
  label: string;
  ownerType: "PRODUCT" | "CATEGORY";
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <label className="text-sm font-medium sm:col-span-2">
      {label}
      <input type="hidden" name={name} value={url} />
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={busy}
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          if (!file) return;
          if (file.size > 5 * 1024 * 1024) {
            setError("Image must be 5 MB or smaller");
            return;
          }
          const form = new FormData();
          form.append("file", file);
          form.append("ownerType", ownerType);
          setBusy(true);
          setError("");
          try {
            const asset = await apiClient.upload<{ url: string | null }>("/uploads/local", form);
            if (!asset.url) throw new Error("Upload did not return a public URL");
            setUrl(asset.url);
            toast.success("Image uploaded");
          } catch (uploadError) {
            setError(uploadError instanceof Error ? uploadError.message : "Upload failed");
          } finally {
            setBusy(false);
          }
        }}
        className="mt-1.5 block w-full cursor-pointer rounded-xl border border-input bg-background p-2 text-xs outline-none focus:border-primary"
      />
      {busy && <p className="mt-1 text-xs text-muted-foreground">Uploading…</p>}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      {url && (
        <img
          src={url}
          alt="Uploaded preview"
          className="mt-3 h-24 w-24 rounded-xl border border-border object-cover"
        />
      )}
    </label>
  );
}

export function JsonForm({
  fields,
  submitLabel,
  onSubmit,
}: {
  fields: JsonFormField[];
  submitLabel: string;
  onSubmit: (values: FormValues) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  return (
    <form
      key={formKey}
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const values = {} as FormValues;
        for (const field of fields) values[field.name] = String(data.get(field.name) ?? "");
        setBusy(true);
        void onSubmit(values)
          .then(() => {
            toast.success("Saved");
            // Remount so controlled upload fields clear their previews too.
            setFormKey((key) => key + 1);
          })
          .catch((error: unknown) =>
            toast.error(error instanceof Error ? error.message : "Could not save"),
          )
          .finally(() => setBusy(false));
      }}
    >
      {fields.map((field) =>
        field.imageOwnerType ? (
          <ImageUploadField
            key={field.name}
            name={field.name}
            label={field.label}
            ownerType={field.imageOwnerType}
          />
        ) : (
          <label
            key={field.name}
            className={cn("text-sm font-medium", field.textarea && "sm:col-span-2")}
          >
            {field.label}
            {field.options ? (
              <select
                name={field.name}
                required={field.required}
                defaultValue={field.defaultValue ?? ""}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              >
                <option value="" disabled>
                  Select…
                </option>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.textarea ? (
              <textarea
                name={field.name}
                required={field.required}
                placeholder={field.placeholder}
                defaultValue={field.defaultValue}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            ) : (
              <input
                name={field.name}
                type={field.type ?? "text"}
                required={field.required}
                placeholder={field.placeholder}
                defaultValue={field.defaultValue}
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              />
            )}
          </label>
        ),
      )}
      <div className="sm:col-span-2">
        <Button type="submit" variant="hero" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
