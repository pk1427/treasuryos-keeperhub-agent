"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield } from "lucide-react";

export function AppTopBar() {
  const pathname = usePathname();
  const activeClass = (href: string) => pathname === href ? "text-slate-950" : "hover:text-slate-950";
  return (
    <header className="border-b border-slate-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-slate-950"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white"><Shield className="h-5 w-5" /></span>TreasuryOS</Link>
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-500 sm:gap-9"><Link href="/overview" className={activeClass("/overview")}>Portfolio</Link><Link href="/proof-attestation" className={activeClass("/proof-attestation")}>Proofs</Link><Link href="/how-it-works" className={activeClass("/how-it-works")}>How it works</Link></nav>
        <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">KeeperHub managed</span>
      </div>
    </header>
  );
}
