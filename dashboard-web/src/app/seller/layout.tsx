"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SellerSidebar from "@/components/seller-sidebar";
import { api } from "@/lib/api";
import { clearAuth, getToken } from "@/lib/auth";

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkSellerAccess() {
      try {
        const token = getToken();

        if (!token) {
          clearAuth();
          router.replace("/login");
          return;
        }

        await api.get("/seller/me");

        if (mounted) {
          setReady(true);
        }
      } catch (error: any) {
        console.error("SELLER ACCESS CHECK ERROR:", error);
        clearAuth();
        router.replace("/login");
      }
    }

    checkSellerAccess();

    return () => {
      mounted = false;
    };
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100">
        <div className="text-sm text-neutral-500">Checking seller access...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-100">
      <div className="mx-auto flex min-h-screen w-full">
        <SellerSidebar />
        <main className="min-w-0 flex-1 p-4 md:p-6 lg:ml-[270px]">
          {children}
        </main>
      </div>
    </div>
  );
}