"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminDashboardStats = {
  totalUsers: number;
  totalSellers: number;
  pendingSellers: number;
  pendingProducts: number;
  totalOrders: number;
  totalRevenue: number;
  sales?: {
    today: number;
    month: number;
    year: number;
    averageOrderValue: number;
  };
  users?: {
    signups: {
      last24h: number;
      last7d: number;
      last30d: number;
    };
    active: {
      last24h: number;
      last7d: number;
      last30d: number;
    };
    roles: {
      user: number;
      seller: number;
      admin: number;
    };
    statuses: {
      active: number;
      pending: number;
      blocked: number;
    };
    genders: {
      male: number;
      female: number;
      unspecified: number;
    };
  };
  orders?: {
    breakdown: {
      status: string;
      total: number;
    }[];
    recent: {
      id: number;
      orderNumber: string;
      fullName: string;
      grandTotal: number;
      status: string;
      createdAt: string;
    }[];
  };
  products?: {
    salesByCategory: {
      categoryId?: number | null;
      categoryName?: string | null;
      parentCategoryName?: string | null;
      revenue: number;
      qtySold: number;
    }[];
    topProducts: {
      id: number;
      name: string;
      sku?: string | null;
      storeName?: string | null;
      qtySold: number;
      revenue: number;
    }[];
    lowStockVariants: {
      id: number;
      productId: number;
      productName: string;
      sku?: string | null;
      size?: string | null;
      color?: string | null;
      stock: number;
    }[];
    outOfStockVariants: number;
    mostWishlisted: {
      id: number;
      name: string;
      sku?: string | null;
      wishlistCount: number;
    }[];
  };
  topSellers?: {
    id: number;
    storeName?: string | null;
    brandName?: string | null;
    revenue: number;
    itemsSold: number;
    ordersCount: number;
  }[];
  topBrands?: {
    id: number;
    name?: string | null;
    revenue: number;
    itemsSold: number;
  }[];
  recentUsers?: {
    id: number;
    fullName: string;
    email: string;
    role: string;
    status: string;
    createdAt: string;
  }[];
  behavior?: {
    topEventTypes: {
      eventType: string;
      total: number;
    }[];
  };
};

function formatMoney(value?: number | null) {
  return `${Number(value || 0).toFixed(2)} EGP`;
}

function formatCompactMoney(value?: number | null) {
  const amount = Number(value || 0);

  if (amount >= 1000000) {
    return `${(amount / 1000000).toFixed(1)}M EGP`;
  }

  if (amount >= 1000) {
    return `${(amount / 1000).toFixed(1)}K EGP`;
  }

  return `${amount.toFixed(0)} EGP`;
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

  if (
    normalized.includes("delivered") ||
    normalized === "active" ||
    normalized === "approved"
  ) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (
    normalized.includes("cancelled") ||
    normalized.includes("failed") ||
    normalized.includes("blocked") ||
    normalized.includes("rejected")
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (
    normalized.includes("shipped") ||
    normalized.includes("paid") ||
    normalized.includes("processing")
  ) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getBarWidth(value: number, max: number) {
  if (max <= 0) return "0%";
  return `${Math.max(6, (value / max) * 100)}%`;
}

function DashboardShell({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-neutral-900">{title}</h2>
          {hint ? <p className="mt-1 text-sm text-neutral-500">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function HeroStatCard({
  title,
  value,
  caption,
}: {
  title: string;
  value: string;
  caption?: string;
}) {
  return (
    <div className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <p className="text-sm text-neutral-500">{title}</p>
      <div className="mt-3 text-3xl font-bold tracking-tight text-neutral-900">
        {value}
      </div>
      {caption ? <p className="mt-2 text-xs text-neutral-400">{caption}</p> : null}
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
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-4">
      <div className="text-sm text-neutral-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-neutral-900">{value}</div>
    </div>
  );
}

function ProgressRow({
  label,
  value,
  max,
  suffix,
}: {
  label: string;
  value: number;
  max: number;
  suffix?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4 text-sm">
        <span className="truncate text-neutral-700">{label}</span>
        <span className="shrink-0 font-semibold text-neutral-900">
          {value}
          {suffix || ""}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
        <div
          className="h-full rounded-full bg-neutral-900 transition-all"
          style={{ width: getBarWidth(value, max) }}
        />
      </div>
    </div>
  );
}

function RevenueRow({
  label,
  revenue,
  sold,
  maxRevenue,
}: {
  label: string;
  revenue: number;
  sold?: number;
  maxRevenue: number;
}) {
  return (
    <div className="space-y-2 rounded-2xl border border-neutral-200 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="truncate font-semibold text-neutral-900">{label}</div>
          {sold !== undefined ? (
            <div className="mt-1 text-sm text-neutral-500">{sold} sold</div>
          ) : null}
        </div>
        <div className="shrink-0 text-right font-semibold text-neutral-900">
          {formatCompactMoney(revenue)}
        </div>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
        <div
          className="h-full rounded-full bg-neutral-900 transition-all"
          style={{ width: getBarWidth(revenue, maxRevenue) }}
        />
      </div>
    </div>
  );
}

function DataCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[26px] border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
          {subtitle ? (
            <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {children}
    </div>
  );
}

function EmptyState({
  text,
}: {
  text: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-5 text-sm text-neutral-500">
      {text}
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3">
      <span className="text-neutral-600">{label}</span>
      <span className="font-semibold text-neutral-900">{value}</span>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await api.get("/admin/dashboard");

        if (res.data?.success) {
          setStats(res.data.stats);
        }
      } catch (error) {
        console.error("ADMIN DASHBOARD LOAD ERROR:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const orderBreakdown = stats?.orders?.breakdown || [];
  const salesByCategory = stats?.products?.salesByCategory || [];
  const topSellers = stats?.topSellers || [];
  const topProducts = stats?.products?.topProducts || [];
  const topBrands = stats?.topBrands || [];
  const lowStockVariants = stats?.products?.lowStockVariants || [];
  const mostWishlisted = stats?.products?.mostWishlisted || [];
  const recentUsers = stats?.recentUsers || [];
  const recentOrders = stats?.orders?.recent || [];
  const behaviorEvents = stats?.behavior?.topEventTypes || [];

  const maxOrderBreakdown = useMemo(
    () => Math.max(1, ...orderBreakdown.map((item) => Number(item.total || 0))),
    [orderBreakdown]
  );

  const maxCategoryRevenue = useMemo(
    () => Math.max(1, ...salesByCategory.map((item) => Number(item.revenue || 0))),
    [salesByCategory]
  );

  const maxBrandRevenue = useMemo(
    () => Math.max(1, ...topBrands.map((item) => Number(item.revenue || 0))),
    [topBrands]
  );

  const maxEventCount = useMemo(
    () => Math.max(1, ...behaviorEvents.map((item) => Number(item.total || 0))),
    [behaviorEvents]
  );

  if (loading) {
    return (
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="text-sm text-neutral-500">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[32px] border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 bg-gradient-to-br from-neutral-50 via-white to-neutral-100 px-6 py-6">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="inline-flex rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-neutral-500">
                Platform Analytics
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950">
                Admin Dashboard
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-neutral-500">
                Monitor marketplace growth, sales performance, user behavior,
                operations health, and seller performance from one place.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[460px]">
              <MiniMetric
                label="Revenue"
                value={formatCompactMoney(stats?.totalRevenue ?? 0)}
              />
              <MiniMetric
                label="Orders"
                value={String(stats?.totalOrders ?? 0)}
              />
              <MiniMetric
                label="Users"
                value={String(stats?.totalUsers ?? 0)}
              />
            </div>
          </div>
        </div>

        <div className="px-6 py-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <HeroStatCard
              title="Total Users"
              value={String(stats?.totalUsers ?? 0)}
              caption="All registered platform accounts"
            />
            <HeroStatCard
              title="Total Sellers"
              value={String(stats?.totalSellers ?? 0)}
              caption="Approved + pending sellers"
            />
            <HeroStatCard
              title="Pending Sellers"
              value={String(stats?.pendingSellers ?? 0)}
              caption="Need admin review"
            />
            <HeroStatCard
              title="Pending Products"
              value={String(stats?.pendingProducts ?? 0)}
              caption="Waiting for approval"
            />
            <HeroStatCard
              title="Total Orders"
              value={String(stats?.totalOrders ?? 0)}
              caption="All created orders"
            />
            <HeroStatCard
              title="Total Revenue"
              value={formatMoney(stats?.totalRevenue ?? 0)}
              caption="Gross platform sales"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <DashboardShell
          title="Sales Performance"
          hint="Revenue, order flow, and category-level selling strength."
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MiniMetric
              label="Today"
              value={formatMoney(stats?.sales?.today ?? 0)}
            />
            <MiniMetric
              label="This Month"
              value={formatMoney(stats?.sales?.month ?? 0)}
            />
            <MiniMetric
              label="This Year"
              value={formatMoney(stats?.sales?.year ?? 0)}
            />
            <MiniMetric
              label="AOV"
              value={formatMoney(stats?.sales?.averageOrderValue ?? 0)}
            />
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-2">
            <DataCard
              title="Order Status Breakdown"
              subtitle="Current operational distribution"
            >
              <div className="space-y-4">
                {orderBreakdown.length === 0 ? (
                  <EmptyState text="No order data available yet." />
                ) : (
                  orderBreakdown.map((item) => (
                    <div key={item.status} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                        <span className="text-sm font-semibold text-neutral-900">
                          {item.total}
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                        <div
                          className="h-full rounded-full bg-neutral-900"
                          style={{
                            width: getBarWidth(
                              Number(item.total || 0),
                              maxOrderBreakdown
                            ),
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </DataCard>

            <DataCard
              title="Sales by Category"
              subtitle="Highest-performing product groups"
            >
              <div className="space-y-4">
                {salesByCategory.length === 0 ? (
                  <EmptyState text="No category sales recorded yet." />
                ) : (
                  salesByCategory.slice(0, 6).map((item, index) => (
                    <RevenueRow
                      key={`${item.categoryId}-${index}`}
                      label={item.categoryName || "Unknown category"}
                      revenue={Number(item.revenue || 0)}
                      sold={Number(item.qtySold || 0)}
                      maxRevenue={maxCategoryRevenue}
                    />
                  ))
                )}
              </div>
            </DataCard>
          </div>
        </DashboardShell>

        <DashboardShell
          title="User & Platform Health"
          hint="Signups, active users, roles, account status, and profile mix."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <MiniMetric
              label="Signups 24h"
              value={String(stats?.users?.signups?.last24h ?? 0)}
            />
            <MiniMetric
              label="Signups 7d"
              value={String(stats?.users?.signups?.last7d ?? 0)}
            />
            <MiniMetric
              label="Active 24h"
              value={String(stats?.users?.active?.last24h ?? 0)}
            />
            <MiniMetric
              label="Active 30d"
              value={String(stats?.users?.active?.last30d ?? 0)}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <DataCard title="Users by Role">
              <div className="space-y-3">
                <Row label="Customers" value={stats?.users?.roles?.user ?? 0} />
                <Row label="Sellers" value={stats?.users?.roles?.seller ?? 0} />
                <Row label="Admins" value={stats?.users?.roles?.admin ?? 0} />
              </div>
            </DataCard>

            <DataCard title="Users by Status">
              <div className="space-y-3">
                <Row
                  label="Active"
                  value={stats?.users?.statuses?.active ?? 0}
                />
                <Row
                  label="Pending"
                  value={stats?.users?.statuses?.pending ?? 0}
                />
                <Row
                  label="Blocked"
                  value={stats?.users?.statuses?.blocked ?? 0}
                />
              </div>
            </DataCard>
          </div>

          <div className="mt-5">
            <DataCard title="Gender Breakdown">
              <div className="grid gap-4 md:grid-cols-3">
                <MiniMetric
                  label="Male"
                  value={String(stats?.users?.genders?.male ?? 0)}
                />
                <MiniMetric
                  label="Female"
                  value={String(stats?.users?.genders?.female ?? 0)}
                />
                <MiniMetric
                  label="Unspecified"
                  value={String(stats?.users?.genders?.unspecified ?? 0)}
                />
              </div>
            </DataCard>
          </div>
        </DashboardShell>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <DashboardShell
          title="Top Sellers"
          hint="Best-performing sellers by revenue and order count."
        >
          <div className="space-y-4">
            {topSellers.length === 0 ? (
              <EmptyState text="No seller sales yet." />
            ) : (
              topSellers.map((seller, index) => (
                <div
                  key={seller.id}
                  className="rounded-[24px] border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs uppercase tracking-[0.18em] text-neutral-400">
                        #{index + 1}
                      </div>
                      <div className="mt-2 truncate text-lg font-semibold text-neutral-900">
                        {seller.storeName || "-"}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {seller.brandName || "No brand"}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-lg font-bold text-neutral-900">
                        {formatCompactMoney(seller.revenue)}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {seller.ordersCount} order(s)
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 text-sm text-neutral-600">
                    Items sold: {seller.itemsSold}
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardShell>

        <DashboardShell
          title="Top Products"
          hint="Products leading in units sold and revenue."
        >
          <div className="space-y-4">
            {topProducts.length === 0 ? (
              <EmptyState text="No product sales yet." />
            ) : (
              topProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="rounded-[24px] border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs uppercase tracking-[0.18em] text-neutral-400">
                        #{index + 1}
                      </div>
                      <div className="mt-2 line-clamp-2 text-lg font-semibold text-neutral-900">
                        {product.name}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {product.storeName || "-"}
                      </div>
                      <div className="mt-1 text-xs text-neutral-400">
                        SKU: {product.sku || "-"}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-lg font-bold text-neutral-900">
                        {product.qtySold} sold
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {formatCompactMoney(product.revenue)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardShell>

        <DashboardShell
          title="Top Brands"
          hint="Brand contribution to platform sales."
        >
          <div className="space-y-4">
            {topBrands.length === 0 ? (
              <EmptyState text="No brand analytics yet." />
            ) : (
              topBrands.map((brand) => (
                <RevenueRow
                  key={brand.id}
                  label={brand.name || "-"}
                  revenue={Number(brand.revenue || 0)}
                  sold={Number(brand.itemsSold || 0)}
                  maxRevenue={maxBrandRevenue}
                />
              ))
            )}
          </div>
        </DashboardShell>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <DashboardShell
          title="Inventory Watch"
          hint={`Low-stock variants and out-of-stock count. Out of stock: ${
            stats?.products?.outOfStockVariants ?? 0
          }`}
        >
          <div className="space-y-3">
            {lowStockVariants.length === 0 ? (
              <EmptyState text="No low-stock variants right now." />
            ) : (
              lowStockVariants.map((variant) => (
                <div
                  key={variant.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-neutral-900">
                        {variant.productName}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        SKU: {variant.sku || "-"}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {variant.color || "-"} / {variant.size || "-"}
                      </div>
                    </div>

                    <div className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
                      Stock: {variant.stock}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardShell>

        <DashboardShell
          title="Most Wishlisted Products"
          hint="What customers save most often."
        >
          <div className="grid gap-4 md:grid-cols-2">
            {mostWishlisted.length === 0 ? (
              <div className="md:col-span-2">
                <EmptyState text="No wishlist data yet." />
              </div>
            ) : (
              mostWishlisted.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="font-semibold text-neutral-900">
                    {item.name}
                  </div>
                  <div className="mt-1 text-sm text-neutral-500">
                    SKU: {item.sku || "-"}
                  </div>
                  <div className="mt-4 text-2xl font-bold text-neutral-900">
                    {item.wishlistCount}
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-neutral-400">
                    saves
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardShell>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DashboardShell
          title="Recent Orders"
          hint="Latest transactions across the platform."
        >
          <div className="space-y-3">
            {recentOrders.length === 0 ? (
              <EmptyState text="No recent orders." />
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-neutral-900">
                        {order.orderNumber}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {order.fullName || "-"}
                      </div>
                      <div className="mt-1 text-xs text-neutral-400">
                        {formatDate(order.createdAt)}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-semibold text-neutral-900">
                        {formatMoney(order.grandTotal)}
                      </div>
                      <div className="mt-2">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </DashboardShell>

        <DashboardShell
          title="Recent Users"
          hint="Newest registrations and account status."
        >
          {recentUsers.length === 0 ? (
            <EmptyState text="No recent users." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Email</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-neutral-100 text-sm"
                    >
                      <td className="px-3 py-3 font-medium text-neutral-900">
                        {user.fullName}
                      </td>
                      <td className="px-3 py-3 text-neutral-600">
                        {user.email}
                      </td>
                      <td className="px-3 py-3 capitalize text-neutral-600">
                        {user.role}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            user.status
                          )}`}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-neutral-500">
                        {formatDate(user.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardShell>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <DashboardShell
          title="Behavior Signals"
          hint="Top tracked app events from app_events."
        >
          <div className="space-y-4">
            {behaviorEvents.length === 0 ? (
              <EmptyState text="No tracked app events yet." />
            ) : (
              behaviorEvents.map((item) => (
                <ProgressRow
                  key={item.eventType}
                  label={item.eventType}
                  value={Number(item.total || 0)}
                  max={maxEventCount}
                />
              ))
            )}
          </div>
        </DashboardShell>

        <DashboardShell
          title="Analytics Notes"
          hint="Current maturity level of platform reporting."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
              <div className="text-sm font-semibold text-neutral-900">
                Strong today
              </div>
              <div className="mt-3 space-y-2 text-sm text-neutral-600">
                <p>Revenue and order monitoring</p>
                <p>Seller and product performance</p>
                <p>Wishlist and inventory visibility</p>
                <p>Recent user and order activity</p>
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
              <div className="text-sm font-semibold text-neutral-900">
                Stronger next
              </div>
              <div className="mt-3 space-y-2 text-sm text-neutral-600">
                <p>Conversion funnel</p>
                <p>Retention cohorts</p>
                <p>Search analytics</p>
                <p>Campaign attribution and CTR</p>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-dashed border-neutral-300 p-5 text-sm text-neutral-500">
            Advanced platform analytics will become much more accurate once app
            events are tracked with richer structured payloads like session,
            source, search term, click target, page path, and conversion source.
          </div>
        </DashboardShell>
      </section>
    </div>
  );
}