import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  FormValues,
  JsonForm,
  Panel,
  Row,
  Table,
  categoryName,
  num,
  str,
  useAdminPagedList,
  useInvalidateAdmin,
} from "@/lib/admin-ui";
import { apiClient } from "@/lib/api";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/admin/catalogue")({
  head: () => ({
    meta: [
      { title: "Catalogue — Artsheaven admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CataloguePage,
});

function CataloguePage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAdminPagedList<Row>(
    `products-${page}`,
    `/admin/products?page=${page}&limit=20`,
  );
  const categories = useAdminPagedList<Row>("categories", "/admin/categories?limit=100");
  const invalidate = useInvalidateAdmin();

  const createCategory = useMutation({
    mutationFn: (values: FormValues) =>
      apiClient.post("/categories", {
        name: values.name.trim(),
        ...(values.slug ? { slug: values.slug.trim() } : {}),
        ...(values.description ? { description: values.description } : {}),
        ...(values.thumbnail ? { thumbnail: values.thumbnail } : {}),
        ...(values.bannerImage ? { bannerImage: values.bannerImage } : {}),
        ...(values.displayOrder ? { displayOrder: Number(values.displayOrder) } : {}),
        isVisible: values.isVisible !== "false",
      }),
    onSuccess: invalidate,
  });

  const createProduct = useMutation({
    mutationFn: (values: FormValues) =>
      apiClient.post("/products", {
        name: values.name.trim(),
        categoryId: values.categoryId,
        basePrice: Number(values.basePrice),
        sellingPrice: Number(values.sellingPrice),
        ...(values.sku ? { sku: values.sku.trim() } : {}),
        ...(values.shortDescription ? { shortDescription: values.shortDescription } : {}),
        ...(values.description ? { description: values.description } : {}),
        ...(values.compareAtPrice ? { compareAtPrice: Number(values.compareAtPrice) } : {}),
        ...(values.stockQty ? { stockQty: Number(values.stockQty) } : {}),
        ...(values.status ? { status: values.status } : {}),
        ...(values.imageUrl
          ? { images: [{ url: values.imageUrl, alt: values.name, isPrimary: true, position: 0 }] }
          : {}),
      }),
    onSuccess: invalidate,
  });

  const toggleStatus = useMutation({
    mutationFn: ({ slug, status }: { slug: string; status: string }) =>
      apiClient.patch(`/products/${encodeURIComponent(slug)}`, { status }),
    onSuccess: invalidate,
  });

  const categoryOptions = (categories.data?.items ?? []).map((category) => ({
    label: `${str(category.name)} (${str(category.slug)})`,
    value: str(category.id),
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Add category">
          <JsonForm
            submitLabel="Add category"
            fields={[
              { name: "name", label: "Name", required: true, placeholder: "Fresh flowers" },
              { name: "slug", label: "Slug (optional)", placeholder: "fresh-flowers" },
              { name: "description", label: "Description", textarea: true },
              {
                name: "thumbnail",
                label: "Thumbnail image (optional)",
                imageOwnerType: "CATEGORY",
              },
              {
                name: "bannerImage",
                label: "Banner image (optional)",
                imageOwnerType: "CATEGORY",
              },
              { name: "displayOrder", label: "Display order", type: "number" },
              {
                name: "isVisible",
                label: "Visible on storefront",
                defaultValue: "true",
                options: [
                  { label: "Yes", value: "true" },
                  { label: "No", value: "false" },
                ],
              },
            ]}
            onSubmit={async (values) => {
              await createCategory.mutateAsync(values);
            }}
          />
        </Panel>
        <Panel title="Add product">
          {categoryOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Create a category first, then add products to it.
            </p>
          ) : (
            <JsonForm
              submitLabel="Add product"
              fields={[
                { name: "name", label: "Name", required: true, placeholder: "Rose bouquet" },
                { name: "sku", label: "SKU", placeholder: "ROS-001" },
                {
                  name: "categoryId",
                  label: "Category",
                  required: true,
                  options: categoryOptions,
                },
                { name: "basePrice", label: "Base price", type: "number", required: true },
                { name: "sellingPrice", label: "Selling price", type: "number", required: true },
                { name: "compareAtPrice", label: "Compare-at price", type: "number" },
                { name: "stockQty", label: "Stock quantity", type: "number" },
                {
                  name: "status",
                  label: "Status",
                  required: true,
                  defaultValue: "ACTIVE",
                  options: [
                    { label: "Active", value: "ACTIVE" },
                    { label: "Draft", value: "DRAFT" },
                  ],
                },
                { name: "shortDescription", label: "Short description", textarea: true },
                { name: "description", label: "Description", textarea: true },
                {
                  name: "imageUrl",
                  label: "Product image (optional)",
                  imageOwnerType: "PRODUCT",
                },
              ]}
              onSubmit={async (values) => {
                await createProduct.mutateAsync(values);
              }}
            />
          )}
        </Panel>
      </div>

      <Panel title="Products">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <>
            <Table
              headers={["Name", "SKU", "Category", "Price", "Stock", "Status", ""]}
              rows={(data?.items ?? []).map((product) => [
                str(product.name),
                str(product.sku),
                categoryName(product.category),
                formatINR(num(product.sellingPrice)),
                num(product.stockQty),
                str(product.status),
                <Button
                  key={product.id as string}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const next = product.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
                    void toggleStatus
                      .mutateAsync({ slug: str(product.slug), status: next })
                      .then(() => toast.success(`Product ${next.toLowerCase()}`))
                      .catch((error: unknown) =>
                        toast.error(error instanceof Error ? error.message : "Update failed"),
                      );
                  }}
                >
                  {product.status === "ACTIVE" ? "Unpublish" : "Publish"}
                </Button>,
              ])}
            />
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>{data?.meta?.total ?? 0} products</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span>
                  Page {page} / {data?.meta?.totalPages ?? 1}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= (data?.meta?.totalPages ?? 1)}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
