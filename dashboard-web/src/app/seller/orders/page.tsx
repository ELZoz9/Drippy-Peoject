"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { SellerOrder } from "@/types/seller";

type StatusFilter = "all" | "open" | "shipped" | "delivered" | "cancelled";

const PAGE_SIZE = 10;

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

  if (normalized.includes("delivered")) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized.includes("shipped")) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  if (normalized.includes("cancelled")) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function matchesFilter(order: SellerOrder, filter: StatusFilter) {
  const status = (order.status || "").toLowerCase();

  if (filter === "all") return true;
  if (filter === "cancelled") return status.includes("cancelled");
  if (filter === "delivered") return status.includes("delivered");
  if (filter === "shipped") return status.includes("shipped");
  if (filter === "open") {
    return (
      status.includes("being prepared") ||
      status.includes("pending payment") ||
      status.includes("ready for pickup") ||
      status.includes("processing") ||
      status.includes("confirmed")
    );
  }

  return true;
}

function getNormalizedStatus(order: SellerOrder) {
  const status = (order.status || "").toLowerCase();

  if (status.includes("cancelled")) return "Cancelled";
  if (status.includes("delivered")) return "Delivered";
  if (status.includes("shipped")) return "Shipped";
  return "Open";
}

export default function SellerOrdersPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function loadOrders() {
      try {
        const res = await api.get("/seller/orders");
        if (res.data?.success) {
          setOrders(res.data.orders || []);
        }
      } catch (error) {
        console.error("SELLER ORDERS LOAD ERROR:", error);
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    return orders.filter((order) => {
      const searchMatch =
        !q ||
        order.orderNumber?.toLowerCase().includes(q) ||
        order.fullName?.toLowerCase().includes(q) ||
        order.city?.toLowerCase().includes(q) ||
        order.phone?.toLowerCase().includes(q) ||
        order.paymentMethod?.toLowerCase().includes(q) ||
        order.deliveryAddress?.toLowerCase().includes(q);

      return searchMatch && matchesFilter(order, statusFilter);
    });
  }, [orders, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const summary = useMemo(() => {
    const totalOrders = orders.length;
    const openOrders = orders.filter((o) => matchesFilter(o, "open")).length;
    const shippedOrders = orders.filter((o) => matchesFilter(o, "shipped")).length;
    const deliveredOrders = orders.filter((o) =>
      matchesFilter(o, "delivered")
    ).length;

    const totalRevenue = orders
      .filter((o) => {
        const status = (o.status || "").toLowerCase();
        return status.includes("delivered");
      })
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    return {
      totalOrders,
      openOrders,
      shippedOrders,
      deliveredOrders,
      totalRevenue,
    };
  }, [orders]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, page]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  if (loading) {
    return <div className="text-sm text-neutral-500">Loading orders...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
              Seller Orders
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              Track orders, review customer details, and manage fulfillment with
              a cleaner daily workflow.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:w-[560px]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order number, customer, city, phone..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black sm:col-span-2"
            />

            <div className="flex flex-wrap gap-2 sm:col-span-2">
              {(
                [
                  ["all", "All"],
                  ["open", "Open"],
                  ["shipped", "Shipped"],
                  ["delivered", "Delivered"],
                  ["cancelled", "Cancelled"],
                ] as [StatusFilter, string][]
              ).map(([value, label]) => {
                const active = statusFilter === value;

                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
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
        <SummaryCard title="Total Orders" value={String(summary.totalOrders)} />
        <SummaryCard title="Open Orders" value={String(summary.openOrders)} />
        <SummaryCard title="Shipped Orders" value={String(summary.shippedOrders)} />
        <SummaryCard title="Delivered Revenue" value={formatMoney(summary.totalRevenue)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Orders List
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Clear order list with search, filtering, and pagination for large volumes.
            </p>
          </div>

          <div className="text-sm text-neutral-500">
            {filteredOrders.length} order(s)
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-10 text-center text-sm text-neutral-500">
            No seller orders found
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-neutral-100 text-sm align-top"
                    >
                      <td className="px-4 py-4">
                        <div className="font-semibold text-neutral-900">
                          {order.orderNumber}
                        </div>
                        <div className="mt-1 text-xs text-neutral-500">
                          {getNormalizedStatus(order)}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="font-medium text-neutral-900">
                          {order.fullName}
                        </div>
                        <div className="mt-1 text-xs text-neutral-500">
                          {order.phone || "-"}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-neutral-700">
                        {formatDate(order.date)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="font-medium text-neutral-900">
                          {order.city || "-"}
                        </div>
                        <div className="mt-1 max-w-[220px] truncate text-xs text-neutral-500">
                          {order.deliveryAddress || "-"}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-neutral-700">
                        {order.paymentMethod || "-"}
                      </td>

                      <td className="px-4 py-4 text-neutral-700">
                        {order.itemsCount ?? 0}
                      </td>

                      <td className="px-4 py-4 font-semibold text-neutral-900">
                        {formatMoney(order.total)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <Link
                          href={`/seller/orders/${order.id}`}
                          className="inline-flex rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium transition hover:bg-neutral-100"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:hidden">
              {paginatedOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-neutral-900">
                        {order.orderNumber}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-600">
                        {order.fullName || "-"}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {order.phone || "-"}
                      </p>
                    </div>

                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <InfoCell label="Date" value={formatDate(order.date)} />
                    <InfoCell label="Payment" value={order.paymentMethod || "-"} />
                    <InfoCell label="Items" value={String(order.itemsCount ?? 0)} />
                    <InfoCell label="Total" value={formatMoney(order.total)} />
                    <InfoCell label="City" value={order.city || "-"} />
                    <InfoCell label="Address" value={order.deliveryAddress || "-"} />
                  </div>

                  <div className="mt-4">
                    <Link
                      href={`/seller/orders/${order.id}`}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium transition hover:bg-neutral-100"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-neutral-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-neutral-500">
                Showing {(page - 1) * PAGE_SIZE + 1} to{" "}
                {Math.min(page * PAGE_SIZE, filteredOrders.length)} of{" "}
                {filteredOrders.length} order(s)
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
          </>
        )}
      </section>
    </div>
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
      <div className="mt-1 font-medium text-neutral-900">{value || "-"}</div>
    </div>
  );
}