"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { SellerCoupon } from "@/types/seller";

type PromotionFilter = "all" | "active" | "pending";

const ITEMS_PER_PAGE = 10;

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

function getDiscountLabel(coupon: SellerCoupon) {
  if (coupon.discount_type === "percentage") {
    return `${Number(coupon.discount_value || 0).toFixed(2)}%`;
  }

  return formatMoney(coupon.discount_value || 0);
}

function getApprovalTone(coupon: SellerCoupon) {
  return Boolean(coupon.is_active)
    ? "border-green-200 bg-green-50 text-green-700"
    : "border-amber-200 bg-amber-50 text-amber-700";
}

function getLiveStatusTone(coupon: SellerCoupon) {
  return Boolean(coupon.is_active)
    ? "border-green-200 bg-green-50 text-green-700"
    : "border-neutral-200 bg-neutral-100 text-neutral-600";
}

export default function SellerPromotionsPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [coupons, setCoupons] = useState<SellerCoupon[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PromotionFilter>("all");
  const [page, setPage] = useState(1);

  const [form, setForm] = useState({
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    max_uses: "",
    min_order_amount: "",
    valid_from: "",
    valid_to: "",
  });

  async function loadCoupons() {
    try {
      setLoading(true);
      const res = await api.get("/seller/coupons");

      if (res.data?.success) {
        setCoupons(res.data.coupons || []);
      }
    } catch (error) {
      console.error("LOAD SELLER COUPONS ERROR:", error);
      alert("Failed to load promotions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCoupons();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  async function handleCreateCoupon() {
    if (!form.code.trim() || !form.discount_value.trim()) {
      alert("Code and discount value are required");
      return;
    }

    if (
      form.valid_from &&
      form.valid_to &&
      new Date(form.valid_to).getTime() < new Date(form.valid_from).getTime()
    ) {
      alert("Valid To must be after Valid From");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/seller/coupons", {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        min_order_amount: form.min_order_amount
          ? Number(form.min_order_amount)
          : null,
        valid_from: form.valid_from || null,
        valid_to: form.valid_to || null,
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
      });

      await loadCoupons();
      alert("Promotion submitted for admin approval");
    } catch (error: any) {
      console.error("CREATE SELLER COUPON ERROR:", error);
      alert(error?.response?.data?.message || "Failed to create promotion");
    } finally {
      setSubmitting(false);
    }
  }

  const summary = useMemo(() => {
    return {
      total: coupons.length,
      active: coupons.filter((c) => Boolean(c.is_active)).length,
      pending: coupons.filter((c) => !Boolean(c.is_active)).length,
      totalUses: coupons.reduce((sum, c) => sum + Number(c.used_count || 0), 0),
    };
  }, [coupons]);

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();

    return coupons.filter((coupon) => {
      const matchesSearch =
        !q ||
        (coupon.code || "").toLowerCase().includes(q) ||
        (coupon.description || "").toLowerCase().includes(q) ||
        (coupon.discount_type || "").toLowerCase().includes(q);

      const matchesFilter =
        filter === "all" ||
        (filter === "active" && Boolean(coupon.is_active)) ||
        (filter === "pending" && !Boolean(coupon.is_active));

      return matchesSearch && matchesFilter;
    });
  }, [coupons, search, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCoupons.length / ITEMS_PER_PAGE)
  );

  const paginatedCoupons = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredCoupons.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCoupons, page]);

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
          Promotions Management
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Create discount codes for launches, campaigns, and seasonal offers.
          New promotions remain pending until admin approval.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Total Promotions" value={String(summary.total)} />
        <SummaryCard title="Active Promotions" value={String(summary.active)} />
        <SummaryCard title="Pending Approval" value={String(summary.pending)} />
        <SummaryCard title="Total Uses" value={String(summary.totalUses)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-neutral-900">
            Create New Promotion
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Submit a coupon for review with discount rules, usage limits, and
            validity period.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Coupon Code">
            <input
              value={form.code}
              onChange={(e) =>
                setForm((s) => ({
                  ...s,
                  code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                }))
              }
              placeholder="ENTER CODE"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Discount Type">
            <select
              value={form.discount_type}
              onChange={(e) =>
                setForm((s) => ({ ...s, discount_type: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </Field>

          <Field
            label={
              form.discount_type === "percentage"
                ? "Discount Value (%)"
                : "Discount Value (EGP)"
            }
          >
            <input
              type="number"
              value={form.discount_value}
              onChange={(e) =>
                setForm((s) => ({ ...s, discount_value: e.target.value }))
              }
              placeholder={form.discount_type === "percentage" ? "10" : "100"}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Max Uses">
            <input
              type="number"
              value={form.max_uses}
              onChange={(e) =>
                setForm((s) => ({ ...s, max_uses: e.target.value }))
              }
              placeholder="Optional"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Minimum Order Amount">
            <input
              type="number"
              value={form.min_order_amount}
              onChange={(e) =>
                setForm((s) => ({ ...s, min_order_amount: e.target.value }))
              }
              placeholder="Optional"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Valid From">
            <input
              type="datetime-local"
              value={form.valid_from}
              onChange={(e) =>
                setForm((s) => ({ ...s, valid_from: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Valid To">
            <input
              type="datetime-local"
              value={form.valid_to}
              onChange={(e) =>
                setForm((s) => ({ ...s, valid_to: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Description">
            <input
              value={form.description}
              onChange={(e) =>
                setForm((s) => ({ ...s, description: e.target.value }))
              }
              placeholder="Example: Summer launch offer"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleCreateCoupon}
            disabled={submitting}
            className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Promotion"}
          </button>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              All Promotions
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Search and review approved or pending coupon requests.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            {filteredCoupons.length} item(s)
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
              placeholder="Search by code, description, or type..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["pending", "Pending"],
              ] as [PromotionFilter, string][]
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

        {loading ? (
          <div className="text-sm text-neutral-500">Loading promotions...</div>
        ) : filteredCoupons.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
            No promotions found
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-3 py-3">Code</th>
                    <th className="px-3 py-3">Discount</th>
                    <th className="px-3 py-3">Description</th>
                    <th className="px-3 py-3">Used</th>
                    <th className="px-3 py-3">Minimum Order</th>
                    <th className="px-3 py-3">Valid Period</th>
                    <th className="px-3 py-3">Approval</th>
                    <th className="px-3 py-3">Live Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCoupons.map((coupon) => (
                    <tr
                      key={coupon.id}
                      className="border-b border-neutral-100 text-sm"
                    >
                      <td className="px-3 py-4 font-semibold text-neutral-900">
                        {coupon.code}
                      </td>
                      <td className="px-3 py-4">
                        {getDiscountLabel(coupon)}
                      </td>
                      <td className="px-3 py-4 text-neutral-700">
                        {coupon.description || "-"}
                      </td>
                      <td className="px-3 py-4">
                        {Number(coupon.used_count || 0)}
                        {coupon.max_uses ? ` / ${coupon.max_uses}` : ""}
                      </td>
                      <td className="px-3 py-4">
                        {coupon.min_order_amount
                          ? formatMoney(coupon.min_order_amount)
                          : "-"}
                      </td>
                      <td className="px-3 py-4">
                        <div>{formatDate(coupon.valid_from)}</div>
                        <div className="text-xs text-neutral-400">
                          to {formatDate(coupon.valid_to)}
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getApprovalTone(
                            coupon
                          )}`}
                        >
                          {Boolean(coupon.is_active)
                            ? "Approved"
                            : "Pending Approval"}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getLiveStatusTone(
                            coupon
                          )}`}
                        >
                          {Boolean(coupon.is_active) ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:hidden">
              {paginatedCoupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-neutral-900">
                        {coupon.code}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {getDiscountLabel(coupon)}
                      </div>
                    </div>

                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getLiveStatusTone(
                        coupon
                      )}`}
                    >
                      {Boolean(coupon.is_active) ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <InfoBox
                      label="Description"
                      value={coupon.description || "-"}
                    />
                    <InfoBox
                      label="Used"
                      value={`${Number(coupon.used_count || 0)}${
                        coupon.max_uses ? ` / ${coupon.max_uses}` : ""
                      }`}
                    />
                    <InfoBox
                      label="Minimum Order"
                      value={
                        coupon.min_order_amount
                          ? formatMoney(coupon.min_order_amount)
                          : "-"
                      }
                    />
                    <InfoBox
                      label="Approval"
                      value={
                        Boolean(coupon.is_active)
                          ? "Approved"
                          : "Pending Approval"
                      }
                    />
                    <InfoBox
                      label="Valid From"
                      value={formatDate(coupon.valid_from)}
                    />
                    <InfoBox
                      label="Valid To"
                      value={formatDate(coupon.valid_to)}
                    />
                  </div>
                </div>
              ))}
            </div>

            {filteredCoupons.length > ITEMS_PER_PAGE ? (
              <div className="mt-6 flex flex-col gap-3 border-t border-neutral-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-neutral-500">
                  Showing {(page - 1) * ITEMS_PER_PAGE + 1}-
                  {Math.min(page * ITEMS_PER_PAGE, filteredCoupons.length)} of{" "}
                  {filteredCoupons.length}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={page === 1}
                    className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                  >
                    Previous
                  </button>

                  <span className="text-sm text-neutral-600">
                    Page {page} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={page === totalPages}
                    className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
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

function InfoBox({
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