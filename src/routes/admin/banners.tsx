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
  useAdminPagedList,
  useInvalidateAdmin,
} from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";

export const Route = createFileRoute("/admin/banners")({
  head: () => ({
    meta: [
      { title: "Banners — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: BannersPage,
});

function BannersPage() {
  const { data, isLoading } = useAdminPagedList<Row>("banners", "/admin/banners?limit=50");
  const invalidate = useInvalidateAdmin();
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="space-y-6">
      <Panel title="Banners">
        <Table
          headers={["Title", "Position", "Link", "Active", ""]}
          rows={(data?.items ?? []).map((banner) => [
            str(banner.title),
            num(banner.position),
            str(banner.link),
            banner.isActive ? "Yes" : "No",
            <Button
              key={banner.id as string}
              size="sm"
              variant="outline"
              onClick={() => {
                void apiClient
                  .delete(`/admin/banners/${encodeURIComponent(str(banner.id))}`)
                  .then(() => {
                    invalidate();
                    toast.success("Banner deleted");
                  });
              }}
            >
              Delete
            </Button>,
          ])}
        />
      </Panel>
      <Panel title="Add banner">
        <JsonForm
          submitLabel="Add banner"
          fields={[
            { name: "title", label: "Title", required: true },
            { name: "subtitle", label: "Subtitle" },
            { name: "imageUrl", label: "Image URL", required: true },
            { name: "link", label: "Link" },
            { name: "position", label: "Position", type: "number" },
          ]}
          onSubmit={async (values) => {
            await apiClient.post("/admin/banners", {
              title: values.title,
              ...(values.subtitle ? { subtitle: values.subtitle } : {}),
              imageUrl: values.imageUrl,
              ...(values.link ? { link: values.link } : {}),
              position: Number(values.position || 0),
            });
            invalidate();
          }}
        />
      </Panel>
    </div>
  );
}
