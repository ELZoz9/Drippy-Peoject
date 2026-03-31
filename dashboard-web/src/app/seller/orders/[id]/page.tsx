"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { SellerOrderDetails, SellerOrderItem } from "@/types/seller";

const statusOptions = [
  "Being Prepared",
  "Ready For Pickup",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;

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

function getStepIndex(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized.includes("cancelled")) return -1;
  if (normalized.includes("delivered")) return 3;
  if (normalized.includes("shipped")) return 2;
  if (normalized.includes("ready for pickup")) return 1;

  return 0;
}

function getOverallStatus(items: SellerOrderItem[]) {
  if (items.length === 0) return "Being Prepared";

  const statuses = items.map((item) => item.status || "");

  if (statuses.every((s) => s === "Cancelled")) return "Cancelled";
  if (statuses.every((s) => s === "Delivered")) return "Delivered";
  if (statuses.some((s) => s === "Shipped" || s === "Delivered")) {
    return "Shipped";
  }
  if (statuses.some((s) => s === "Ready For Pickup")) {
    return "Ready For Pickup";
  }

  return "Being Prepared";
}

function getStatusCount(items: SellerOrderItem[], target: string) {
  return items.filter((item) => (item.status || "").toLowerCase() === target.toLowerCase()).length;
}

export default function SellerOrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [orderId, setOrderId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<SellerOrderDetails | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);

  useEffect(() => {
    async function init() {
      const resolved = await params;
      setOrderId(Number(resolved.id));
    }
    init();
  }, [params]);

  useEffect(() => {
    if (!orderId) return;
    loadOrder(orderId);
  }, [orderId]);

  async function loadOrder(id: number) {
    try {
      setLoading(true);
      const res = await api.get(`/seller/orders/${id}`);
      if (res.data?.success) {
        setOrder(res.data.order);
      }
    } catch (error) {
      console.error("LOAD SELLER ORDER DETAILS ERROR:", error);
      alert("Failed to load order details");
    } finally {
      setLoading(false);
    }
  }

  async function handleItemStatusChange(item: SellerOrderItem, status: string) {
    try {
      setUpdatingItemId(item.id);

      await api.patch(`/seller/orders/items/${item.id}/status`, {
        status,
      });

      if (orderId) {
        await loadOrder(orderId);
      }
    } catch (error: any) {
      console.error("UPDATE ORDER ITEM STATUS ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update item status");
    } finally {
      setUpdatingItemId(null);
    }
  }

  const orderSummary = useMemo(() => {
    if (!order) {
      return {
        totalQty: 0,
        totalAmount: 0,
        overallStatus: "Being Prepared",
      };
    }

    return {
      totalQty: order.items.reduce((sum, item) => sum + Number(item.qty || 0), 0),
      totalAmount: order.items.reduce(
        (sum, item) => sum + Number(item.lineTotal || 0),
        0
      ),
      overallStatus: getOverallStatus(order.items),
    };
  }, [order]);

  const overallStepIndex = useMemo(() => {
    return getStepIndex(orderSummary.overallStatus);
  }, [orderSummary.overallStatus]);

  if (loading) {
    return (
      <div className="text-sm text-neutral-500">Loading order details...</div>
    );
  }

  if (!order) {
    return <div className="text-sm text-red-600">Order not found</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <Link
              href="/seller/orders"
              className="inline-flex items-center rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
            >
              Back to Orders
            </Link>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950">
              Order #{order.orderNumber}
            </h1>

            <p className="mt-2 text-sm text-neutral-500">
              Review customer details, track shipment progress, and update each
              item status accurately.
            </p>

            <div className="mt-3 flex flex-wrap gap-3 text-sm text-neutral-500">
              <span>Placed: {formatDate(order.date)}</span>
              <span>Payment: {order.paymentMethod || "-"}</span>
              <span>City: {order.city || "-"}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span
              className={`inline-flex w-fit rounded-full border px-4 py-2 text-sm font-medium ${getStatusTone(
                orderSummary.overallStatus
              )}`}
            >
              {orderSummary.overallStatus}
            </span>

            <div className="rounded-2xl bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
              Seller total:{" "}
              <span className="font-semibold text-neutral-900">
                {formatMoney(orderSummary.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Order Number" value={order.orderNumber} />
        <SummaryCard title="Items Qty" value={String(orderSummary.totalQty)} />
        <SummaryCard
          title="Seller Total"
          value={formatMoney(orderSummary.totalAmount)}
        />
        <SummaryCard
          title="Overall Status"
          value={orderSummary.overallStatus}
          tone={getStatusTone(orderSummary.overallStatus)}
        />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Order Progress
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Overall fulfillment state based on this seller’s items.
            </p>
          </div>
        </div>

        {overallStepIndex === -1 ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-700">
            This order is cancelled for all seller items.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-4">
            {["Being Prepared", "Ready For Pickup", "Shipped", "Delivered"].map(
              (label, index) => {
                const active = index <= overallStepIndex;

                return (
                  <div
                    key={label}
                    className={`rounded-2xl border px-4 py-4 text-center text-sm font-medium ${
                      active
                        ? "border-black bg-black text-white"
                        : "border-neutral-200 bg-neutral-50 text-neutral-500"
                    }`}
                  >
                    {label}
                  </div>
                );
              }
            )}
          </div>
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-neutral-900">
            Customer & Delivery
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <InfoCard label="Customer" value={order.fullName} />
            <InfoCard label="Phone" value={order.phone} />
            <InfoCard label="City" value={order.city} />
            <InfoCard label="Address" value={order.deliveryAddress} />
            <InfoCard label="Payment Method" value={order.paymentMethod} />
            <InfoCard label="Order Date" value={formatDate(order.date)} />
          </div>

          {order.notes ? (
            <div className="mt-5 rounded-2xl bg-neutral-50 p-4">
              <div className="text-sm font-medium text-neutral-800">Notes</div>
              <div className="mt-2 text-sm text-neutral-600">{order.notes}</div>
            </div>
          ) : null}
        </div>

        <div className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-neutral-900">
            Status Breakdown
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <MiniMetric
              label="Being Prepared"
              value={String(getStatusCount(order.items, "Being Prepared"))}
            />
            <MiniMetric
              label="Ready For Pickup"
              value={String(getStatusCount(order.items, "Ready For Pickup"))}
            />
            <MiniMetric
              label="Shipped"
              value={String(getStatusCount(order.items, "Shipped"))}
            />
            <MiniMetric
              label="Delivered"
              value={String(getStatusCount(order.items, "Delivered"))}
            />
            <MiniMetric
              label="Cancelled"
              value={String(getStatusCount(order.items, "Cancelled"))}
            />
            <MiniMetric label="Items" value={String(order.items.length)} />
          </div>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Order Items
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Update each item separately so shipping and delivery stay accurate.
            </p>
          </div>

          <div className="text-sm text-neutral-500">
            {order.items.length} item(s)
          </div>
        </div>

        <div className="space-y-4">
          {order.items.map((item, index) => {
            const imageSrc = resolveImageUrl(item.image);
            const stepIndex = getStepIndex(item.status);

            return (
              <div
                key={item.id}
                className="rounded-[24px] border border-neutral-200 p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-neutral-900">
                    Item #{index + 1}
                  </div>

                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="flex flex-col gap-5 xl:flex-row">
                  <div className="flex gap-4 xl:w-[420px]">
                    <div className="h-28 w-24 overflow-hidden rounded-2xl bg-neutral-100">
                      {imageSrc ? (
                        <img
                          src={imageSrc}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-semibold text-neutral-900">
                        {item.name}
                      </h3>

                      <div className="mt-3 grid gap-2 text-sm text-neutral-600">
                        <div>
                          Variant:{" "}
                          <span className="font-medium text-neutral-900">
                            {item.variantLabel ||
                              [item.color, item.size]
                                .filter(Boolean)
                                .join(" / ") ||
                              "-"}
                          </span>
                        </div>

                        <div>
                          Qty:{" "}
                          <span className="font-medium text-neutral-900">
                            {item.qty}
                          </span>
                        </div>

                        <div>
                          Unit Price:{" "}
                          <span className="font-medium text-neutral-900">
                            {formatMoney(item.price)}
                          </span>
                        </div>

                        <div>
                          Line Total:{" "}
                          <span className="font-medium text-neutral-900">
                            {formatMoney(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 space-y-5">
                    {item.shipment?.shipmentStatus ? (
                      <div>
                        <div className="mb-3 text-sm font-medium text-neutral-800">
                          Shipment Details
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <InfoSoftCard
                            label="Shipment Status"
                            value={item.shipment.shipmentStatus}
                          />
                          <InfoSoftCard
                            label="Carrier"
                            value={item.shipment.carrierName || "-"}
                          />
                          <InfoSoftCard
                            label="Tracking Number"
                            value={item.shipment.trackingNumber || "-"}
                          />
                          <InfoSoftCard
                            label="Last Update"
                            value={formatDate(
                              item.shipment.lastTrackingUpdateAt || undefined
                            )}
                          />
                        </div>
                      </div>
                    ) : null}

                    <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
                      <div>
                        <div className="mb-3 text-sm font-medium text-neutral-800">
                          Progress
                        </div>

                        {stepIndex === -1 ? (
                          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                            This item has been cancelled.
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                              "Being Prepared",
                              "Ready For Pickup",
                              "Shipped",
                              "Delivered",
                            ].map((label, index) => {
                              const active = index <= stepIndex;

                              return (
                                <div
                                  key={label}
                                  className={`rounded-2xl border px-4 py-3 text-center text-xs font-medium ${
                                    active
                                      ? "border-black bg-black text-white"
                                      : "border-neutral-200 bg-neutral-50 text-neutral-500"
                                  }`}
                                >
                                  {label}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-neutral-700">
                          Update Status
                        </label>
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleItemStatusChange(item, e.target.value)
                          }
                          disabled={updatingItemId === item.id}
                          className="w-full rounded-2xl border border-neutral-300 px-3 py-3 text-sm outline-none transition focus:border-black disabled:opacity-60"
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingItemId === item.id ? (
                          <div className="mt-2 text-xs text-neutral-500">
                            Saving update...
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {order.items.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
              No items found
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  tone,
}: {
  title: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-[24px] border border-neutral-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <p className="text-sm text-neutral-500">{title}</p>
      {tone ? (
        <div className="mt-3">
          <span className={`inline-flex rounded-full border px-3 py-2 text-sm font-medium ${tone}`}>
            {value}
          </span>
        </div>
      ) : (
        <h3 className="mt-3 text-xl font-semibold text-neutral-900">{value}</h3>
      )}
    </div>
  );
}

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-neutral-900">
        {value || "-"}
      </div>
    </div>
  );
}

function InfoSoftCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-neutral-50 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-neutral-900">
        {value || "-"}
      </div>
    </div>
  );
}

function MiniMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-neutral-50 p-4">
      <div className="text-sm text-neutral-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-neutral-900">{value}</div>
    </div>
  );
}