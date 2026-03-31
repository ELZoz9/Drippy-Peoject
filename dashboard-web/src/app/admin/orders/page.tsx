"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminOrderItem = {
  id: number;
  orderId?: number | null;
  productId?: number | null;
  name: string;
  image?: string | null;
  price: number;
  qty: number;
  size?: string | null;
  color?: string | null;
  lineTotal: number;
  status: string;
  sellerId?: number | null;
  storeName?: string | null;
  variantId?: number | null;
  variantLabel?: string | null;
  shipment?: {
    shippingProvider?: string | null;
    shippingCompany?: string | null;
    trackingNumber?: string | null;
    readyForPickupAt?: string | null;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    cancelledAt?: string | null;
    cancellationReason?: string | null;
  } | null;
};

type AdminOrder = {
  id: number;
  orderNumber: string;
  fullName: string;
  phone?: string | null;
  city?: string | null;
  deliveryAddress?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  status: string;
  total: number;
  grandTotal?: number;
  itemsCount: number;
  sellersCount?: number;
  createdAt: string;
  updatedAt?: string | null;
  items?: AdminOrderItem[];
};

type OrdersStats = {
  totalOrders: number;
  openOrders: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  totalSales: number;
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

function getStatusTone(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized.includes("delivered")) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized.includes("cancelled") || normalized.includes("failed")) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (
    normalized.includes("shipped") ||
    normalized.includes("pickup") ||
    normalized.includes("ready")
  ) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function Chevron({
  open,
  className = "",
}: {
  open: boolean;
  className?: string;
}) {
  return (
    <svg
      className={`h-5 w-5 transition-transform duration-200 ${
        open ? "rotate-180" : ""
      } ${className}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 7.5L10 12.5L15 7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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

function getShipmentLabel(item: AdminOrderItem) {
  if (item.shipment?.cancelledAt) return "Cancelled";
  if (item.shipment?.deliveredAt) return "Delivered";
  if (item.shipment?.shippedAt) return "Shipped";
  if (item.shipment?.readyForPickupAt) return "Ready For Pickup";
  return item.status || "-";
}

export default function AdminOrdersPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [recentOpen, setRecentOpen] = useState(false);
  const [allOrdersOpen, setAllOrdersOpen] = useState(true);

  const [expandedRecentOrderIds, setExpandedRecentOrderIds] = useState<number[]>([]);
  const [expandedAllOrderIds, setExpandedAllOrderIds] = useState<number[]>([]);
  const [visibleAllCount, setVisibleAllCount] = useState(8);
  const [loadingOrderIds, setLoadingOrderIds] = useState<number[]>([]);

  async function loadOrders() {
    try {
      setLoading(true);
      const res = await api.get("/admin/orders");

      if (res.data?.success) {
        setOrders(res.data.orders || []);
      }
    } catch (error) {
      console.error("LOAD ADMIN ORDERS ERROR:", error);
      alert("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function ensureOrderDetails(orderId: number) {
    const existing = orders.find((o) => o.id === orderId);

    if (existing?.items && existing.items.length > 0) {
      return;
    }

    try {
      setLoadingOrderIds((prev) => [...prev, orderId]);

      const res = await api.get(`/admin/orders/${orderId}`);

      if (res.data?.success && res.data?.order) {
        const fullOrder = res.data.order;

        setOrders((prev) =>
          prev.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  ...fullOrder,
                  total: Number(fullOrder.total ?? fullOrder.grandTotal ?? order.total ?? 0),
                  grandTotal: Number(
                    fullOrder.grandTotal ?? fullOrder.total ?? order.grandTotal ?? 0
                  ),
                  items: fullOrder.items || [],
                }
              : order
          )
        );
      }
    } catch (error) {
      console.error("LOAD ORDER DETAILS ERROR:", error);
      alert("Failed to load order details");
    } finally {
      setLoadingOrderIds((prev) => prev.filter((id) => id !== orderId));
    }
  }

  async function handleToggleOrder(
    orderId: number,
    expandedIds: number[],
    setter: React.Dispatch<React.SetStateAction<number[]>>
  ) {
    const isExpanded = expandedIds.includes(orderId);

    if (isExpanded) {
      setter((prev) => prev.filter((id) => id !== orderId));
      return;
    }

    await ensureOrderDetails(orderId);
    setter((prev) => [...prev, orderId]);
  }

  const stats = useMemo<OrdersStats>(() => {
    const totalOrders = orders.length;
    const openOrders = orders.filter(
      (o) =>
        o.status === "Pending Payment" ||
        o.status === "Being Prepared" ||
        o.status === "Ready For Pickup" ||
        o.status === "Ready for Pickup"
    ).length;
    const shipped = orders.filter((o) => o.status === "Shipped").length;
    const delivered = orders.filter((o) => o.status === "Delivered").length;
    const cancelled = orders.filter((o) => o.status === "Cancelled").length;
    const totalSales = orders.reduce(
      (sum, o) => sum + Number(o.total || o.grandTotal || 0),
      0
    );

    return {
      totalOrders,
      openOrders,
      shipped,
      delivered,
      cancelled,
      totalSales,
    };
  }, [orders]);

  const recentOrders = useMemo(() => {
    return [...orders]
      .sort((a, b) => {
        const x = new Date(a.createdAt).getTime();
        const y = new Date(b.createdAt).getTime();
        return y - x;
      })
      .slice(0, 5);
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !q ||
        order.orderNumber?.toLowerCase().includes(q) ||
        order.fullName?.toLowerCase().includes(q) ||
        order.phone?.toLowerCase().includes(q) ||
        order.city?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const visibleAllOrders = useMemo(() => {
    return filteredOrders.slice(0, visibleAllCount);
  }, [filteredOrders, visibleAllCount]);

  useEffect(() => {
    setVisibleAllCount(8);
  }, [search, statusFilter]);

  const statusOptions = useMemo(() => {
    const base = [
      "all",
      "Pending Payment",
      "Being Prepared",
      "Ready For Pickup",
      "Ready for Pickup",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    return Array.from(
      new Set([...base, ...orders.map((o) => o.status).filter(Boolean)])
    );
  }, [orders]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Order Management</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Track orders, monitor shipment progress, review payment details, and update item statuses.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <SummaryCard title="Total Orders" value={String(stats.totalOrders)} />
        <SummaryCard title="Open Orders" value={String(stats.openOrders)} />
        <SummaryCard title="Shipped" value={String(stats.shipped)} />
        <SummaryCard title="Delivered" value={String(stats.delivered)} />
        <SummaryCard title="Cancelled" value={String(stats.cancelled)} />
        <SummaryCard title="Total Sales" value={formatMoney(stats.totalSales)} />
      </section>

      <CollapsibleSection
        title="Recent Orders"
        hint="Latest 5 orders"
        open={recentOpen}
        onToggle={() => setRecentOpen((s) => !s)}
      >
        {loading ? (
          <div className="text-sm text-neutral-500">Loading recent orders...</div>
        ) : recentOrders.length === 0 ? (
          <EmptyState text="No recent orders yet" />
        ) : (
          <div className="space-y-3">
            {recentOrders.map((order) => {
              const expanded = expandedRecentOrderIds.includes(order.id);
              const detailsLoading = loadingOrderIds.includes(order.id);

              return (
                <OrderRow
                  key={order.id}
                  order={order}
                  expanded={expanded}
                  detailsLoading={detailsLoading}
                  onToggle={() =>
                    handleToggleOrder(
                      order.id,
                      expandedRecentOrderIds,
                      setExpandedRecentOrderIds
                    )
                  }
                />
              );
            })}
          </div>
        )}
      </CollapsibleSection>

      <section className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 lg:grid-cols-[1fr_240px] lg:items-end">
          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700">
              Search
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order number, customer, phone, city..."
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
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-black"
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status === "all" ? "All" : status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <CollapsibleSection
        title="All Orders"
        hint={`${filteredOrders.length} result(s)`}
        open={allOrdersOpen}
        onToggle={() => setAllOrdersOpen((s) => !s)}
      >
        {loading ? (
          <div className="text-sm text-neutral-500">Loading orders...</div>
        ) : filteredOrders.length === 0 ? (
          <EmptyState text="No orders found" />
        ) : (
          <div className="space-y-3">
            {visibleAllOrders.map((order) => {
              const expanded = expandedAllOrderIds.includes(order.id);
              const detailsLoading = loadingOrderIds.includes(order.id);

              return (
                <OrderRow
                  key={order.id}
                  order={order}
                  expanded={expanded}
                  detailsLoading={detailsLoading}
                  onToggle={() =>
                    handleToggleOrder(
                      order.id,
                      expandedAllOrderIds,
                      setExpandedAllOrderIds
                    )
                  }
                />
              );
            })}

            {visibleAllCount < filteredOrders.length ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleAllCount((prev) => prev + 8)}
                  className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  Load 8 more orders
                </button>
              </div>
            ) : filteredOrders.length > 8 ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleAllCount(8)}
                  className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  Show less
                </button>
              </div>
            ) : null}
          </div>
        )}
      </CollapsibleSection>
    </div>
  );
}

function CollapsibleSection({
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  title: string;
  hint?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-neutral-50"
      >
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
          {hint ? <p className="mt-1 text-sm text-neutral-500">{hint}</p> : null}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-neutral-400">
            {open ? "Collapse" : "Expand"}
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700">
            <Chevron open={open} />
          </div>
        </div>
      </button>

      {open ? <div className="border-t border-neutral-200 px-6 py-5">{children}</div> : null}
    </section>
  );
}

function OrderRow({
  order,
  expanded,
  detailsLoading,
  onToggle,
}: {
  order: AdminOrder;
  expanded: boolean;
  detailsLoading?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-300">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <InfoBox label="Order Number" value={order.orderNumber} strong />
          <InfoBox label="Customer" value={order.fullName || "-"} />
          <InfoBox label="Phone" value={order.phone || "-"} />
          <InfoBox label="City" value={order.city || "-"} />
        </div>

        <div className="flex min-w-[220px] flex-col items-start gap-2 xl:items-end">
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
              order.status
            )}`}
          >
            {order.status}
          </span>

          <div className="text-sm text-neutral-500">{formatDate(order.createdAt)}</div>

          <div className="text-2xl font-bold text-neutral-900">
            {formatMoney(order.total || order.grandTotal || 0)}
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="mt-1 inline-flex items-center gap-2 rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
          >
            <span>
              {detailsLoading
                ? "Loading..."
                : expanded
                ? "Hide details"
                : "View / Manage"}
            </span>
            <Chevron open={expanded} className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="mt-4 grid gap-4 border-t border-neutral-200 pt-4 xl:grid-cols-[1fr_1fr]">
          <div className="space-y-4">
            <div className="rounded-2xl bg-neutral-50 p-4">
              <div className="mb-3 text-sm font-semibold text-neutral-900">
                Order Snapshot
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoBox label="Payment Method" value={order.paymentMethod || "-"} />
                <InfoBox label="Payment Status" value={order.paymentStatus || "-"} />
                <InfoBox label="Items" value={String(order.itemsCount || 0)} />
                <InfoBox
                  label="Sellers"
                  value={String(order.sellersCount ?? countSellers(order.items))}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-neutral-50 p-4">
              <div className="mb-3 text-sm font-semibold text-neutral-900">
                Delivery
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoBox label="City" value={order.city || "-"} />
                <InfoBox label="Phone" value={order.phone || "-"} />
                <div className="sm:col-span-2 rounded-2xl border border-white bg-white p-3">
                  <div className="text-xs text-neutral-500">Address</div>
                  <div className="mt-1 font-medium text-neutral-900">
                    {order.deliveryAddress || "-"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-neutral-50 p-4">
            <div className="mb-3 text-sm font-semibold text-neutral-900">
              Order Items
            </div>

            {detailsLoading ? (
              <div className="text-sm text-neutral-500">Loading item details...</div>
            ) : !order.items || order.items.length === 0 ? (
              <div className="text-sm text-neutral-500">No item details available</div>
            ) : (
              <div className="space-y-3">
                {order.items.map((item) => {
                  const imageUrl = resolveImageUrl(item.image);
                  const shipmentLabel = getShipmentLabel(item);

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-white bg-white p-4"
                    >
                      <div className="flex gap-4">
                        <div className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-neutral-100">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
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
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="truncate text-base font-semibold text-neutral-900">
                                {item.name}
                              </div>

                              <div className="mt-1 text-sm text-neutral-500">
                                {item.storeName || "Seller"}
                              </div>

                              <div className="mt-2 flex flex-wrap gap-2">
                                <Badge label={`Qty: ${item.qty}`} />
                                {item.size ? <Badge label={`Size: ${item.size}`} /> : null}
                                {item.color ? <Badge label={`Color: ${item.color}`} /> : null}
                                {item.variantLabel ? <Badge label={item.variantLabel} /> : null}
                              </div>
                            </div>

                            <div className="text-left sm:text-right">
                              <div className="text-base font-semibold text-neutral-900">
                                {formatMoney(item.lineTotal)}
                              </div>
                              <div className="mt-1 text-sm text-neutral-500">
                                {formatMoney(item.price)} each
                              </div>
                              <div className="mt-2">
                                <span
                                  className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                                    shipmentLabel
                                  )}`}
                                >
                                  {shipmentLabel}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 grid gap-3 md:grid-cols-2">
                            <MiniInfo
                              label="Tracking Number"
                              value={item.shipment?.trackingNumber || "-"}
                            />
                            <MiniInfo
                              label="Shipping Company"
                              value={
                                item.shipment?.shippingCompany ||
                                item.shipment?.shippingProvider ||
                                "-"
                              }
                            />
                            <MiniInfo
                              label="Ready For Pickup"
                              value={formatDate(item.shipment?.readyForPickupAt)}
                            />
                            <MiniInfo
                              label="Shipped At"
                              value={formatDate(item.shipment?.shippedAt)}
                            />
                            <MiniInfo
                              label="Delivered At"
                              value={formatDate(item.shipment?.deliveredAt)}
                            />
                            <MiniInfo
                              label="Cancelled At"
                              value={formatDate(item.shipment?.cancelledAt)}
                            />
                          </div>

                          {item.shipment?.cancellationReason ? (
                            <div className="mt-3 rounded-2xl bg-red-50 p-3 text-sm text-red-700">
                              Cancellation reason: {item.shipment.cancellationReason}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function countSellers(items?: AdminOrderItem[]) {
  if (!items?.length) return 0;
  const ids = new Set(
    items
      .map((item) => item.sellerId)
      .filter((value): value is number => typeof value === "number")
  );
  return ids.size;
}

function SummaryCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-neutral-500">{title}</p>
      <h3 className="mt-3 text-xl font-semibold text-neutral-900">{value}</h3>
    </div>
  );
}

function InfoBox({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4">
      <div className="text-xs text-neutral-500">{label}</div>
      <div
        className={`mt-1 ${
          strong
            ? "text-[1.05rem] font-semibold text-neutral-900"
            : "font-medium text-neutral-900"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function MiniInfo({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 text-sm font-medium text-neutral-900">{value}</div>
    </div>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span className="inline-flex rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700">
      {label}
    </span>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
      {text}
    </div>
  );
}