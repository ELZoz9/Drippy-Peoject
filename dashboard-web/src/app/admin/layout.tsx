"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminSidebar from "@/components/admin-sidebar";
import { api } from "@/lib/api";
import { clearAuth, getToken } from "@/lib/auth";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkAdminAccess() {
      try {
        const token = getToken();

        if (!token) {
          clearAuth();
          router.replace("/login");
          return;
        }

        await api.get("/admin/sellers");

        if (mounted) {
          setReady(true);
        }
      } catch (error) {
        console.error("ADMIN ACCESS CHECK ERROR:", error);
        clearAuth();
        router.replace("/login");
      }
    }

    checkAdminAccess();

    return () => {
      mounted = false;
    };
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100">
        <div className="text-sm text-neutral-500">Checking admin access...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-neutral-100">
      <AdminSidebar />
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}