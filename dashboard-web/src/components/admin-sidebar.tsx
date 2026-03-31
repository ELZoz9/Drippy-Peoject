"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth } from "@/lib/auth";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/sellers", label: "Sellers" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/promotions", label: "Promotions" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/system", label: "System Maintenance" },

];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 px-6 py-5">
        <h1 className="text-2xl font-bold tracking-wide text-black">DRIPPY</h1>
        <p className="mt-1 text-sm text-neutral-500">Admin Panel</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-5">
        <div className="space-y-2">
          {links.map((link) => {
            const active = isActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={
                  active
                    ? "flex min-h-[48px] items-center rounded-2xl bg-black px-4 py-3 text-sm font-semibold !text-white shadow-sm"
                    : "flex min-h-[48px] items-center rounded-2xl px-4 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-black"
                }
              >
                <span className={active ? "!text-white" : "text-inherit"}>
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-neutral-200 p-4">
        <button
          onClick={() => {
            clearAuth();
            router.push("/login");
          }}
          className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}