"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminNotification = {
  id: number;
  targetType: "user" | "seller" | "all_users" | "all_sellers";
  userId?: number | null;
  sellerId?: number | null;
  title: string;
  body: string;
  imageUrl?: string | null;
  clickAction?: string | null;
  isRead: number | boolean;
  readAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  target?: {
    user?: {
      id: number;
      name?: string | null;
      email?: string | null;
    } | null;
    seller?: {
      id: number;
      storeName?: string | null;
      ownerName?: string | null;
      ownerEmail?: string | null;
    } | null;
  } | null;
};

type NotificationForm = {
  targetType: "user" | "seller" | "all_users" | "all_sellers";
  userId: string;
  sellerId: string;
  title: string;
  body: string;
  imageUrl: string;
  clickAction: string;
};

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

function getTargetLabel(notification: AdminNotification) {
  switch (notification.targetType) {
    case "user":
      return "Single User";
    case "seller":
      return "Single Seller";
    case "all_users":
      return "All Users";
    case "all_sellers":
      return "All Sellers";
    default:
      return notification.targetType;
  }
}

function getTargetTone(targetType?: string) {
  const value = (targetType || "").toLowerCase();

  if (value === "user" || value === "all_users") {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  if (value === "seller" || value === "all_sellers") {
    return "border-purple-200 bg-purple-50 text-purple-700";
  }

  return "border-neutral-200 bg-neutral-50 text-neutral-700";
}

function getReadTone(isRead?: number | boolean) {
  return Number(isRead) === 1
    ? "border-green-200 bg-green-50 text-green-700"
    : "border-amber-200 bg-amber-50 text-amber-700";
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

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
      {text}
    </div>
  );
}

export default function AdminNotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [search, setSearch] = useState("");
  const [targetFilter, setTargetFilter] = useState("all");

  const [composerOpen, setComposerOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  const [form, setForm] = useState<NotificationForm>({
    targetType: "all_users",
    userId: "",
    sellerId: "",
    title: "",
    body: "",
    imageUrl: "",
    clickAction: "",
  });

  async function loadNotifications() {
    try {
      setLoading(true);
      const res = await api.get("/admin/notifications");

      if (res.data?.success) {
        setNotifications(res.data.notifications || []);
      }
    } catch (error) {
      console.error("LOAD ADMIN NOTIFICATIONS ERROR:", error);
      alert("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  function updateForm<K extends keyof NotificationForm>(
    key: K,
    value: NotificationForm[K]
  ) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleCreateNotification(e: React.FormEvent) {
    e.preventDefault();

    try {
      setSubmitting(true);

      await api.post("/admin/notifications", {
        target_type: form.targetType,
        user_id: form.targetType === "user" ? Number(form.userId) : null,
        seller_id: form.targetType === "seller" ? Number(form.sellerId) : null,
        title: form.title.trim(),
        body: form.body.trim(),
        image_url: form.imageUrl.trim() || null,
        click_action: form.clickAction.trim() || null,
      });

      setForm({
        targetType: "all_users",
        userId: "",
        sellerId: "",
        title: "",
        body: "",
        imageUrl: "",
        clickAction: "",
      });

      await loadNotifications();
      alert("Notification sent successfully");
    } catch (error: any) {
      console.error("CREATE ADMIN NOTIFICATION ERROR:", error);
      alert(error?.response?.data?.message || "Failed to send notification");
    } finally {
      setSubmitting(false);
    }
  }

  const summary = useMemo(() => {
    return {
      total: notifications.length,
      userTargets: notifications.filter(
        (n) => n.targetType === "user" || n.targetType === "all_users"
      ).length,
      sellerTargets: notifications.filter(
        (n) => n.targetType === "seller" || n.targetType === "all_sellers"
      ).length,
      unread: notifications.filter((n) => Number(n.isRead) !== 1).length,
    };
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    const q = search.trim().toLowerCase();

    return notifications.filter((notification) => {
      const matchesSearch =
        !q ||
        notification.title?.toLowerCase().includes(q) ||
        notification.body?.toLowerCase().includes(q) ||
        notification.target?.user?.name?.toLowerCase().includes(q) ||
        notification.target?.user?.email?.toLowerCase().includes(q) ||
        notification.target?.seller?.storeName?.toLowerCase().includes(q) ||
        notification.target?.seller?.ownerName?.toLowerCase().includes(q);

      const matchesTarget =
        targetFilter === "all" || notification.targetType === targetFilter;

      return matchesSearch && matchesTarget;
    });
  }, [notifications, search, targetFilter]);

  function toggleExpanded(id: number) {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Send targeted notifications to users or sellers, broadcast platform
          messages, and review notification history.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Total Notifications" value={String(summary.total)} />
        <SummaryCard title="User Targets" value={String(summary.userTargets)} />
        <SummaryCard title="Seller Targets" value={String(summary.sellerTargets)} />
        <SummaryCard title="Unread" value={String(summary.unread)} />
      </section>

      <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setComposerOpen((s) => !s)}
          className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-neutral-50"
        >
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Send Notification
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Create a simple targeted notification using the existing system.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-neutral-400">
              {composerOpen ? "Collapse" : "Expand"}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700">
              <Chevron open={composerOpen} />
            </div>
          </div>
        </button>

        {composerOpen ? (
          <div className="border-t border-neutral-200 px-6 py-5">
            <form onSubmit={handleCreateNotification} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <Field label="Target Type *">
                  <select
                    value={form.targetType}
                    onChange={(e) =>
                      updateForm(
                        "targetType",
                        e.target.value as NotificationForm["targetType"]
                      )
                    }
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  >
                    <option value="all_users">All Users</option>
                    <option value="all_sellers">All Sellers</option>
                    <option value="user">Single User</option>
                    <option value="seller">Single Seller</option>
                  </select>
                </Field>

                <Field label="User ID">
                  <input
                    value={form.userId}
                    onChange={(e) => updateForm("userId", e.target.value)}
                    type="number"
                    placeholder="Required only for Single User"
                    disabled={form.targetType !== "user"}
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black disabled:bg-neutral-100"
                  />
                </Field>

                <Field label="Seller ID">
                  <input
                    value={form.sellerId}
                    onChange={(e) => updateForm("sellerId", e.target.value)}
                    type="number"
                    placeholder="Required only for Single Seller"
                    disabled={form.targetType !== "seller"}
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black disabled:bg-neutral-100"
                  />
                </Field>

                <Field label="Click Action">
                  <input
                    value={form.clickAction}
                    onChange={(e) => updateForm("clickAction", e.target.value)}
                    placeholder="/products/8"
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Title *">
                  <input
                    value={form.title}
                    onChange={(e) => updateForm("title", e.target.value)}
                    placeholder="Spring sale is now live"
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </Field>

                <Field label="Image URL">
                  <input
                    value={form.imageUrl}
                    onChange={(e) => updateForm("imageUrl", e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </Field>
              </div>

              <Field label="Body *">
                <textarea
                  value={form.body}
                  onChange={(e) => updateForm("body", e.target.value)}
                  rows={4}
                  placeholder="Write the notification message..."
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </Field>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Sending..." : "Send Notification"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </section>

      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 xl:grid-cols-[1fr_240px] xl:items-end">
          <Field label="Search">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, body, user, seller..."
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </Field>

          <Field label="Filter by Target">
            <select
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            >
              <option value="all">All</option>
              <option value="user">Single User</option>
              <option value="seller">Single Seller</option>
              <option value="all_users">All Users</option>
              <option value="all_sellers">All Sellers</option>
            </select>
          </Field>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setHistoryOpen((s) => !s)}
          className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-neutral-50"
        >
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Notification History
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Review sent notifications and expand each item for details.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-neutral-400">
              {historyOpen ? "Collapse" : "Expand"}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700">
              <Chevron open={historyOpen} />
            </div>
          </div>
        </button>

        {historyOpen ? (
          <div className="border-t border-neutral-200 px-6 py-5">
            {loading ? (
              <div className="text-sm text-neutral-500">
                Loading notifications...
              </div>
            ) : filteredNotifications.length === 0 ? (
              <EmptyState text="No notifications found" />
            ) : (
              <div className="space-y-3">
                {filteredNotifications.map((notification) => {
                  const expanded = expandedIds.includes(notification.id);

                  return (
                    <div
                      key={notification.id}
                      className="rounded-3xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-300"
                    >
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-neutral-900">
                              {notification.title}
                            </h3>

                            <span
                              className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getTargetTone(
                                notification.targetType
                              )}`}
                            >
                              {getTargetLabel(notification)}
                            </span>

                            <span
                              className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getReadTone(
                                notification.isRead
                              )}`}
                            >
                              {Number(notification.isRead) === 1 ? "Read" : "Unread"}
                            </span>
                          </div>

                          <p className="mt-2 line-clamp-2 text-sm text-neutral-500">
                            {notification.body}
                          </p>

                          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <InfoBox label="Created" value={formatDate(notification.createdAt)} />
                            <InfoBox
                              label="Read At"
                              value={formatDate(notification.readAt)}
                            />
                            <InfoBox
                              label="Click Action"
                              value={notification.clickAction || "-"}
                            />
                            <InfoBox
                              label="Notification ID"
                              value={`#${notification.id}`}
                            />
                          </div>
                        </div>

                        <div className="xl:w-[220px] xl:text-right">
                          <button
                            type="button"
                            onClick={() => toggleExpanded(notification.id)}
                            className="inline-flex items-center gap-2 rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                          >
                            <span>{expanded ? "Hide details" : "View details"}</span>
                            <Chevron open={expanded} className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {expanded ? (
                        <div className="mt-4 grid gap-4 border-t border-neutral-200 pt-4 xl:grid-cols-2">
                          <div className="rounded-2xl bg-neutral-50 p-4">
                            <div className="mb-3 text-sm font-semibold text-neutral-900">
                              Message Details
                            </div>

                            <div className="rounded-2xl bg-white p-4">
                              <div className="text-sm text-neutral-900">
                                {notification.body}
                              </div>
                            </div>

                            {notification.imageUrl ? (
                              <div className="mt-3 rounded-2xl bg-white p-4">
                                <div className="text-xs text-neutral-500">Image URL</div>
                                <div className="mt-1 break-all text-sm text-neutral-900">
                                  {notification.imageUrl}
                                </div>
                              </div>
                            ) : null}
                          </div>

                          <div className="rounded-2xl bg-neutral-50 p-4">
                            <div className="mb-3 text-sm font-semibold text-neutral-900">
                              Target Details
                            </div>

                            <div className="space-y-3">
                              <InfoBox
                                label="Target Type"
                                value={getTargetLabel(notification)}
                              />

                              {notification.targetType === "user" ? (
                                <div className="rounded-2xl bg-white p-4">
                                  <div className="text-xs text-neutral-500">
                                    User Target
                                  </div>
                                  <div className="mt-1 font-medium text-neutral-900">
                                    {notification.target?.user?.name || "-"}
                                  </div>
                                  <div className="mt-1 text-sm text-neutral-500">
                                    {notification.target?.user?.email || "-"}
                                  </div>
                                </div>
                              ) : null}

                              {notification.targetType === "seller" ? (
                                <div className="rounded-2xl bg-white p-4">
                                  <div className="text-xs text-neutral-500">
                                    Seller Target
                                  </div>
                                  <div className="mt-1 font-medium text-neutral-900">
                                    {notification.target?.seller?.storeName || "-"}
                                  </div>
                                  <div className="mt-1 text-sm text-neutral-500">
                                    {notification.target?.seller?.ownerName || "-"}
                                  </div>
                                  <div className="mt-1 text-sm text-neutral-400">
                                    {notification.target?.seller?.ownerEmail || "-"}
                                  </div>
                                </div>
                              ) : null}

                              {(notification.targetType === "all_users" ||
                                notification.targetType === "all_sellers") && (
                                <div className="rounded-2xl bg-white p-4 text-sm text-neutral-600">
                                  Broadcast notification sent to the selected group.
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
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