import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  FormValues,
  JsonForm,
  Panel,
  Row,
  Table,
  parseJsonObject,
  str,
  useAdminList,
  useInvalidateAdmin,
} from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data, isLoading } = useAdminList<Row[]>("settings", "/admin/store-settings?limit=100");
  const invalidate = useInvalidateAdmin();
  const [key, setKey] = useState("");
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="space-y-6">
      <Panel title="Store settings">
        <Table
          headers={["Key", "Value", "Description"]}
          rows={(data ?? []).map((setting) => [
            <code key="key" className="text-xs">
              {str(setting.key)}
            </code>,
            <span key="value" className="block max-w-md truncate text-xs">
              {JSON.stringify(setting.value)}
            </span>,
            str(setting.description),
          ])}
        />
      </Panel>
      <Panel title="Add setting">
        <p className="mb-4 text-sm text-muted-foreground">
          Keys may contain letters, numbers, dots, dashes and underscores. Use a{" "}
          <code>public.</code> prefix to expose a value to the storefront.
        </p>
        <JsonForm
          submitLabel="Add setting"
          fields={[
            { name: "key", label: "Key", required: true, placeholder: "public.new_flag" },
            {
              name: "value",
              label: "JSON value",
              required: true,
              placeholder: '{"enabled":true}',
            },
            { name: "description", label: "Description" },
          ]}
          onSubmit={async (values) => {
            await apiClient.post("/admin/store-settings", {
              key: values.key,
              value: parseJsonObject(values.value),
              ...(values.description ? { description: values.description } : {}),
            });
            invalidate();
          }}
        />
      </Panel>
      <Panel title="Update a setting">
        <p className="mb-4 text-sm text-muted-foreground">
          Values are JSON. Public-facing keys start with <code>public.</code>. The server uses these
          values when pricing orders — changing them changes live storefront behaviour.
        </p>
        <JsonForm
          submitLabel="Save setting"
          fields={[
            { name: "key", label: "Key", required: true, placeholder: "public.tax_rate" },
            {
              name: "value",
              label: "JSON value",
              required: true,
              placeholder: '{"mode":"PERCENT","rate":0,"label":"Tax"}',
            },
          ]}
          onSubmit={async (values) => {
            const value = parseJsonObject(values.value);
            await apiClient.patch(`/admin/store-settings/${encodeURIComponent(values.key)}`, {
              value,
            });
            setKey("");
            invalidate();
          }}
        />
        <div className="mt-4 flex gap-2">
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Key to delete"
            className="h-10 flex-1 rounded-xl border border-input bg-background px-3 text-sm"
          />
          <Button
            variant="outline"
            onClick={() => {
              if (!key) return;
              void apiClient.delete(`/admin/store-settings/${encodeURIComponent(key)}`).then(() => {
                invalidate();
                setKey("");
                toast.success("Setting deleted");
              });
            }}
          >
            Delete
          </Button>
        </div>
      </Panel>
    </div>
  );
}
