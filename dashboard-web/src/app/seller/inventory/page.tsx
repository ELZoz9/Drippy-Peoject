"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { SellerVariant } from "@/types/seller";

type InventoryVariant = SellerVariant & {
  productName?: string | null;
};

type FilterType = "all" | "low" | "out" | "active" | "inactive";

type InventoryProductGroup = {
  productName: string;
  variants: InventoryVariant[];
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  activeCount: number;
};

const PRODUCTS_PER_PAGE = 10;

function formatMoney(value?: number | null) {
  return `${Number(value || 0).toFixed(2)} EGP`;
}

function formatDate(value?: string) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getVariantKeyLabel(variant: InventoryVariant) {
  const parts = [variant.color, variant.size].filter(Boolean);
  return parts.length ? parts.join(" / ") : "Default variant";
}

function getStockTone(stock: number) {
  if (stock <= 0) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (stock <= 5) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-green-200 bg-green-50 text-green-700";
}

export default function SellerInventoryPage() {
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [variants, setVariants] = useState<InventoryVariant[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [drafts, setDrafts] = useState<
    Record<number, { stock: string; price: string; isActive: boolean }>
  >({});
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>(
    {}
  );
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadInventory();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  async function loadInventory() {
    try {
      setLoading(true);
      const res = await api.get("/seller/variants");

      if (res.data?.success) {
        const list = (res.data.variants || []) as InventoryVariant[];
        setVariants(list);

        const initialDrafts: Record<
          number,
          { stock: string; price: string; isActive: boolean }
        > = {};

        list.forEach((variant) => {
          initialDrafts[variant.id] = {
            stock: String(variant.stock ?? 0),
            price:
              variant.price !== null && variant.price !== undefined
                ? String(variant.price)
                : "",
            isActive: Boolean(variant.isActive),
          };
        });

        setDrafts(initialDrafts);

        const initialExpanded: Record<string, boolean> = {};
        Array.from(
          new Set(
            list.map((variant) => (variant.productName || "Unnamed Product").trim())
          )
        ).forEach((name, index) => {
          initialExpanded[name] = index < 2;
        });
        setExpandedProducts(initialExpanded);
      }
    } catch (error) {
      console.error("SELLER INVENTORY LOAD ERROR:", error);
    } finally {
      setLoading(false);
    }
  }

  const filteredVariants = useMemo(() => {
    const q = search.trim().toLowerCase();

    return variants.filter((variant) => {
      const stock = Number(variant.stock || 0);
      const isActive = Boolean(variant.isActive);

      const searchMatch =
        !q ||
        (variant.productName || "").toLowerCase().includes(q) ||
        (variant.sku || "").toLowerCase().includes(q) ||
        (variant.size || "").toLowerCase().includes(q) ||
        (variant.color || "").toLowerCase().includes(q);

      if (!searchMatch) return false;

      if (filter === "low") return stock > 0 && stock <= 5;
      if (filter === "out") return stock <= 0;
      if (filter === "active") return isActive;
      if (filter === "inactive") return !isActive;

      return true;
    });
  }, [variants, search, filter]);

  const groupedProducts = useMemo<InventoryProductGroup[]>(() => {
    const map = new Map<string, InventoryVariant[]>();

    filteredVariants.forEach((variant) => {
      const productName = (variant.productName || "Unnamed Product").trim();
      if (!map.has(productName)) {
        map.set(productName, []);
      }
      map.get(productName)!.push(variant);
    });

    return Array.from(map.entries())
      .map(([productName, productVariants]) => {
        const totalStock = productVariants.reduce(
          (sum, variant) => sum + Number(variant.stock || 0),
          0
        );

        const lowStockCount = productVariants.filter((variant) => {
          const stock = Number(variant.stock || 0);
          return stock > 0 && stock <= 5;
        }).length;

        const outOfStockCount = productVariants.filter(
          (variant) => Number(variant.stock || 0) <= 0
        ).length;

        const activeCount = productVariants.filter((variant) =>
          Boolean(variant.isActive)
        ).length;

        return {
          productName,
          variants: productVariants.sort((a, b) =>
            getVariantKeyLabel(a).localeCompare(getVariantKeyLabel(b))
          ),
          totalStock,
          lowStockCount,
          outOfStockCount,
          activeCount,
        };
      })
      .sort((a, b) => a.productName.localeCompare(b.productName));
  }, [filteredVariants]);

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * PRODUCTS_PER_PAGE;
    return groupedProducts.slice(start, start + PRODUCTS_PER_PAGE);
  }, [groupedProducts, page]);

  const totalPages = Math.max(
    1,
    Math.ceil(groupedProducts.length / PRODUCTS_PER_PAGE)
  );

  const summary = useMemo(() => {
    return {
      total: variants.length,
      low: variants.filter((v) => {
        const stock = Number(v.stock || 0);
        return stock > 0 && stock <= 5;
      }).length,
      out: variants.filter((v) => Number(v.stock || 0) <= 0).length,
      active: variants.filter((v) => Boolean(v.isActive)).length,
    };
  }, [variants]);

  function updateDraft(
    id: number,
    field: "stock" | "price" | "isActive",
    value: string | boolean
  ) {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        stock: prev[id]?.stock ?? "0",
        price: prev[id]?.price ?? "",
        isActive: prev[id]?.isActive ?? true,
        [field]: value,
      },
    }));
  }

  function toggleProduct(productName: string) {
    setExpandedProducts((prev) => ({
      ...prev,
      [productName]: !prev[productName],
    }));
  }

  async function saveVariant(variant: InventoryVariant) {
    const current = drafts[variant.id];
    if (!current) return;

    try {
      setSavingId(variant.id);

      await api.patch(`/seller/variants/${variant.id}/stock`, {
        stock: Number(current.stock || 0),
        price: current.price === "" ? null : Number(current.price),
        is_active: current.isActive ? 1 : 0,
      });

      await loadInventory();
    } catch (error: any) {
      console.error("SAVE VARIANT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update variant");
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return <div className="text-sm text-neutral-500">Loading inventory...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
              Inventory
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              Manage stock, variant pricing, active state, and inventory health
              in a scalable way.
            </p>
          </div>

          <div className="w-full xl:max-w-[650px]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, SKU, size, color..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />

            <div className="mt-4 flex flex-wrap gap-2">
              {(
                [
                  ["all", "All"],
                  ["low", "Low Stock"],
                  ["out", "Out Of Stock"],
                  ["active", "Active"],
                  ["inactive", "Inactive"],
                ] as [FilterType, string][]
              ).map(([value, label]) => {
                const active = filter === value;

                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active
                        ? "border-black bg-black text-white"
                        : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Total Variants" value={String(summary.total)} />
        <SummaryCard title="Low Stock" value={String(summary.low)} />
        <SummaryCard title="Out Of Stock" value={String(summary.out)} />
        <SummaryCard title="Active Variants" value={String(summary.active)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Product Inventory Groups
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Variants are grouped by product to keep large catalogs easy to
              manage.
            </p>
          </div>

          <div className="text-sm text-neutral-500">
            {groupedProducts.length} product group(s)
          </div>
        </div>

        {paginatedProducts.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
            No inventory records found
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedProducts.map((group) => {
              const isExpanded = expandedProducts[group.productName] ?? false;

              return (
                <div
                  key={group.productName}
                  className="overflow-hidden rounded-[24px] border border-neutral-200"
                >
                  <button
                    type="button"
                    onClick={() => toggleProduct(group.productName)}
                    className="flex w-full flex-col gap-4 bg-white px-5 py-5 text-left transition hover:bg-neutral-50 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div>
                      <div className="text-lg font-semibold text-neutral-900">
                        {group.productName}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="inline-flex rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700">
                          {group.variants.length} variant(s)
                        </span>
                        <span className="inline-flex rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                          {group.totalStock} total stock
                        </span>
                        <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                          {group.lowStockCount} low stock
                        </span>
                        <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                          {group.outOfStockCount} out of stock
                        </span>
                        <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {group.activeCount} active
                        </span>
                      </div>
                    </div>

                    <div className="text-sm font-medium text-neutral-600">
                      {isExpanded ? "Hide variants" : "Show variants"}
                    </div>
                  </button>

                  {isExpanded ? (
                    <div className="border-t border-neutral-200 bg-neutral-50/50 px-5 py-5">
                      <div className="hidden overflow-x-auto lg:block">
                        <table className="min-w-full">
                          <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                            <tr>
                              <th className="px-3 py-3">SKU</th>
                              <th className="px-3 py-3">Variant</th>
                              <th className="px-3 py-3">Stock</th>
                              <th className="px-3 py-3">Price</th>
                              <th className="px-3 py-3">State</th>
                              <th className="px-3 py-3">Updated</th>
                              <th className="px-3 py-3">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.variants.map((variant) => {
                              const draft = drafts[variant.id];
                              const stockValue = Number(
                                draft?.stock ?? variant.stock ?? 0
                              );

                              return (
                                <tr
                                  key={variant.id}
                                  className="border-b border-neutral-100 bg-white text-sm"
                                >
                                  <td className="px-3 py-4">
                                    {variant.sku || "-"}
                                  </td>

                                  <td className="px-3 py-4">
                                    {getVariantKeyLabel(variant)}
                                  </td>

                                  <td className="px-3 py-4">
                                    <input
                                      type="number"
                                      min="0"
                                      value={
                                        draft?.stock ??
                                        String(variant.stock ?? 0)
                                      }
                                      onChange={(e) =>
                                        updateDraft(
                                          variant.id,
                                          "stock",
                                          e.target.value
                                        )
                                      }
                                      className={`w-24 rounded-xl border px-3 py-2 outline-none transition ${getStockInputClass(
                                        stockValue
                                      )}`}
                                    />
                                  </td>

                                  <td className="px-3 py-4">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={draft?.price ?? ""}
                                      onChange={(e) =>
                                        updateDraft(
                                          variant.id,
                                          "price",
                                          e.target.value
                                        )
                                      }
                                      className="w-28 rounded-xl border border-neutral-300 px-3 py-2 outline-none transition focus:border-black"
                                    />
                                  </td>

                                  <td className="px-3 py-4">
                                    <label className="inline-flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={
                                          draft?.isActive ??
                                          Boolean(variant.isActive)
                                        }
                                        onChange={(e) =>
                                          updateDraft(
                                            variant.id,
                                            "isActive",
                                            e.target.checked
                                          )
                                        }
                                        className="h-4 w-4"
                                      />
                                      <span className="text-sm text-neutral-700">
                                        Active
                                      </span>
                                    </label>
                                  </td>

                                  <td className="px-3 py-4 text-neutral-500">
                                    {formatDate(variant.updatedAt)}
                                  </td>

                                  <td className="px-3 py-4">
                                    <button
                                      type="button"
                                      onClick={() => saveVariant(variant)}
                                      disabled={savingId === variant.id}
                                      className="rounded-xl bg-black px-4 py-2 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                                    >
                                      {savingId === variant.id
                                        ? "Saving..."
                                        : "Save"}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="grid gap-4 lg:hidden">
                        {group.variants.map((variant) => {
                          const draft = drafts[variant.id];
                          const stockValue = Number(
                            draft?.stock ?? variant.stock ?? 0
                          );

                          return (
                            <div
                              key={variant.id}
                              className="rounded-2xl border border-neutral-200 bg-white p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="font-semibold text-neutral-900">
                                    {getVariantKeyLabel(variant)}
                                  </div>
                                  <div className="mt-1 text-sm text-neutral-500">
                                    {variant.sku || "-"}
                                  </div>
                                </div>

                                <span
                                  className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStockTone(
                                    stockValue
                                  )}`}
                                >
                                  {stockValue <= 0
                                    ? "Out"
                                    : stockValue <= 5
                                    ? "Low"
                                    : "Healthy"}
                                </span>
                              </div>

                              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <FieldBox label="Stock">
                                  <input
                                    type="number"
                                    min="0"
                                    value={
                                      draft?.stock ?? String(variant.stock ?? 0)
                                    }
                                    onChange={(e) =>
                                      updateDraft(
                                        variant.id,
                                        "stock",
                                        e.target.value
                                      )
                                    }
                                    className={`w-full rounded-xl border px-3 py-2 outline-none transition ${getStockInputClass(
                                      stockValue
                                    )}`}
                                  />
                                </FieldBox>

                                <FieldBox label="Price">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={draft?.price ?? ""}
                                    onChange={(e) =>
                                      updateDraft(
                                        variant.id,
                                        "price",
                                        e.target.value
                                      )
                                    }
                                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 outline-none transition focus:border-black"
                                  />
                                </FieldBox>
                              </div>

                              <div className="mt-4 flex items-center justify-between">
                                <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
                                  <input
                                    type="checkbox"
                                    checked={
                                      draft?.isActive ??
                                      Boolean(variant.isActive)
                                    }
                                    onChange={(e) =>
                                      updateDraft(
                                        variant.id,
                                        "isActive",
                                        e.target.checked
                                      )
                                    }
                                    className="h-4 w-4"
                                  />
                                  Active
                                </label>

                                <div className="text-xs text-neutral-500">
                                  {formatDate(variant.updatedAt)}
                                </div>
                              </div>

                              <div className="mt-4">
                                <button
                                  type="button"
                                  onClick={() => saveVariant(variant)}
                                  disabled={savingId === variant.id}
                                  className="w-full rounded-xl bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                                >
                                  {savingId === variant.id
                                    ? "Saving..."
                                    : "Save"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {groupedProducts.length > PRODUCTS_PER_PAGE ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-5">
            <div className="text-sm text-neutral-500">
              Showing {paginatedProducts.length} of {groupedProducts.length} product
              group(s)
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-50"
              >
                Previous
              </button>

              <div className="rounded-xl bg-neutral-50 px-4 py-2 text-sm text-neutral-700">
                Page {page} of {totalPages}
              </div>

              <button
                type="button"
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={page === totalPages}
                className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <div className="rounded-[30px] border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Inventory Notes</h2>
        <div className="mt-3 space-y-2 text-sm text-neutral-600">
          <p>• Low stock means stock from 1 to 5.</p>
          <p>• Out of stock means stock = 0.</p>
          <p>• Disable a variant to stop selling it without deleting it.</p>
          <p>• Products are grouped so large inventories stay easier to manage.</p>
        </div>
      </div>
    </div>
  );
}

function getStockInputClass(stockValue: number) {
  if (stockValue <= 0) {
    return "border-red-300 focus:border-red-400";
  }

  if (stockValue <= 5) {
    return "border-amber-300 focus:border-amber-400";
  }

  return "border-neutral-300 focus:border-black";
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

function FieldBox({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 text-xs font-medium text-neutral-500">{label}</div>
      {children}
    </div>
  );
}