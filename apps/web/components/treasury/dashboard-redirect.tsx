"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTreasurySession } from "@/components/treasury/session-context";

export function DashboardRedirect() {
  const pathname = usePathname();
  const router = useRouter();
  const { analyzedAddress } = useTreasurySession();

  useEffect(() => {
    if (pathname === "/dashboard" && analyzedAddress) {
      router.replace(`/overview`);
    } else if (pathname === "/dashboard" && !analyzedAddress) {
      router.replace("/?scan=required");
    }
  }, [pathname, analyzedAddress, router]);

  return null;
}
