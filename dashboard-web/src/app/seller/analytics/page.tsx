"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { SellerOrder, SellerProduct } from "@/types/seller";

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
  }).format(date);
}

function getMonthKey(value?: string) {
  if (!value) return "Unknown";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";

  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function getMonthTimestamp(value?: string) {
  if (!value) return 0;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 0;

  return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
}

function getProductStatusTone(status?: string) {
  const normalized = (status || "").toLowerCase();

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

export default function SellerAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [products, setProducts] = useState<SellerProduct[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [ordersRes, productsRes] = await Promise.all([
          api.get("/seller/orders"),
          api.get("/seller/products"),
        ]);

        if (ordersRes.data?.success) {
          setOrders(ordersRes.data.orders || []);
        }

        if (productsRes.data?.success) {
          setProducts(productsRes.data.products || []);
        }
      } catch (error) {
        console.error("SELLER ANALYTICS LOAD ERROR:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const analytics = useMemo(() => {
    const deliveredOrders = orders.filter((order) =>
      (order.status || "").toLowerCase().includes("delivered")
    );

    const shippedOrders = orders.filter((order) =>
      (order.status || "").toLowerCase().includes("shipped")
    );

    const cancelledOrders = orders.filter((order) =>
      (order.status || "").toLowerCase().includes("cancelled")
    );

    const openOrders = orders.filter((order) => {
      const status = (order.status || "").toLowerCase();
      return (
        status.includes("being prepared") ||
        status.includes("ready for pickup") ||
        status.includes("pending payment")
      );
    });

    const deliveredRevenue = deliveredOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

    const activeProducts = products.filter(
      (product) =>
        product.status === "approved" || product.status === "pending"
    );

    const approvedProducts = products.filter(
      (product) => product.status === "approved"
    );

    const pendingProducts = products.filter(
      (product) => product.status === "pending"
    );

    const lowStockProducts = products.filter((product) => {
      const stock = Number(product.totalStock || 0);
      return stock > 0 && stock <= 5;
    });

    const outOfStockProducts = products.filter(
      (product) => Number(product.totalStock || 0) <= 0
    );

    const totalStock = products.reduce(
      (sum, product) => sum + Number(product.totalStock || 0),
      0
    );

    const monthlyMap = new Map<string, number>();
    const monthlySortMap = new Map<string, number>();

    deliveredOrders.forEach((order) => {
      const key = getMonthKey(order.date);
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + Number(order.total || 0));
      monthlySortMap.set(key, getMonthTimestamp(order.date));
    });

    const monthlyRevenue = Array.from(monthlyMap.entries())
      .map(([month, total]) => ({
        month,
        total,
        sortValue: monthlySortMap.get(month) || 0,
      }))
      .sort((a, b) => a.sortValue - b.sortValue);

    const topOrders = [...deliveredOrders]
      .sort((a, b) => Number(b.total || 0) - Number(a.total || 0))
      .slice(0, 5);

    const topStockProducts = [...products]
      .sort((a, b) => Number(b.totalStock || 0) - Number(a.totalStock || 0))
      .slice(0, 6);

    const topLowStockProducts = [...lowStockProducts]
      .sort((a, b) => Number(a.totalStock || 0) - Number(b.totalStock || 0))
      .slice(0, 6);

    const averageOrderValue =
      deliveredOrders.length > 0
        ? deliveredRevenue / deliveredOrders.length
        : 0;

    return {
      deliveredRevenue,
      deliveredOrdersCount: deliveredOrders.length,
      shippedOrdersCount: shippedOrders.length,
      cancelledOrdersCount: cancelledOrders.length,
      openOrdersCount: openOrders.length,
      activeProductsCount: activeProducts.length,
      approvedProductsCount: approvedProducts.length,
      pendingProductsCount: pendingProducts.length,
      lowStockProductsCount: lowStockProducts.length,
      outOfStockProductsCount: outOfStockProducts.length,
      totalStock,
      averageOrderValue,
      monthlyRevenue,
      topOrders,
      topStockProducts,
      topLowStockProducts,
    };
  }, [orders, products]);

  if (loading) {
    return <div className="text-sm text-neutral-500">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
          Revenue Analytics
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Monitor delivered revenue, order movement, product approval progress,
          and stock performance from one clear control view.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Delivered Revenue"
          value={formatMoney(analytics.deliveredRevenue)}
        />
        <MetricCard
          title="Delivered Orders"
          value={String(analytics.deliveredOrdersCount)}
        />
        <MetricCard
          title="Average Order Value"
          value={formatMoney(analytics.averageOrderValue)}
        />
        <MetricCard
          title="Open Orders"
          value={String(analytics.openOrdersCount)}
        />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Shipped Orders"
          value={String(analytics.shippedOrdersCount)}
        />
        <MetricCard
          title="Cancelled Orders"
          value={String(analytics.cancelledOrdersCount)}
        />
        <MetricCard
          title="Approved Products"
          value={String(analytics.approvedProductsCount)}
        />
        <MetricCard
          title="Pending Products"
          value={String(analytics.pendingProductsCount)}
        />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Active Products"
          value={String(analytics.activeProductsCount)}
        />
        <MetricCard
          title="Low Stock Products"
          value={String(analytics.lowStockProductsCount)}
        />
        <MetricCard
          title="Out Of Stock"
          value={String(analytics.outOfStockProductsCount)}
        />
        <MetricCard
          title="Total Stock Units"
          value={String(analytics.totalStock)}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-neutral-900">
              Revenue By Month
            </h2>
            <span className="text-sm text-neutral-500">
              Delivered orders only
            </span>
          </div>

          <div className="space-y-4">
            {analytics.monthlyRevenue.length === 0 ? (
              <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
                No delivered revenue yet
              </div>
            ) : (
              analytics.monthlyRevenue.map((item) => (
                <div key={item.month}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-neutral-700">
                      {item.month}
                    </span>
                    <span className="font-semibold text-neutral-900">
                      {formatMoney(item.total)}
                    </span>
                  </div>

                  <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full bg-black"
                      style={{
                        width: `${
                          analytics.deliveredRevenue > 0
                            ? Math.max(
                                (item.total / analytics.deliveredRevenue) * 100,
                                6
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-neutral-900">
              Order Movement
            </h2>
            <span className="text-sm text-neutral-500">Operational health</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <MiniBox
              title="Open"
              value={String(analytics.openOrdersCount)}
              tone="neutral"
            />
            <MiniBox
              title="Shipped"
              value={String(analytics.shippedOrdersCount)}
              tone="blue"
            />
            <MiniBox
              title="Delivered"
              value={String(analytics.deliveredOrdersCount)}
              tone="green"
            />
            <MiniBox
              title="Cancelled"
              value={String(analytics.cancelledOrdersCount)}
              tone="red"
            />
          </div>

          <div className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="text-sm font-medium text-neutral-800">
              Quick Insight
            </div>
            <div className="mt-2 text-sm text-neutral-600">
              {analytics.deliveredOrdersCount === 0 &&
              analytics.openOrdersCount === 0
                ? "No order activity yet. Once sales start, this area will reflect revenue and fulfillment movement."
                : analytics.cancelledOrdersCount > analytics.deliveredOrdersCount
                ? "Cancellation volume is currently high compared to delivered orders. Review order handling and stock readiness."
                : analytics.openOrdersCount > analytics.deliveredOrdersCount
                ? "There are more open orders than delivered ones right now. Keep an eye on fulfillment speed."
                : "Order flow looks healthy. Delivered orders are supporting revenue performance."}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-neutral-900">
              Top Delivered Orders
            </h2>
            <span className="text-sm text-neutral-500">Highest value</span>
          </div>

          <div className="space-y-4">
            {analytics.topOrders.length === 0 ? (
              <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
                No delivered orders yet
              </div>
            ) : (
              analytics.topOrders.map((order, index) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-neutral-400">
                        #{index + 1}
                      </div>
                      <div className="mt-1 font-semibold text-neutral-900">
                        {order.orderNumber}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {order.fullName} • {order.city}
                      </div>
                      <div className="mt-1 text-xs text-neutral-400">
                        {formatDate(order.date)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-semibold text-neutral-900">
                        {formatMoney(order.total)}
                      </div>
                      <div className="mt-1 text-xs text-neutral-500">
                        {order.itemsCount} item(s)
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-neutral-900">
              Low Stock Attention
            </h2>
            <span className="text-sm text-neutral-500">
              Refill priority list
            </span>
          </div>

          <div className="space-y-4">
            {analytics.topLowStockProducts.length === 0 ? (
              <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
                No low stock products right now
              </div>
            ) : (
              analytics.topLowStockProducts.map((product) => (
                <div
                  key={product.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-neutral-900">
                        {product.name}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {product.categoryName || "-"}
                      </div>
                      <div className="mt-2">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getProductStatusTone(
                            product.status
                          )}`}
                        >
                          {product.status}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-lg font-bold text-red-600">
                        {product.totalStock ?? 0}
                      </div>
                      <div className="mt-1 text-xs text-neutral-500">
                        unit(s) left
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Top Stocked Products
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Highest available inventory across your catalog.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            {analytics.topStockProducts.length} item(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          {analytics.topStockProducts.length === 0 ? (
            <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
              No products found
            </div>
          ) : (
            <table className="min-w-full">
              <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                <tr>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Variants</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Base Price</th>
                </tr>
              </thead>
              <tbody>
                {analytics.topStockProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-neutral-100 text-sm"
                  >
                    <td className="px-3 py-4 font-medium text-neutral-900">
                      {product.name}
                    </td>
                    <td className="px-3 py-4 text-neutral-700">
                      {product.categoryName || "-"}
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getProductStatusTone(
                          product.status
                        )}`}
                      >
                        {product.status}
                      </span>
                    </td>
                    <td className="px-3 py-4">{product.variantCount ?? 0}</td>
                    <td className="px-3 py-4 font-semibold text-neutral-900">
                      {product.totalStock ?? 0}
                    </td>
                    <td className="px-3 py-4">
                      {formatMoney(product.basePrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

function MetricCard({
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

function MiniBox({
  title,
  value,
  tone,
}: {
  title: string;
  value: string;
  tone: "neutral" | "blue" | "green" | "red";
}) {
  const toneClass =
    tone === "green"
      ? "bg-green-50 text-green-700"
      : tone === "blue"
      ? "bg-blue-50 text-blue-700"
      : tone === "red"
      ? "bg-red-50 text-red-700"
      : "bg-neutral-50 text-neutral-800";

  return (
    <div className={`rounded-2xl p-4 ${toneClass}`}>
      <div className="text-sm opacity-80">{title}</div>
      <div className="mt-2 text-2xl font-bold">{value}</div>
    </div>
  );
}