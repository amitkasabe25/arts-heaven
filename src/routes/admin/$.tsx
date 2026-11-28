import { createFileRoute, Link } from "@tanstack/react-router";

/** Unknown /admin/* URLs render a 404 in the admin shell, not another section. */
export const Route = createFileRoute("/admin/$")({
  head: () => ({
    meta: [
      { title: "Page not found — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminNotFoundPage,
});

function AdminNotFoundPage() {
  return (
    <div className="rounded-3xl border border-border bg-card p-8 text-center">
      <p className="font-display text-5xl text-plum">404</p>
      <h2 className="mt-3 text-lg font-semibold text-foreground">Admin page not found</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        That admin page doesn&apos;t exist or has moved.
      </p>
      <Link
        to="/admin/dashboard"
        className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
