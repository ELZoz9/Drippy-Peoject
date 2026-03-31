"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

type AdminUser = {
  id: number;
  full_name: string;
  email: string;
  phone_number?: string | null;
  role: string;
  status: string;
  created_at?: string;
};

const statusOptions = ["active", "blocked", "pending"] as const;
const roleTabs = ["all", "user", "seller", "admin"] as const;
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

  if (normalized === "active") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (normalized === "blocked") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getRoleLabel(role: string) {
  const normalized = (role || "").toLowerCase();

  if (normalized === "user") return "Customer";
  if (normalized === "seller") return "Seller";
  if (normalized === "admin") return "Admin";
  return role || "-";
}

function getRoleTone(role?: string) {
  const normalized = (role || "").toLowerCase();

  if (normalized === "admin") {
    return "border-purple-200 bg-purple-50 text-purple-700";
  }

  if (normalized === "seller") {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  return "border-neutral-200 bg-neutral-50 text-neutral-700";
}

export default function AdminUsersPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] =
    useState<(typeof roleTabs)[number]>("all");
  const [showAllUsers, setShowAllUsers] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    role: "user",
    status: "active",
  });

  async function loadUsers() {
    try {
      setLoading(true);
      const res = await api.get("/admin/users");

      if (res.data?.success) {
        setUsers(res.data.users || []);
      }
    } catch (error) {
      console.error("LOAD USERS ERROR:", error);
      alert("Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    setShowAllUsers(false);
  }, [search, statusFilter, roleFilter]);

  async function handleCreateUser() {
    if (!form.full_name.trim() || !form.email.trim() || !form.password.trim()) {
      alert("Full name, email, and password are required");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/admin/users", {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        role: form.role,
        status: form.status,
      });

      setForm({
        full_name: "",
        email: "",
        password: "",
        phone: "",
        role: "user",
        status: "active",
      });

      await loadUsers();
      alert("User added successfully");
    } catch (error: any) {
      console.error("ADD USER ERROR:", error);
      alert(error?.response?.data?.message || "Failed to add user");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(userId: number, status: string) {
    try {
      setUpdatingId(userId);

      await api.patch(`/admin/users/${userId}/status`, { status });

      await loadUsers();
    } catch (error: any) {
      console.error("UPDATE USER STATUS ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update user status");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleVerifyUser(userId: number) {
    try {
      setUpdatingId(userId);

      await api.patch(`/admin/users/${userId}/verify`);
      await loadUsers();
    } catch (error: any) {
      console.error("VERIFY USER ERROR:", error);
      alert(error?.response?.data?.message || "Failed to verify user");
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !q ||
        user.full_name?.toLowerCase().includes(q) ||
        user.email?.toLowerCase().includes(q) ||
        user.phone_number?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || user.status === statusFilter;

      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [users, search, statusFilter, roleFilter]);

  const visibleUsers = useMemo(() => {
    if (showAllUsers) return filteredUsers;
    return filteredUsers.slice(0, DEFAULT_VISIBLE_COUNT);
  }, [filteredUsers, showAllUsers]);

  const summary = useMemo(() => {
    return {
      total: users.length,
      usersCount: users.filter((u) => u.role === "user").length,
      sellersCount: users.filter((u) => u.role === "seller").length,
      adminsCount: users.filter((u) => u.role === "admin").length,
      active: users.filter((u) => u.status === "active").length,
      pending: users.filter((u) => u.status === "pending").length,
      blocked: users.filter((u) => u.status === "blocked").length,
    };
  }, [users]);

  return (
    <div className="space-y-6">
      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
          User Management
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Add accounts, review platform roles, verify users, and manage account
          status professionally.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        <SummaryCard title="Total Accounts" value={String(summary.total)} />
        <SummaryCard title="Customers" value={String(summary.usersCount)} />
        <SummaryCard title="Sellers" value={String(summary.sellersCount)} />
        <SummaryCard title="Admins" value={String(summary.adminsCount)} />
        <SummaryCard title="Active" value={String(summary.active)} />
        <SummaryCard title="Pending" value={String(summary.pending)} />
        <SummaryCard title="Blocked" value={String(summary.blocked)} />
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-neutral-900">Add User</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Create a new account manually for customer, seller, or admin access.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Full Name">
            <input
              value={form.full_name}
              onChange={(e) =>
                setForm((s) => ({ ...s, full_name: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
              placeholder="Enter full name"
            />
          </Field>

          <Field label="Email">
            <input
              value={form.email}
              onChange={(e) =>
                setForm((s) => ({ ...s, email: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
              placeholder="Enter email"
            />
          </Field>

          <Field label="Password">
            <input
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm((s) => ({ ...s, password: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
              placeholder="Enter password"
            />
          </Field>

          <Field label="Phone">
            <input
              value={form.phone}
              onChange={(e) =>
                setForm((s) => ({ ...s, phone: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
              placeholder="Optional phone number"
            />
          </Field>

          <Field label="Role">
            <select
              value={form.role}
              onChange={(e) =>
                setForm((s) => ({ ...s, role: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="user">user</option>
              <option value="seller">seller</option>
              <option value="admin">admin</option>
            </select>
          </Field>

          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) =>
                setForm((s) => ({ ...s, status: e.target.value }))
              }
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="active">active</option>
              <option value="pending">pending</option>
              <option value="blocked">blocked</option>
            </select>
          </Field>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleCreateUser}
            disabled={submitting}
            className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Adding..." : "Add User"}
          </button>
        </div>
      </section>

      <section className="rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">All Users</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Browse accounts by role, search faster, and keep status control
              simple.
            </p>
          </div>

          <span className="text-sm text-neutral-500">
            {filteredUsers.length} item(s)
          </span>
        </div>

        <div className="mb-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-3">
          <div className="flex flex-wrap gap-2">
            {roleTabs.map((role) => {
              const active = roleFilter === role;
              const label =
                role === "all"
                  ? "All"
                  : role === "user"
                  ? "Customers"
                  : role === "seller"
                  ? "Sellers"
                  : "Admins";

              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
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

        <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700">
              Search
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone..."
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
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-sm text-neutral-500">Loading users...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
            No users found
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="min-w-full">
                <thead className="border-b border-neutral-200 text-left text-sm text-neutral-500">
                  <tr>
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Email</th>
                    <th className="px-3 py-3">Phone</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Joined</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Verify</th>
                    <th className="px-3 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-neutral-100 text-sm"
                    >
                      <td className="px-3 py-4 font-semibold text-neutral-900">
                        {user.full_name}
                      </td>
                      <td className="px-3 py-4 text-neutral-700">
                        {user.email}
                      </td>
                      <td className="px-3 py-4 text-neutral-700">
                        {user.phone_number || "-"}
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getRoleTone(
                            user.role
                          )}`}
                        >
                          {getRoleLabel(user.role)}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-neutral-700">
                        {formatDate(user.created_at)}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                            user.status
                          )}`}
                        >
                          {user.status}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          onClick={() => handleVerifyUser(user.id)}
                          disabled={
                            updatingId === user.id || user.status === "active"
                          }
                          className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium transition hover:bg-neutral-100 disabled:opacity-60"
                        >
                          Verify
                        </button>
                      </td>

                      <td className="px-3 py-4">
                        <select
                          value={user.status}
                          onChange={(e) =>
                            handleStatusChange(user.id, e.target.value)
                          }
                          disabled={updatingId === user.id}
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
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:hidden">
              {visibleUsers.map((user) => (
                <div
                  key={user.id}
                  className="rounded-2xl border border-neutral-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-neutral-900">
                        {user.full_name}
                      </div>
                      <div className="mt-1 text-sm text-neutral-500">
                        {user.email}
                      </div>
                    </div>

                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(
                        user.status
                      )}`}
                    >
                      {user.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <InfoBox label="Phone" value={user.phone_number || "-"} />
                    <InfoBox label="Role" value={getRoleLabel(user.role)} />
                    <InfoBox label="Joined" value={formatDate(user.created_at)} />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleVerifyUser(user.id)}
                      disabled={
                        updatingId === user.id || user.status === "active"
                      }
                      className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium transition hover:bg-neutral-100 disabled:opacity-60"
                    >
                      Verify
                    </button>

                    <select
                      value={user.status}
                      onChange={(e) =>
                        handleStatusChange(user.id, e.target.value)
                      }
                      disabled={updatingId === user.id}
                      className="rounded-xl border border-neutral-300 px-4 py-2 text-sm outline-none transition focus:border-black disabled:opacity-60"
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {filteredUsers.length > DEFAULT_VISIBLE_COUNT ? (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllUsers((prev) => !prev)}
                  className="rounded-2xl border border-neutral-300 bg-white px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                >
                  {showAllUsers
                    ? "Show less"
                    : `Show all (${filteredUsers.length})`}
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