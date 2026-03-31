"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import StatCard from "@/components/stat-card";
import type { SellerProfile, SellerProduct, SellerStats, SellerOrder } from "@/types/seller";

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

function getOrderTone(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized.includes("delivered")) {
    return "bg-green-50 text-green-700 border-green-200";
  }

  if (normalized.includes("shipped")) {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }

  if (normalized.includes("cancelled")) {
    return "bg-red-50 text-red-700 border-red-200";
  }

  return "bg-amber-50 text-amber-700 border-amber-200";
}

export default function SellerDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [products, setProducts] = useState<SellerProduct[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, statsRes, ordersRes, productsRes] = await Promise.all([
          api.get("/seller/me"),
          api.get("/seller/dashboard/stats"),
          api.get("/seller/orders"),
          api.get("/seller/products"),
        ]);

        if (meRes.data?.success) {
          setSeller(meRes.data.seller);
        }

        if (statsRes.data?.success) {
          setStats(statsRes.data.stats);
        }

        if (ordersRes.data?.success) {
          setOrders(ordersRes.data.orders || []);
        }

        if (productsRes.data?.success) {
          setProducts(productsRes.data.products || []);
        }
      } catch (error) {
        console.error("SELLER DASHBOARD LOAD ERROR:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const lowStockProducts = useMemo(() => {
    return [...products]
      .filter((product) => Number(product.totalStock || 0) <= 5)
      .sort((a, b) => Number(a.totalStock || 0) - Number(b.totalStock || 0))
      .slice(0, 6);
  }, [products]);

  const productStatusSummary = useMemo(() => {
    return {
      approved: products.filter((p) => p.status === "approved").length,
      pending: products.filter((p) => p.status === "pending").length,
      draft: products.filter((p) => p.status === "draft").length,
      inactive: products.filter((p) => p.status === "inactive").length,
    };
  }, [products]);

  const orderSummary = useMemo(() => {
    return {
      open: orders.filter((o) => {
        const s = (o.status || "").toLowerCase();
        return (
          s.includes("being prepared") ||
          s.includes("ready for pickup") ||
          s.includes("shipped") ||
          s.includes("pending payment")
        );
      }).length,
      delivered: orders.filter((o) =>
        (o.status || "").toLowerCase().includes("delivered")
      ).length,
      cancelled: orders.filter((o) =>
        (o.status || "").toLowerCase().includes("cancelled")
      ).length,
    };
  }, [orders]);

  if (loading) {
    return <div className="text-sm text-neutral-500">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {seller?.storeName || "Seller Dashboard"}
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              Status: {seller?.status || "-"}
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              Brand: {seller?.brand?.name || "No brand linked yet"}
            </p>
          </div>

        <div className="flex flex-wrap gap-3">
  <Link
    href="/seller/products"
    className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100"
  >
    Manage Products
  </Link>

  <Link
    href="/seller/inventory"
    className="inline-flex items-center justify-center rounded-xl !bg-black px-4 py-2 text-sm font-medium !text-white transition hover:!bg-neutral-800"
  >
    Inventory
  </Link>
</div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Products"
          value={String(stats?.totalProducts ?? 0)}
        />
        <StatCard
          title="Total Orders"
          value={String(stats?.totalOrders ?? 0)}
        />
        <StatCard
          title="Revenue"
          value={formatMoney(stats?.totalRevenue ?? 0)}
        />
        <StatCard
          title="Low Stock Items"
          value={String(stats?.lowStockItems ?? 0)}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard title="Open Orders" value={String(orderSummary.open)} />
        <StatCard title="Delivered Orders" value={String(orderSummary.delivered)} />
        <StatCard title="Cancelled Orders" value={String(orderSummary.cancelled)} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Orders</h2>
            <Link
              href="/seller/orders"
              className="text-sm font-medium text-neutral-500 hover:text-black"
            >
              View all
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            {recentOrders.length === 0 ? (
              <div className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-500">
                No orders yet
              </div>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-neutral-200 p-4"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <div className="font-semibold text-neutral-900">
                        {order.orderNumber}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {order.fullName} • {order.city}
                      </div>
                      <div className="mt-1 text-xs text-neutral-400">
                        {formatDate(order.date)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getOrderTone(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      <span className="text-sm font-semibold">
                        {formatMoney(order.total)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Product Status</h2>
            <Link
              href="/seller/products"
              className="text-sm font-medium text-neutral-500 hover:text-black"
            >
              Manage
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-neutral-50 p-4">
              <div className="text-sm text-neutral-500">Approved</div>
              <div className="mt-2 text-2xl font-bold">
                {productStatusSummary.approved}
              </div>
            </div>

            <div className="rounded-xl bg-neutral-50 p-4">
              <div className="text-sm text-neutral-500">Pending</div>
              <div className="mt-2 text-2xl font-bold">
                {productStatusSummary.pending}
              </div>
            </div>

            <div className="rounded-xl bg-neutral-50 p-4">
              <div className="text-sm text-neutral-500">Draft</div>
              <div className="mt-2 text-2xl font-bold">
                {productStatusSummary.draft}
              </div>
            </div>

            <div className="rounded-xl bg-neutral-50 p-4">
              <div className="text-sm text-neutral-500">Inactive</div>
              <div className="mt-2 text-2xl font-bold">
                {productStatusSummary.inactive}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Low Stock Alert</h2>
          <Link
            href="/seller/inventory"
            className="text-sm font-medium text-neutral-500 hover:text-black"
          >
            Open inventory
          </Link>
        </div>

        <div className="mt-5 overflow-x-auto">
          {lowStockProducts.length === 0 ? (
            <div className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-500">
              All good. No low stock products right now.
            </div>
          ) : (
            <table className="min-w-full">
              <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                <tr>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Variants</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Price</th>
                </tr>
              </thead>
              <tbody>
                {lowStockProducts.map((product) => (
                  <tr key={product.id} className="border-b border-neutral-100 text-sm">
                    <td className="px-3 py-3 font-medium">{product.name}</td>
                    <td className="px-3 py-3">{product.status}</td>
                    <td className="px-3 py-3">{product.variantCount ?? 0}</td>
                    <td className="px-3 py-3 font-semibold text-red-600">
                      {product.totalStock ?? 0}
                    </td>
                    <td className="px-3 py-3">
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