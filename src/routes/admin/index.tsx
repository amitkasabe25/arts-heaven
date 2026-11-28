import { createFileRoute, redirect } from "@tanstack/react-router";

/** `/admin` is not a page of its own — send it to the canonical dashboard URL. */
export const Route = createFileRoute("/admin/")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/dashboard" });
  },
  component: () => null,
});
