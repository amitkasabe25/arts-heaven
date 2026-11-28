import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Row, Table, num, str, useAdminPagedList, useInvalidateAdmin } from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";

export const Route = createFileRoute("/admin/reviews")({
  head: () => ({
    meta: [
      { title: "Reviews — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ReviewsPage,
});

function ReviewsPage() {
  const { data, isLoading } = useAdminPagedList<Row>("reviews", "/admin/reviews?limit=50");
  const invalidate = useInvalidateAdmin();
  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient.patch(`/admin/reviews/${encodeURIComponent(id)}`, { status }),
    onSuccess: invalidate,
  });
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
      <h2 className="mb-4 font-display text-xl text-plum">Product reviews</h2>
      <Table
        headers={["Rating", "Title", "Author", "Status", "Action"]}
        rows={(data?.items ?? []).map((review) => [
          `${num(review.rating)} ★`,
          str(review.title),
          str(review.user?.name),
          str(review.status),
          <Button
            key={review.id as string}
            size="sm"
            variant="outline"
            onClick={() => {
              void moderate
                .mutateAsync({
                  id: str(review.id),
                  status: review.status === "APPROVED" ? "REJECTED" : "APPROVED",
                })
                .then(() => toast.success("Review updated"));
            }}
          >
            {review.status === "APPROVED" ? "Reject" : "Approve"}
          </Button>,
        ])}
      />
    </div>
  );
}
