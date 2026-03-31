"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { SellerProduct } from "@/types/seller";
import { resolveImageUrl } from "@/lib/images";

const PAGE_SIZE = 10;

function formatMoney(value?: number | null) {
  return `${Number(value || 0).toFixed(2)} EGP`;
}

function getStatusTone(status?: string) {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "approved") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "pending") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (normalized === "inactive") {
    return "border-neutral-200 bg-neutral-100 text-neutral-600";
  }

  if (normalized === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-blue-200 bg-blue-50 text-blue-700";
}

function getDepartmentLabel(value?: string | null) {
  const normalized = String(value || "").toLowerCase();

  if (normalized === "women") return "Women";
  if (normalized === "men") return "Men";
  if (normalized === "unisex") return "Unisex";
  return "-";
}

function summary(values?: string[]) {
  if (!values || values.length === 0) return "-";
  return values.join(", ");
}

export default function SellerProductsPage() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  async function loadProducts() {
    try {
      setLoading(true);
      const res = await api.get("/seller/products");

      if (res.data?.success) {
        setProducts(res.data.products || []);
      }
    } catch (error) {
      console.error("SELLER PRODUCTS LOAD ERROR:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    const ok = window.confirm("Are you sure you want to delete this product?");
    if (!ok) return;

    try {
      setDeletingId(id);
      await api.delete(`/seller/products/${id}`);
      await loadProducts();
    } catch (error) {
      console.error("DELETE PRODUCT ERROR:", error);
      alert("Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const summaryStats = useMemo(() => {
    return {
      total: products.length,
      approved: products.filter((p) => p.status === "approved").length,
      pending: products.filter((p) => p.status === "pending").length,
      inactive: products.filter((p) => p.status === "inactive").length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !q ||
        String(product.name || "").toLowerCase().includes(q) ||
        String(product.sku || "").toLowerCase().includes(q) ||
        String(product.categoryName || "").toLowerCase().includes(q) ||
        String(product.parentCategoryName || "").toLowerCase().includes(q) ||
        String(product.department || "").toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || product.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, currentPage]);

  if (loading) {
    return <div className="text-sm text-neutral-500">Loading products...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
              My Products
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              Manage your catalog, review stock quickly, and keep product data clean.
            </p>
          </div>

          <Link
            href="/seller/products/new"
            className="inline-flex items-center justify-center rounded-2xl bg-black px-5 py-3 text-sm font-medium !text-white shadow-sm transition hover:opacity-90"
          >
            Add Product
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Total Products" value={String(summaryStats.total)} />
        <SummaryCard title="Approved" value={String(summaryStats.approved)} />
        <SummaryCard title="Pending" value={String(summaryStats.pending)} />
        <SummaryCard title="Inactive" value={String(summaryStats.inactive)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">Catalog Control</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Search your products and filter by status before managing any item.
            </p>
          </div>

          <div className="text-sm text-neutral-500">
            {filteredProducts.length} item(s)
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
          <Field label="Search">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, SKU, category, department..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Filter by Status">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            >
              <option value="all">All</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
              <option value="draft">Draft</option>
              <option value="rejected">Rejected</option>
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">Products List</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Showing 10 products per page for smoother catalog management.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            Page {currentPage} of {totalPages}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-5 text-sm text-neutral-500">
            No products found
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-4 py-3">Image</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Sizes</th>
                    <th className="px-4 py-3">Colors</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProducts.map((product) => {
                    const imageSrc = resolveImageUrl(
                      product.mainImage || product.image || ""
                    );

                    return (
                      <tr
                        key={product.id}
                        className="border-b border-neutral-100 text-sm align-top"
                      >
                        <td className="px-4 py-4">
                          <div className="h-20 w-16 overflow-hidden rounded-xl bg-neutral-100">
                            {product.mainImage || product.image ? (
                              <img
                                src={imageSrc}
                                alt={product.name}
                                className="h-full w-full object-cover"
                                onError={(e) => {
                                  console.error(
                                    "PRODUCT LIST IMAGE FAILED:",
                                    product.mainImage || product.image,
                                    imageSrc
                                  );
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[11px] text-neutral-400">
                                No image
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="font-semibold text-neutral-900">
                            {product.name}
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            SKU: {product.sku || "-"}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="text-neutral-900">
                            {product.parentCategoryName || "-"}
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {product.categoryName || "-"}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {getDepartmentLabel(product.department)}
                        </td>

                        <td className="px-4 py-4 max-w-[180px]">
                          <span className="line-clamp-2">
                            {summary(product.sizes)}
                          </span>
                        </td>

                        <td className="px-4 py-4 max-w-[180px]">
                          <span className="line-clamp-2">
                            {summary(product.colors)}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-medium text-neutral-900">
                          {product.totalStock ?? 0}
                        </td>

                        <td className="px-4 py-4 font-medium text-neutral-900">
                          {formatMoney(product.basePrice)}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                              product.status
                            )}`}
                          >
                            {product.status}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex min-w-[140px] flex-col gap-2">
                            <Link
                              href={`/seller/products/${product.id}`}
                              className="rounded-xl border border-neutral-300 px-3 py-2 text-center text-xs font-medium text-neutral-800 transition hover:bg-neutral-100"
                            >
                              View / Manage
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleDelete(product.id)}
                              disabled={deletingId === product.id}
                              className="rounded-xl border border-red-300 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingId === product.id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 xl:hidden">
              {paginatedProducts.map((product) => {
                const imageSrc = resolveImageUrl(
                  product.mainImage || product.image || ""
                );

                return (
                  <div
                    key={product.id}
                    className="rounded-[24px] border border-neutral-200 p-4"
                  >
                    <div className="flex gap-4">
                      <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                        {product.mainImage || product.image ? (
                          <img
                            src={imageSrc}
                            alt={product.name}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[11px] text-neutral-400">
                            No image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-neutral-900">
                            {product.name}
                          </h3>
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                              product.status
                            )}`}
                          >
                            {product.status}
                          </span>
                        </div>

                        <div className="mt-1 text-sm text-neutral-500">
                          SKU: {product.sku || "-"}
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <InfoCell
                            label="Category"
                            value={`${product.parentCategoryName || "-"} / ${
                              product.categoryName || "-"
                            }`}
                          />
                          <InfoCell
                            label="Department"
                            value={getDepartmentLabel(product.department)}
                          />
                          <InfoCell
                            label="Sizes"
                            value={summary(product.sizes)}
                          />
                          <InfoCell
                            label="Colors"
                            value={summary(product.colors)}
                          />
                          <InfoCell
                            label="Stock"
                            value={String(product.totalStock ?? 0)}
                          />
                          <InfoCell
                            label="Price"
                            value={formatMoney(product.basePrice)}
                          />
                        </div>

                        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                          <Link
                            href={`/seller/products/${product.id}`}
                            className="inline-flex items-center justify-center rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                          >
                            View / Manage
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(product.id)}
                            disabled={deletingId === product.id}
                            className="rounded-xl border border-red-300 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingId === product.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-neutral-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-neutral-500">
                Showing {paginatedProducts.length} of {filteredProducts.length} product(s)
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-50"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(
                    Math.max(0, currentPage - 3),
                    Math.max(0, currentPage - 3) + 5
                  )
                  .map((pageNumber) => {
                    const active = pageNumber === currentPage;

                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => setPage(pageNumber)}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                          active
                            ? "bg-black text-white"
                            : "border border-neutral-300 text-neutral-800 hover:bg-neutral-100"
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}

                <button
                  type="button"
                  onClick={() =>
                    setPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-neutral-700">{label}</span>
      {children}
    </label>
  );
}

function SummaryCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-[24px] border border-neutral-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <p className="text-sm text-neutral-500">{title}</p>
      <h3 className="mt-3 text-2xl font-bold text-neutral-900">{value}</h3>
    </div>
  );
}

function InfoCell({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-neutral-50 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-neutral-900">{value}</div>
    </div>
  );
}