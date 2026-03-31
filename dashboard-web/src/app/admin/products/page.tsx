"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminProduct = {
  id: number;
  sellerId?: number | null;
  storeName?: string | null;
  name: string;
  slug?: string | null;
  sku?: string | null;
  description?: string | null;
  department?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  parentCategoryName?: string | null;
  brandId?: number | null;
  brandName?: string | null;
  basePrice: number;
  compareAtPrice?: number | null;
  status: string;
  isActive?: number;
  createdAt?: string;
  mainImage?: string | null;
  image?: string | null;
  sizes?: string[];
  colors?: string[];
  totalStock?: number;
  variantCount?: number;
};

type AdminVariant = {
  id: number;
  productId?: number;
  sku?: string | null;
  size?: string | null;
  color?: string | null;
  price?: number | null;
  stock: number;
  isActive: number | boolean;
  createdAt?: string;
  updatedAt?: string;
};

const productStatuses = ["draft", "pending", "approved", "rejected", "inactive"] as const;
const viewTabs = ["all", "pending", "approved", "rejected", "inactive"] as const;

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

function getStatusTone(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized === "approved") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (normalized === "inactive") {
    return "border-neutral-200 bg-neutral-100 text-neutral-600";
  }

  if (normalized === "pending") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-blue-200 bg-blue-50 text-blue-700";
}

function resolveImageUrl(url?: string | null) {
  if (!url) return "";

  const normalized = url.replace(/\\/g, "/").trim();

  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("data:")
  ) {
    return normalized;
  }

  const apiBase = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
  if (!apiBase) return normalized;

  if (normalized.startsWith("/")) {
    return `${apiBase}${normalized}`;
  }

  return `${apiBase}/${normalized}`;
}

function getDepartmentLabel(value?: string | null) {
  const normalized = String(value || "").toLowerCase();

  if (normalized === "men") return "Men";
  if (normalized === "women") return "Women";
  if (normalized === "unisex") return "Unisex";
  return "All";
}

export default function AdminProductsPage() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [viewTab, setViewTab] = useState<(typeof viewTabs)[number]>("all");
  const [visibleCount, setVisibleCount] = useState(10);

  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null>(null);
  const [variantsLoading, setVariantsLoading] = useState(false);
  const [variants, setVariants] = useState<AdminVariant[]>([]);
  const [updatingVariantId, setUpdatingVariantId] = useState<number | null>(null);

  async function loadProducts() {
    try {
      setLoading(true);
      const res = await api.get("/admin/products");

      if (res.data?.success) {
        setProducts(res.data.products || []);
      }
    } catch (error) {
      console.error("LOAD ADMIN PRODUCTS ERROR:", error);
      alert("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    setVisibleCount(10);
  }, [search, statusFilter, departmentFilter, brandFilter, categoryFilter, viewTab]);

  async function handleProductStatusChange(productId: number, status: string) {
    try {
      setUpdatingProductId(productId);

      await api.patch(`/admin/products/${productId}/status`, { status });
      await loadProducts();

      if (selectedProduct?.id === productId) {
        setSelectedProduct((prev) => (prev ? { ...prev, status } : prev));
      }
    } catch (error: any) {
      console.error("UPDATE PRODUCT STATUS ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update product status");
    } finally {
      setUpdatingProductId(null);
    }
  }

  async function openVariants(product: AdminProduct) {
    try {
      setSelectedProduct(product);
      setVariants([]);
      setVariantsLoading(true);

      const res = await api.get(`/admin/products/${product.id}/variants`);

      if (res.data?.success) {
        setVariants(res.data.variants || []);
      }
    } catch (error) {
      console.error("LOAD PRODUCT VARIANTS ERROR:", error);
      alert("Failed to load product variants");
    } finally {
      setVariantsLoading(false);
    }
  }

  async function handleVariantSave(variant: AdminVariant) {
    if (!selectedProduct) return;

    try {
      setUpdatingVariantId(variant.id);

      await api.patch(
        `/admin/products/${selectedProduct.id}/variants/${variant.id}`,
        {
          sku: variant.sku || null,
          size: variant.size || null,
          color: variant.color || null,
          price: variant.price !== null ? Number(variant.price || 0) : null,
          stock: Number(variant.stock || 0),
          is_active: Boolean(variant.isActive) ? 1 : 0,
        }
      );

      await loadProducts();
      alert("Variant updated successfully");
    } catch (error: any) {
      console.error("UPDATE ADMIN VARIANT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update variant");
    } finally {
      setUpdatingVariantId(null);
    }
  }

  const brandOptions = useMemo(() => {
    const map = new Map<string, string>();

    products.forEach((product) => {
      const value = String(product.brandName || "").trim();
      if (!value) return;
      map.set(value.toLowerCase(), value);
    });

    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();

    products.forEach((product) => {
      const category = String(product.categoryName || "").trim();
      if (!category) return;

      const parent = String(product.parentCategoryName || "").trim();
      const label = parent ? `${parent} / ${category}` : category;
      map.set(label.toLowerCase(), label);
    });

    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const summary = useMemo(() => {
    const uniqueBrands = new Set(
      products.map((product) => String(product.brandName || "").trim()).filter(Boolean)
    );

    const totalStock = products.reduce(
      (sum, product) => sum + Number(product.totalStock || 0),
      0
    );

    const lowStockCount = products.filter((product) => {
      const stock = Number(product.totalStock || 0);
      return stock > 0 && stock <= 5;
    }).length;

    return {
      total: products.length,
      pending: products.filter((p) => p.status === "pending").length,
      approved: products.filter((p) => p.status === "approved").length,
      rejected: products.filter((p) => p.status === "rejected").length,
      inactive: products.filter((p) => p.status === "inactive").length,
      brands: uniqueBrands.size,
      stock: totalStock,
      lowStock: lowStockCount,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    return products.filter((product) => {
      const department = String(product.department || "").toLowerCase();
      const productCategoryLabel = product.parentCategoryName
        ? `${product.parentCategoryName} / ${product.categoryName || ""}`
        : String(product.categoryName || "");

      const matchesSearch =
        !q ||
        product.name?.toLowerCase().includes(q) ||
        product.storeName?.toLowerCase().includes(q) ||
        product.brandName?.toLowerCase().includes(q) ||
        product.categoryName?.toLowerCase().includes(q) ||
        product.parentCategoryName?.toLowerCase().includes(q) ||
        product.sku?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || product.status === statusFilter;

      const matchesViewTab =
        viewTab === "all" || product.status === viewTab;

      const matchesDepartment =
        departmentFilter === "all" ||
        department === departmentFilter ||
        (departmentFilter !== "unisex" && department === "unisex");

      const matchesBrand =
        brandFilter === "all" || product.brandName === brandFilter;

      const matchesCategory =
        categoryFilter === "all" || productCategoryLabel === categoryFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesViewTab &&
        matchesDepartment &&
        matchesBrand &&
        matchesCategory
      );
    });
  }, [products, search, statusFilter, departmentFilter, brandFilter, categoryFilter, viewTab]);

  const pendingProducts = useMemo(() => {
    return filteredProducts.filter((product) => product.status === "pending");
  }, [filteredProducts]);

  const visibleProducts = useMemo(() => {
    return filteredProducts.slice(0, visibleCount);
  }, [filteredProducts, visibleCount]);

  const hasMoreProducts = visibleProducts.length < filteredProducts.length;

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
          Product Management
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Review pending listings, control approvals, monitor stock health, and
          manage product variants across brands at scale.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-8">
        <SummaryCard title="Total Products" value={String(summary.total)} />
        <SummaryCard title="Pending Review" value={String(summary.pending)} />
        <SummaryCard title="Approved" value={String(summary.approved)} />
        <SummaryCard title="Rejected" value={String(summary.rejected)} />
        <SummaryCard title="Inactive" value={String(summary.inactive)} />
        <SummaryCard title="Brands" value={String(summary.brands)} />
        <SummaryCard title="Total Stock" value={String(summary.stock)} />
        <SummaryCard title="Low Stock" value={String(summary.lowStock)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Pending Review Queue
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Fast moderation for listings waiting for admin decision.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            {pendingProducts.length} item(s)
          </span>
        </div>

        {loading ? (
          <div className="text-sm text-neutral-500">Loading products...</div>
        ) : pendingProducts.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
            No pending products found
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {pendingProducts.slice(0, 6).map((product) => {
              const imageSrc = resolveImageUrl(product.mainImage || product.image);

              return (
                <div
                  key={product.id}
                  className="rounded-[24px] border border-neutral-200 bg-white p-4 transition hover:shadow-md"
                >
                  <div className="flex gap-4">
                    <div className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-100">
                      {imageSrc ? (
                        <img
                          src={imageSrc}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-neutral-900">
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

                      <div className="mt-2 text-sm text-neutral-500">
                        {product.storeName || "-"} • {product.brandName || "-"}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {product.parentCategoryName || "-"} /{" "}
                        {product.categoryName || "-"}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {getDepartmentLabel(product.department)} • SKU:{" "}
                        {product.sku || "-"}
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        <MetricBox
                          label="Price"
                          value={formatMoney(product.basePrice)}
                        />
                        <MetricBox
                          label="Stock"
                          value={String(product.totalStock ?? 0)}
                        />
                        <MetricBox
                          label="Variants"
                          value={String(product.variantCount ?? 0)}
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={updatingProductId === product.id}
                          onClick={() =>
                            handleProductStatusChange(product.id, "approved")
                          }
                          className="rounded-2xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-medium text-green-700 transition hover:bg-green-100 disabled:opacity-60"
                        >
                          {updatingProductId === product.id
                            ? "Saving..."
                            : "Approve"}
                        </button>

                        <button
                          type="button"
                          disabled={updatingProductId === product.id}
                          onClick={() =>
                            handleProductStatusChange(product.id, "rejected")
                          }
                          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                        >
                          {updatingProductId === product.id
                            ? "Saving..."
                            : "Reject"}
                        </button>

                        <button
                          type="button"
                          onClick={() => openVariants(product)}
                          className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                        >
                          Manage Variants
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Catalog Control
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Filter products by status, department, brand, and category with a
              cleaner admin workflow.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {viewTabs.map((tab) => {
              const active = viewTab === tab;
              const label =
                tab === "all"
                  ? "All"
                  : tab === "pending"
                  ? "Pending Review"
                  : tab === "approved"
                  ? "Approved"
                  : tab === "rejected"
                  ? "Rejected"
                  : "Inactive";

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setViewTab(tab)}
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

        <div className="grid gap-4 xl:grid-cols-4">
          <Field label="Search">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, store, brand, SKU, category..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Status">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            >
              <option value="all">All statuses</option>
              {productStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Department">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            >
              <option value="all">All departments</option>
              <option value="women">Women + Unisex</option>
              <option value="men">Men + Unisex</option>
              <option value="unisex">Unisex only</option>
            </select>
          </Field>

          <Field label="Brand">
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            >
              <option value="all">All brands</option>
              {brandOptions.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>
          </Field>

          <div className="xl:col-span-4">
            <Field label="Category">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
              >
                <option value="all">All categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Catalog Results
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Filtered product results for approval, rejection, stock review,
              and variant control.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            {filteredProducts.length} item(s)
          </span>
        </div>

        {loading ? (
          <div className="text-sm text-neutral-500">Loading products...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
            No products found
          </div>
        ) : (
          <>
            <div className="hidden max-h-[720px] overflow-auto lg:block">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">Brand / Store</th>
                    <th className="px-3 py-3">Category</th>
                    <th className="px-3 py-3">Department</th>
                    <th className="px-3 py-3">Price</th>
                    <th className="px-3 py-3">Options</th>
                    <th className="px-3 py-3">Stock</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Manage Status</th>
                    <th className="px-3 py-3">Variants</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((product) => {
                    const imageSrc = resolveImageUrl(
                      product.mainImage || product.image
                    );

                    return (
                      <tr
                        key={product.id}
                        className="border-b border-neutral-100 text-sm align-top"
                      >
                        <td className="px-3 py-4">
                          <div className="flex gap-3">
                            <div className="h-16 w-14 overflow-hidden rounded-xl bg-neutral-100">
                              {imageSrc ? (
                                <img
                                  src={imageSrc}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                                  No image
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="font-semibold text-neutral-900">
                                {product.name}
                              </div>
                              <div className="mt-1 text-xs text-neutral-500">
                                SKU: {product.sku || "-"}
                              </div>
                              <div className="mt-1 text-xs text-neutral-500">
                                {formatDate(product.createdAt)}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <div className="font-medium text-neutral-900">
                            {product.brandName || "-"}
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {product.storeName || "-"}
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <div>{product.categoryName || "-"}</div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {product.parentCategoryName || "-"}
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          {getDepartmentLabel(product.department)}
                        </td>

                        <td className="px-3 py-4">
                          <div className="font-medium text-neutral-900">
                            {formatMoney(product.basePrice)}
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            Compare:{" "}
                            {product.compareAtPrice
                              ? formatMoney(product.compareAtPrice)
                              : "-"}
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <div className="text-xs text-neutral-700">
                            Sizes:{" "}
                            {product.sizes?.length
                              ? product.sizes.join(", ")
                              : "-"}
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            Colors:{" "}
                            {product.colors?.length
                              ? product.colors.join(", ")
                              : "-"}
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <div className="font-medium text-neutral-900">
                            {product.totalStock ?? 0}
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {product.variantCount ?? 0} variant(s)
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                              product.status
                            )}`}
                          >
                            {product.status}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <select
                            value={product.status}
                            onChange={(e) =>
                              handleProductStatusChange(
                                product.id,
                                e.target.value
                              )
                            }
                            disabled={updatingProductId === product.id}
                            className="rounded-2xl border border-neutral-300 px-3 py-2 text-sm outline-none transition focus:border-black disabled:opacity-60"
                          >
                            {productStatuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-3 py-4">
                          <button
                            type="button"
                            onClick={() => openVariants(product)}
                            className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium transition hover:bg-neutral-100"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:hidden">
              {visibleProducts.map((product) => {
                const imageSrc = resolveImageUrl(
                  product.mainImage || product.image
                );

                return (
                  <div
                    key={product.id}
                    className="rounded-2xl border border-neutral-200 p-4"
                  >
                    <div className="flex gap-3">
                      <div className="h-20 w-16 overflow-hidden rounded-xl bg-neutral-100">
                        {imageSrc ? (
                          <img
                            src={imageSrc}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                            No image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-neutral-900">
                          {product.name}
                        </div>
                        <div className="mt-1 text-sm text-neutral-500">
                          {product.brandName || "-"} • {product.storeName || "-"}
                        </div>
                        <div className="mt-1 text-xs text-neutral-400">
                          {product.categoryName || "-"} •{" "}
                          {getDepartmentLabel(product.department)}
                        </div>
                      </div>

                      <span
                        className={`inline-flex h-fit rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                          product.status
                        )}`}
                      >
                        {product.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <InfoCell
                        label="Price"
                        value={formatMoney(product.basePrice)}
                      />
                      <InfoCell
                        label="Stock"
                        value={String(product.totalStock ?? 0)}
                      />
                      <InfoCell
                        label="Variants"
                        value={String(product.variantCount ?? 0)}
                      />
                      <InfoCell
                        label="Options"
                        value={`${product.sizes?.length || 0} sizes / ${
                          product.colors?.length || 0
                        } colors`}
                      />
                    </div>

                    <div className="mt-4 space-y-3">
                      <select
                        value={product.status}
                        onChange={(e) =>
                          handleProductStatusChange(product.id, e.target.value)
                        }
                        disabled={updatingProductId === product.id}
                        className="w-full rounded-xl border border-neutral-300 px-3 py-3 text-sm outline-none transition focus:border-black disabled:opacity-60"
                      >
                        {productStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => openVariants(product)}
                        className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium transition hover:bg-neutral-100"
                      >
                        Manage Variants
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-5">
              <div className="text-sm text-neutral-500">
                Showing {visibleProducts.length} of {filteredProducts.length}{" "}
                product(s)
              </div>

              {hasMoreProducts ? (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 10)}
                  className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  Show More
                </button>
              ) : filteredProducts.length > 10 ? (
                <button
                  type="button"
                  onClick={() => setVisibleCount(10)}
                  className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  Show Less
                </button>
              ) : null}
            </div>
          </>
        )}
      </section>

      {selectedProduct ? (
        <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-neutral-900">
                Variant Control — {selectedProduct.name}
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Edit SKU, size, color, price, stock, and active state
                accurately.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedProduct(null);
                setVariants([]);
              }}
              className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium transition hover:bg-neutral-100"
            >
              Close
            </button>
          </div>

          {variantsLoading ? (
            <div className="text-sm text-neutral-500">Loading variants...</div>
          ) : variants.length === 0 ? (
            <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
              No variants found for this product
            </div>
          ) : (
            <div className="grid gap-4">
              {variants.map((variant, index) => (
                <div
                  key={variant.id}
                  className="rounded-[24px] border border-neutral-200 p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="font-semibold text-neutral-900">
                      Variant #{index + 1}
                    </div>
                    <div className="text-xs text-neutral-500">
                      ID: {variant.id}
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <Field label="SKU">
                      <input
                        value={variant.sku || ""}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((v) =>
                              v.id === variant.id
                                ? { ...v, sku: e.target.value }
                                : v
                            )
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
                      />
                    </Field>

                    <Field label="Size">
                      <input
                        value={variant.size || ""}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((v) =>
                              v.id === variant.id
                                ? { ...v, size: e.target.value }
                                : v
                            )
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
                      />
                    </Field>

                    <Field label="Color">
                      <input
                        value={variant.color || ""}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((v) =>
                              v.id === variant.id
                                ? { ...v, color: e.target.value }
                                : v
                            )
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
                      />
                    </Field>

                    <Field label="Price">
                      <input
                        type="number"
                        value={variant.price ?? ""}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((v) =>
                              v.id === variant.id
                                ? {
                                    ...v,
                                    price:
                                      e.target.value === ""
                                        ? null
                                        : Number(e.target.value),
                                  }
                                : v
                            )
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
                      />
                    </Field>

                    <Field label="Stock">
                      <input
                        type="number"
                        value={variant.stock}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((v) =>
                              v.id === variant.id
                                ? {
                                    ...v,
                                    stock: Number(e.target.value || 0),
                                  }
                                : v
                            )
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
                      />
                    </Field>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
                      <input
                        type="checkbox"
                        checked={Boolean(variant.isActive)}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((v) =>
                              v.id === variant.id
                                ? {
                                    ...v,
                                    isActive: e.target.checked ? 1 : 0,
                                  }
                                : v
                            )
                          )
                        }
                      />
                      Variant active
                    </label>

                    <button
                      type="button"
                      onClick={() => handleVariantSave(variant)}
                      disabled={updatingVariantId === variant.id}
                      className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                    >
                      {updatingVariantId === variant.id
                        ? "Saving..."
                        : "Save Variant"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}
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
      <div className="mt-1 font-medium text-neutral-900">{value}</div>
    </div>
  );
}

function MetricBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-neutral-50 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 text-sm font-semibold text-neutral-900">{value}</div>
    </div>
  );
}