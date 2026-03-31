"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth } from "@/lib/auth";

const links = [
  { href: "/seller/dashboard", label: "Dashboard" },
  { href: "/seller/products", label: "Products" },
  { href: "/seller/inventory", label: "Inventory" },
  { href: "/seller/orders", label: "Orders" },
  { href: "/seller/analytics", label: "Revenue Analytics" },
  { href: "/seller/promotions", label: "Promotions" },
];

export default function SellerSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[270px] lg:flex-col lg:border-r lg:border-neutral-200 lg:bg-white">
      <div className="border-b border-neutral-200 px-7 py-7">
        <h1 className="text-[22px] font-bold tracking-wide text-black">DRIPPY</h1>
        <p className="mt-1 text-sm text-neutral-500">Seller Panel</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-5 py-6">
        <div className="space-y-3">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`block rounded-[22px] px-5 py-4 text-[15px] font-medium transition ${
                  active
                    ? "bg-black !text-white shadow-sm hover:!text-white"
                    : "text-black hover:bg-neutral-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-neutral-200 p-5">
        <button
          type="button"
          onClick={() => {
            clearAuth();
            router.push("/login");
          }}
          className="flex w-full items-center justify-center rounded-[22px] border border-neutral-300 bg-white px-5 py-4 text-[15px] font-medium text-neutral-800 transition hover:bg-neutral-100"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}