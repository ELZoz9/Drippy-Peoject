"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminPromotion = {
  id: number;
  code: string;
  description?: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  max_uses?: number | null;
  used_count?: number | null;
  min_order_amount?: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  is_active: number | boolean;
  created_by?: number | null;
  created_at?: string | null;
  ownerType?: "admin" | "seller";
  review_status?: string;
  creator?: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  seller?: {
    id?: number | null;
    storeName?: string | null;
    brandName?: string | null;
  } | null;
};

type CreatePromotionForm = {
  code: string;
  description: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  max_uses: string;
  min_order_amount: string;
  valid_from: string;
  valid_to: string;
  is_active: boolean;
};

function formatMoney(value?: number | null) {
  return `${Number(value || 0).toFixed(2)} EGP`;
}

function formatDate(value?: string | null) {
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

function formatDiscount(promotion: AdminPromotion) {
  if (promotion.discount_type === "percentage") {
    return `${Number(promotion.discount_value || 0)}%`;
  }
  return formatMoney(promotion.discount_value || 0);
}

function getReviewStatus(promotion: AdminPromotion) {
  const review = (promotion.review_status || "").toLowerCase();

  if (review === "approved") return "approved";
  if (review === "rejected") return "rejected";

  return Number(promotion.is_active) === 1 ? "approved" : "inactive";
}

function getStatusTone(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized === "approved" || normalized === "active") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "rejected" || normalized === "inactive") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (normalized === "seller") {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  if (normalized === "admin") {
    return "border-purple-200 bg-purple-50 text-purple-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
      {text}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  helper,
}: {
  title: string;
  value: string;
  helper?: string;
}) {
  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-neutral-500">{title}</p>
      <h3 className="mt-3 text-xl font-semibold text-neutral-900">{value}</h3>
      {helper ? <p className="mt-2 text-xs text-neutral-400">{helper}</p> : null}
    </div>
  );
}

export default function AdminPromotionsPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [promotions, setPromotions] = useState<AdminPromotion[]>([]);
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState<CreatePromotionForm>({
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    max_uses: "",
    min_order_amount: "",
    valid_from: "",
    valid_to: "",
    is_active: true,
  });

  async function loadPromotions() {
    try {
      setLoading(true);
      const res = await api.get("/admin/coupons");

      if (res.data?.success) {
        setPromotions(res.data.coupons || []);
      }
    } catch (error) {
      console.error("LOAD ADMIN PROMOTIONS ERROR:", error);
      alert("Failed to load promotions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPromotions();
  }, []);

  const summary = useMemo(() => {
    const total = promotions.length;
    const active = promotions.filter((p) => Number(p.is_active) === 1).length;
    const inactive = promotions.filter((p) => Number(p.is_active) !== 1).length;
    const sellerPromotions = promotions.filter((p) => p.ownerType === "seller").length;
    const adminPromotions = promotions.filter((p) => p.ownerType !== "seller").length;
    const totalUsage = promotions.reduce(
      (sum, p) => sum + Number(p.used_count || 0),
      0
    );

    return {
      total,
      active,
      inactive,
      sellerPromotions,
      adminPromotions,
      totalUsage,
    };
  }, [promotions]);

  const filteredPromotions = useMemo(() => {
    const q = search.trim().toLowerCase();

    return promotions.filter((promotion) => {
      const reviewStatus = getReviewStatus(promotion);

      const matchesSearch =
        !q ||
        promotion.code?.toLowerCase().includes(q) ||
        promotion.description?.toLowerCase().includes(q) ||
        promotion.creator?.name?.toLowerCase().includes(q) ||
        promotion.creator?.email?.toLowerCase().includes(q) ||
        promotion.seller?.storeName?.toLowerCase().includes(q) ||
        promotion.seller?.brandName?.toLowerCase().includes(q);

      const matchesOwner =
        ownerFilter === "all" || (promotion.ownerType || "admin") === ownerFilter;

      const matchesStatus =
        statusFilter === "all" ||
        reviewStatus === statusFilter ||
        (statusFilter === "active" && Number(promotion.is_active) === 1) ||
        (statusFilter === "inactive" && Number(promotion.is_active) !== 1);

      return matchesSearch && matchesOwner && matchesStatus;
    });
  }, [promotions, search, ownerFilter, statusFilter]);

  function updateForm<K extends keyof CreatePromotionForm>(
    key: K,
    value: CreatePromotionForm[K]
  ) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleCreatePromotion(e: React.FormEvent) {
    e.preventDefault();

    try {
      setSubmitting(true);

      await api.post("/admin/coupons", {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value || 0),
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        min_order_amount: form.min_order_amount
          ? Number(form.min_order_amount)
          : null,
        valid_from: form.valid_from || null,
        valid_to: form.valid_to || null,
        is_active: form.is_active,
      });

      setForm({
        code: "",
        description: "",
        discount_type: "percentage",
        discount_value: "",
        max_uses: "",
        min_order_amount: "",
        valid_from: "",
        valid_to: "",
        is_active: true,
      });

      await loadPromotions();
      alert("Promotion created successfully");
    } catch (error: any) {
      console.error("CREATE ADMIN PROMOTION ERROR:", error);
      alert(
        error?.response?.data?.message || "Failed to create platform promotion"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(id: number, review_status: "approved" | "rejected") {
    try {
      setUpdatingId(id);

      await api.patch(`/admin/coupons/${id}/review`, {
        review_status,
      });

      await loadPromotions();
    } catch (error: any) {
      console.error("REVIEW PROMOTION ERROR:", error);
      alert(error?.response?.data?.message || "Failed to review promotion");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleToggleActive(id: number, is_active: boolean | number) {
    try {
      setUpdatingId(id);

      await api.patch(`/admin/coupons/${id}/active`, {
        is_active: Number(is_active) === 1 ? false : true,
      });

      await loadPromotions();
    } catch (error: any) {
      console.error("TOGGLE PROMOTION ACTIVE ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update promotion");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Promotions Management</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Create platform discount codes, review seller promotions, and control
          activation across the marketplace.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <SummaryCard title="Total Promotions" value={String(summary.total)} />
        <SummaryCard title="Active" value={String(summary.active)} />
        <SummaryCard title="Inactive" value={String(summary.inactive)} />
        <SummaryCard title="Seller Promotions" value={String(summary.sellerPromotions)} />
        <SummaryCard title="Platform Promotions" value={String(summary.adminPromotions)} />
        <SummaryCard title="Total Usage" value={String(summary.totalUsage)} helper="Total redemptions" />
      </section>

      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Create Platform Promotion
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Create a marketplace-wide coupon directly from the admin panel.
            </p>
          </div>

          <span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">
            Admin only
          </span>
        </div>

        <form onSubmit={handleCreatePromotion} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Code *">
              <input
                value={form.code}
                onChange={(e) => updateForm("code", e.target.value)}
                placeholder="DRIPPY10"
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm uppercase outline-none focus:border-black"
              />
            </Field>

            <Field label="Discount Type *">
              <select
                value={form.discount_type}
                onChange={(e) =>
                  updateForm(
                    "discount_type",
                    e.target.value as "percentage" | "fixed"
                  )
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </Field>

            <Field label="Discount Value *">
              <input
                value={form.discount_value}
                onChange={(e) => updateForm("discount_value", e.target.value)}
                type="number"
                min="0"
                placeholder={form.discount_type === "percentage" ? "10" : "200"}
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </Field>

            <Field label="Max Uses">
              <input
                value={form.max_uses}
                onChange={(e) => updateForm("max_uses", e.target.value)}
                type="number"
                min="0"
                placeholder="100"
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </Field>

            <Field label="Minimum Order">
              <input
                value={form.min_order_amount}
                onChange={(e) => updateForm("min_order_amount", e.target.value)}
                type="number"
                min="0"
                placeholder="500"
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </Field>

            <Field label="Valid From">
              <input
                value={form.valid_from}
                onChange={(e) => updateForm("valid_from", e.target.value)}
                type="datetime-local"
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </Field>

            <Field label="Valid To">
              <input
                value={form.valid_to}
                onChange={(e) => updateForm("valid_to", e.target.value)}
                type="datetime-local"
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </Field>

            <Field label="Start Status">
              <select
                value={form.is_active ? "active" : "inactive"}
                onChange={(e) => updateForm("is_active", e.target.value === "active")}
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
          </div>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => updateForm("description", e.target.value)}
              rows={3}
              placeholder="Describe the campaign, audience, or promotion purpose..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </Field>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create Promotion"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 xl:grid-cols-[1fr_220px_220px] xl:items-end">
          <Field label="Search">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, description, seller, brand, email..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </Field>

          <Field label="Filter by Owner">
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            >
              <option value="all">All</option>
              <option value="admin">Platform / Admin</option>
              <option value="seller">Seller</option>
            </select>
          </Field>

          <Field label="Filter by Status">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            >
              <option value="all">All</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected / Inactive</option>
              <option value="active">Currently Active</option>
              <option value="inactive">Currently Inactive</option>
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">All Promotions</h2>
          <span className="text-sm text-neutral-500">
            {filteredPromotions.length} item(s)
          </span>
        </div>

        {loading ? (
          <div className="text-sm text-neutral-500">Loading promotions...</div>
        ) : filteredPromotions.length === 0 ? (
          <EmptyState text="No promotions found" />
        ) : (
          <div className="grid gap-4">
            {filteredPromotions.map((promotion) => {
              const reviewStatus = getReviewStatus(promotion);
              const isActive = Number(promotion.is_active) === 1;

              return (
                <div
                  key={promotion.id}
                  className="rounded-3xl border border-neutral-200 p-5 transition hover:border-neutral-300"
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-semibold text-neutral-900">
                          {promotion.code}
                        </h3>

                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            promotion.ownerType || "admin"
                          )}`}
                        >
                          {promotion.ownerType === "seller" ? "Seller" : "Platform"}
                        </span>

                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            reviewStatus
                          )}`}
                        >
                          {reviewStatus}
                        </span>

                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            isActive ? "active" : "inactive"
                          )}`}
                        >
                          {isActive ? "active" : "inactive"}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-neutral-500">
                        {promotion.description || "No description"}
                      </p>

                      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <InfoBox label="Discount" value={formatDiscount(promotion)} />
                        <InfoBox
                          label="Minimum Order"
                          value={
                            promotion.min_order_amount !== null &&
                            promotion.min_order_amount !== undefined
                              ? formatMoney(promotion.min_order_amount)
                              : "-"
                          }
                        />
                        <InfoBox
                          label="Usage"
                          value={`${Number(promotion.used_count || 0)}${
                            promotion.max_uses ? ` / ${promotion.max_uses}` : ""
                          }`}
                        />
                        <InfoBox
                          label="Created"
                          value={formatDate(promotion.created_at)}
                        />
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <OwnerBox promotion={promotion} />
                        <ValidityBox promotion={promotion} />
                      </div>
                    </div>

                    <div className="xl:w-[260px]">
                      <div className="rounded-2xl bg-neutral-50 p-4">
                        <div className="text-sm font-semibold text-neutral-900">
                          Actions
                        </div>

                        <div className="mt-4 grid gap-3">
                          <button
                            type="button"
                            disabled={updatingId === promotion.id}
                            onClick={() => handleReview(promotion.id, "approved")}
                            className="rounded-2xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-medium text-green-700 transition hover:bg-green-100 disabled:opacity-60"
                          >
                            Approve
                          </button>

                          <button
                            type="button"
                            disabled={updatingId === promotion.id}
                            onClick={() => handleReview(promotion.id, "rejected")}
                            className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                          >
                            Reject
                          </button>

                          <button
                            type="button"
                            disabled={updatingId === promotion.id}
                            onClick={() =>
                              handleToggleActive(promotion.id, promotion.is_active)
                            }
                            className="rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-60"
                          >
                            {isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>

                        <div className="mt-4 text-xs text-neutral-400">
                          Promotion ID: #{promotion.id}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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
    <div>
      <label className="mb-2 block text-sm font-medium text-neutral-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function InfoBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 font-medium text-neutral-900">{value}</div>
    </div>
  );
}

function OwnerBox({ promotion }: { promotion: AdminPromotion }) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4">
      <div className="text-xs text-neutral-500">Owner</div>

      {promotion.ownerType === "seller" ? (
        <div className="mt-2 space-y-1">
          <div className="font-medium text-neutral-900">
            {promotion.seller?.storeName || "Seller store"}
          </div>
          <div className="text-sm text-neutral-500">
            {promotion.seller?.brandName || "No brand"}
          </div>
          <div className="text-sm text-neutral-500">
            {promotion.creator?.name || "-"}
          </div>
          <div className="text-sm text-neutral-400">
            {promotion.creator?.email || "-"}
          </div>
        </div>
      ) : (
        <div className="mt-2 space-y-1">
          <div className="font-medium text-neutral-900">
            {promotion.creator?.name || "Admin"}
          </div>
          <div className="text-sm text-neutral-500">
            {promotion.creator?.role || "admin"}
          </div>
          <div className="text-sm text-neutral-400">
            {promotion.creator?.email || "-"}
          </div>
        </div>
      )}
    </div>
  );
}

function ValidityBox({ promotion }: { promotion: AdminPromotion }) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4">
      <div className="text-xs text-neutral-500">Validity Window</div>

      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div>
          <div className="text-xs text-neutral-400">From</div>
          <div className="mt-1 font-medium text-neutral-900">
            {formatDate(promotion.valid_from)}
          </div>
        </div>

        <div>
          <div className="text-xs text-neutral-400">To</div>
          <div className="mt-1 font-medium text-neutral-900">
            {formatDate(promotion.valid_to)}
          </div>
        </div>
      </div>
    </div>
  );
}