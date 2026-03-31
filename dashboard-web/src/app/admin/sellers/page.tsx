"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminSeller = {
  id: number;
  userId: number;
  storeName: string;
  description?: string | null;
  logoUrl?: string | null;
  phone?: string | null;
  status: string;
  createdAt?: string;
  fullName?: string;
  email?: string;
  userStatus?: string;
  brand?: {
    id: number;
    name: string;
  } | null;
  complianceStatus?: string | null;
  openDisputes?: number | null;
  productsCount?: number | null;
  inStockProducts?: number | null;
  outOfStockProducts?: number | null;
};

const statusOptions = ["pending", "approved", "blocked", "rejected"] as const;
const DEFAULT_VISIBLE_COUNT = 10;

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

  if (normalized === "blocked" || normalized === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getComplianceTone(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized === "good" || normalized === "compliant") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "warning" || normalized === "review" || normalized === "under review") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (normalized === "risk" || normalized === "blocked" || normalized === "restricted") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-neutral-200 bg-neutral-100 text-neutral-600";
}

function inferComplianceStatus(seller: AdminSeller) {
  if (seller.complianceStatus) return seller.complianceStatus;

  if (seller.status === "approved") return "Compliant";
  if (seller.status === "pending") return "Under Review";
  if (seller.status === "blocked" || seller.status === "rejected") {
    return "Restricted";
  }

  return "Unknown";
}

function inferOpenDisputes(seller: AdminSeller) {
  if (typeof seller.openDisputes === "number") return seller.openDisputes;
  return 0;
}

function inferProductsCount(seller: AdminSeller) {
  if (typeof seller.productsCount === "number") return seller.productsCount;
  return 0;
}

function inferInStockCount(seller: AdminSeller) {
  if (typeof seller.inStockProducts === "number") return seller.inStockProducts;
  return 0;
}

function inferOutOfStockCount(seller: AdminSeller) {
  if (typeof seller.outOfStockProducts === "number") return seller.outOfStockProducts;
  return 0;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function buildDerivedSellerValues(fullName: string) {
  const cleanName = fullName.trim();
  const fallback = "Seller";

  const baseName = cleanName || fallback;
  const storeName = cleanName ? `${cleanName} Store` : "Seller Store";
  const brandName = cleanName || fallback;
  const brandSlug = slugify(brandName || fallback);

  return {
    storeName,
    brandName,
    brandSlug,
  };
}

function resolveImageUrl(url?: string | null) {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  if (url.startsWith("/")) {
    return `http://localhost:5000${url}`;
  }

  return `http://localhost:5000/${url}`;
}


export default function AdminSellersPage() {
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAllSellers, setShowAllSellers] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    description: "",
    logo_url: "",
  });

  async function loadSellers() {
    try {
      setLoading(true);
      const res = await api.get("/admin/sellers");

      if (res.data?.success) {
        setSellers(res.data.sellers || []);
      }
    } catch (error) {
      console.error("LOAD ADMIN SELLERS ERROR:", error);
      alert("Failed to load sellers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSellers();
  }, []);

  useEffect(() => {
    setShowAllSellers(false);
  }, [search, statusFilter]);

  async function handleStatusChange(sellerId: number, status: string) {
    try {
      setUpdatingId(sellerId);

      await api.patch(`/admin/sellers/${sellerId}/status`, {
        status,
      });

      await loadSellers();
    } catch (error: any) {
      console.error("UPDATE SELLER STATUS ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update seller status");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleUploadLogo(file: File) {
    try {
      setUploadingLogo(true);

      const formData = new FormData();
      formData.append("image", file);

      const res = await api.post("/admin/sellers/upload-logo", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.success) {
        setForm((prev) => ({
          ...prev,
          logo_url: res.data.logoUrl || "",
        }));
      } else {
        alert("Failed to upload seller logo");
      }
    } catch (error: any) {
      console.error("UPLOAD SELLER LOGO ERROR:", error);
      alert(error?.response?.data?.message || "Failed to upload seller logo");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleCreateSeller() {
    if (
      !form.full_name.trim() ||
      !form.email.trim() ||
      !form.password.trim() ||
      !form.phone.trim()
    ) {
      alert("Please fill all required seller fields");
      return;
    }

    const derived = buildDerivedSellerValues(form.full_name);

    try {
      setCreating(true);

      await api.post("/admin/sellers", {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        store_name: derived.storeName,
        description: form.description.trim() || null,
        logo_url: form.logo_url.trim() || null,
        brand_name: derived.brandName,
        brand_slug: derived.brandSlug || null,
      });

      setForm({
        full_name: "",
        email: "",
        password: "",
        phone: "",
        description: "",
        logo_url: "",
      });

      await loadSellers();
      alert("Seller added successfully");
    } catch (error: any) {
      console.error("CREATE SELLER ERROR:", error);
      alert(error?.response?.data?.message || "Failed to add seller");
    } finally {
      setCreating(false);
    }
  }

  const filteredSellers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return sellers.filter((seller) => {
      const matchesSearch =
        !q ||
        seller.storeName?.toLowerCase().includes(q) ||
        seller.fullName?.toLowerCase().includes(q) ||
        seller.email?.toLowerCase().includes(q) ||
        seller.phone?.toLowerCase().includes(q) ||
        seller.brand?.name?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || seller.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [sellers, search, statusFilter]);

  const visibleSellers = useMemo(() => {
    if (showAllSellers) return filteredSellers;
    return filteredSellers.slice(0, DEFAULT_VISIBLE_COUNT);
  }, [filteredSellers, showAllSellers]);

  const summary = useMemo(() => {
    return {
      total: sellers.length,
      pending: sellers.filter((s) => s.status === "pending").length,
      approved: sellers.filter((s) => s.status === "approved").length,
      blocked: sellers.filter(
        (s) => s.status === "blocked" || s.status === "rejected"
      ).length,
      disputes: sellers.reduce((sum, s) => sum + inferOpenDisputes(s), 0),
      compliant: sellers.filter(
        (s) => inferComplianceStatus(s).toLowerCase() === "compliant"
      ).length,
      totalProducts: sellers.reduce((sum, s) => sum + inferProductsCount(s), 0),
    };
  }, [sellers]);

  const derivedPreview = useMemo(() => {
    return buildDerivedSellerValues(form.full_name);
  }, [form.full_name]);

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
          Seller Management
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Create seller accounts, approve or restrict access, and monitor brand and stock performance.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <SummaryCard title="Total Sellers" value={String(summary.total)} />
        <SummaryCard title="Pending Sellers" value={String(summary.pending)} />
        <SummaryCard title="Approved Sellers" value={String(summary.approved)} />
        <SummaryCard title="Blocked / Rejected" value={String(summary.blocked)} />
        <SummaryCard title="Compliant Sellers" value={String(summary.compliant)} />
        <SummaryCard title="Total Products" value={String(summary.totalProducts)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">Add Seller</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Store name, brand name, and brand slug are generated automatically from the seller name. upload a clean brand logo and a short description to help identify the seller and their products in the dashboard and mobile app.
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
            <div>
              <span className="font-medium text-neutral-900">Store:</span>{" "}
              {derivedPreview.storeName}
            </div>
            <div className="mt-1">
              <span className="font-medium text-neutral-900">Brand:</span>{" "}
              {derivedPreview.brandName}
            </div>
            <div className="mt-1">
              <span className="font-medium text-neutral-900">Slug:</span>{" "}
              {derivedPreview.brandSlug || "-"}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Full Name *">
            <input
              value={form.full_name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, full_name: e.target.value }))
              }
              placeholder="Enter seller full name"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Email *">
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="Enter seller email"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Password *">
            <input
              type="text"
              value={form.password}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder="Enter Password"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Phone *">
            <input
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder="Enter phone number with country code, e.g. +1234567890"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </Field>

          <div className="md:col-span-2 xl:col-span-4">
            <Field label="Brand Logo">
              <div className="flex flex-col gap-4 rounded-[24px] border border-neutral-200 bg-neutral-50 p-4 md:flex-row md:items-center">
                <div className="h-20 w-20 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                  {form.logo_url ? (
                    <img
                      src={resolveImageUrl(form.logo_url)}
                      alt="Brand logo preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                      No logo
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="seller-logo-upload"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleUploadLogo(file);
                      }
                    }}
                  />

                  <div className="flex flex-wrap gap-3">
                    <label
                      htmlFor="seller-logo-upload"
                      className="cursor-pointer rounded-2xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                    >
                      {uploadingLogo ? "Uploading..." : "Choose Logo"}
                    </label>

                    {form.logo_url ? (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, logo_url: "" }))
                        }
                        className="rounded-2xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>

                  <p className="mt-2 text-xs text-neutral-500">
                    This logo can be used later in the Flutter brands screen as the brand icon.
                  </p>
                </div>
              </div>
            </Field>
          </div>

          <div className="md:col-span-2 xl:col-span-4">
            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Describe the seller, their products, or any other relevant information. This is optional and can be left blank."
                rows={3}
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
              />
            </Field>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleCreateSeller}
            disabled={creating || uploadingLogo}
            className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {creating ? "Adding..." : "Add Seller"}
          </button>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">All Sellers</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Search by seller, store, brand, email, or phone and review stock health quickly.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            {filteredSellers.length} item(s)
          </span>
        </div>

        <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700">
              Search
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by store, seller, email, phone, brand..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700">
              Filter by Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black lg:w-56"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="blocked">Blocked</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-sm text-neutral-500">Loading sellers...</div>
        ) : filteredSellers.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
            No sellers found
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-3 py-3">Brand / Store</th>
                    <th className="px-3 py-3">Seller</th>
                    <th className="px-3 py-3">Phone</th>
                    <th className="px-3 py-3">Inventory</th>
                    <th className="px-3 py-3">Joined</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Compliance</th>
                    <th className="px-3 py-3">Disputes</th>
                    <th className="px-3 py-3">Quick Actions</th>
                    <th className="px-3 py-3">Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSellers.map((seller) => {
                    const complianceLabel = inferComplianceStatus(seller);
                    const disputesCount = inferOpenDisputes(seller);
                    const productsCount = inferProductsCount(seller);
                    const inStockCount = inferInStockCount(seller);
                    const outOfStockCount = inferOutOfStockCount(seller);

                    return (
                      <tr
                        key={seller.id}
                        className="border-b border-neutral-100 text-sm"
                      >
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-14 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50">
                              {seller.logoUrl ? (
                                <img
                                  src={resolveImageUrl(seller.logoUrl)}
                                  alt={seller.brand?.name || seller.storeName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                                  No logo
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="font-semibold text-neutral-900">
                                {seller.brand?.name || seller.storeName}
                              </div>
                              <div className="mt-1 text-xs text-neutral-500">
                                {seller.storeName}
                              </div>
                              <div className="mt-1 text-xs text-neutral-400">
                                {productsCount} product(s)
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <div>{seller.fullName || "-"}</div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {seller.email || "-"}
                          </div>
                        </td>

                        <td className="px-3 py-4">{seller.phone || "-"}</td>

                        <td className="px-3 py-4">
                          <div className="space-y-1">
                            <div className="text-neutral-900">
                              {productsCount} total
                            </div>
                            <div className="text-xs text-green-600">
                              {inStockCount} in stock
                            </div>
                            <div className="text-xs text-red-500">
                              {outOfStockCount} out of stock
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-4">{formatDate(seller.createdAt)}</td>

                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                              seller.status
                            )}`}
                          >
                            {seller.status}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getComplianceTone(
                              complianceLabel
                            )}`}
                          >
                            {complianceLabel}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <span className="inline-flex rounded-full border border-neutral-200 bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700">
                            {disputesCount} Open
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={
                                updatingId === seller.id ||
                                seller.status === "approved"
                              }
                              onClick={() =>
                                handleStatusChange(seller.id, "approved")
                              }
                              className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-700 transition disabled:opacity-50"
                            >
                              Verify
                            </button>

                            <button
                              type="button"
                              disabled={
                                updatingId === seller.id ||
                                seller.status === "blocked"
                              }
                              onClick={() =>
                                handleStatusChange(seller.id, "blocked")
                              }
                              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 transition disabled:opacity-50"
                            >
                              Block / Ban
                            </button>
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <select
                            value={seller.status}
                            onChange={(e) =>
                              handleStatusChange(seller.id, e.target.value)
                            }
                            disabled={updatingId === seller.id}
                            className="rounded-2xl border border-neutral-300 px-3 py-2 text-sm outline-none transition focus:border-black disabled:opacity-60"
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:hidden">
              {visibleSellers.map((seller) => {
                const complianceLabel = inferComplianceStatus(seller);
                const disputesCount = inferOpenDisputes(seller);
                const productsCount = inferProductsCount(seller);
                const inStockCount = inferInStockCount(seller);
                const outOfStockCount = inferOutOfStockCount(seller);

                return (
                  <div
                    key={seller.id}
                    className="rounded-[24px] border border-neutral-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50">
                          {seller.logoUrl ? (
                            <img
                              src={seller.logoUrl}
                              alt={seller.brand?.name || seller.storeName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                              No logo
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="font-semibold text-neutral-900">
                            {seller.brand?.name || seller.storeName}
                          </div>
                          <div className="mt-1 text-sm text-neutral-500">
                            {seller.fullName || "-"}
                          </div>
                          <div className="mt-1 text-xs text-neutral-400">
                            {seller.email || "-"}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                          seller.status
                        )}`}
                      >
                        {seller.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <InfoCell label="Store" value={seller.storeName || "-"} />
                      <InfoCell label="Phone" value={seller.phone || "-"} />
                      <InfoCell label="Joined" value={formatDate(seller.createdAt)} />
                      <InfoCell label="Compliance" value={complianceLabel} />
                      <InfoCell label="Products" value={String(productsCount)} />
                      <InfoCell label="Disputes" value={String(disputesCount)} />
                      <InfoCell label="In Stock" value={String(inStockCount)} />
                      <InfoCell label="Out of Stock" value={String(outOfStockCount)} />
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        disabled={
                          updatingId === seller.id || seller.status === "approved"
                        }
                        onClick={() => handleStatusChange(seller.id, "approved")}
                        className="flex-1 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700 disabled:opacity-50"
                      >
                        Verify
                      </button>

                      <button
                        type="button"
                        disabled={
                          updatingId === seller.id || seller.status === "blocked"
                        }
                        onClick={() => handleStatusChange(seller.id, "blocked")}
                        className="flex-1 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 disabled:opacity-50"
                      >
                        Block / Ban
                      </button>
                    </div>

                    <div className="mt-4">
                      <select
                        value={seller.status}
                        onChange={(e) =>
                          handleStatusChange(seller.id, e.target.value)
                        }
                        disabled={updatingId === seller.id}
                        className="w-full rounded-xl border border-neutral-300 px-3 py-3 text-sm outline-none focus:border-black disabled:opacity-60"
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredSellers.length > DEFAULT_VISIBLE_COUNT ? (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllSellers((prev) => !prev)}
                  className="rounded-2xl border border-neutral-300 bg-white px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  {showAllSellers
                    ? "Show less"
                    : `Show all (${filteredSellers.length})`}
                </button>
              </div>
            ) : null}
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
      <div className="mt-1 font-medium text-neutral-900">{value}</div>
    </div>
  );
}