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
  str,
  useAdminPagedList,
  useInvalidateAdmin,
} from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";

export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: [{ title: "Users — Artsheaven admin" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: UsersPage,
});

function UsersPage() {
  const { data, isLoading } = useAdminPagedList<Row>("users", "/users?limit=50");
  const invalidate = useInvalidateAdmin();
  const create = useMutation({
    mutationFn: (values: FormValues) =>
      apiClient.post("/users/staff", {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        roles: values.roles
          .split(",")
          .map((role) => role.trim().toUpperCase())
          .filter(Boolean),
      }),
    onSuccess: invalidate,
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.patch(`/users/${encodeURIComponent(id)}/active`, { isActive }),
    onSuccess: invalidate,
  });
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="space-y-6">
      <Panel title="Add staff account">
        <JsonForm
          submitLabel="Create staff account"
          fields={[
            { name: "name", label: "Name", required: true, placeholder: "Store manager" },
            { name: "email", label: "Email", type: "email", required: true },
            {
              name: "password",
              label: "Temporary password",
              type: "password",
              required: true,
              placeholder: "At least 8 characters",
            },
            {
              name: "roles",
              label: "Roles (comma separated)",
              required: true,
              defaultValue: "STORE_MANAGER",
              placeholder: "STORE_MANAGER, ORDER_MANAGER",
            },
          ]}
          onSubmit={async (values) => {
            await create.mutateAsync(values);
          }}
        />
      </Panel>
      <Panel title="Users">
        <Table
          headers={["Name", "Email", "Roles", "Status", ""]}
          rows={(data?.items ?? []).map((user) => [
            str(user.name),
            str(user.email),
            Array.isArray(user.roles) ? user.roles.join(", ") : "—",
            user.isActive ? "Active" : "Disabled",
            <Button
              key={user.id as string}
              size="sm"
              variant="outline"
              onClick={() => {
                void toggle
                  .mutateAsync({ id: str(user.id), isActive: !user.isActive })
                  .then(() => toast.success(user.isActive ? "Account disabled" : "Account enabled"))
                  .catch((error: unknown) =>
                    toast.error(error instanceof Error ? error.message : "Update failed"),
                  );
              }}
            >
              {user.isActive ? "Disable" : "Enable"}
            </Button>,
          ])}
        />
      </Panel>
    </div>
  );
}
