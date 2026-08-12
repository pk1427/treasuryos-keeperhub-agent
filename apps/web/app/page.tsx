"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Loader2, Search, ShieldCheck } from "lucide-react";
import { useTreasurySession } from "@/components/treasury/session-context";

const REPORT_REQUEST_TIMEOUT_MS = 60_000;

export default function HomePage() {
  const router = useRouter();
  const session = useTreasurySession();
  const [address, setAddress] = useState(session.analyzedAddress);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() => typeof window !== "undefined" && window.location.search.includes("scan=required") ? "Search for a treasury first." : null);

  async function analyze() {
    const target = address.trim();
    if (!target) return setError("Enter a treasury address to continue.");
    setLoading(true); setError(null);
    session.setAnalyzedAddress(target);
    session.setReportResponse(null); session.setRiskV2(null); session.setKeeperHubSimulation(null); session.setAttestation(null);
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), REPORT_REQUEST_TIMEOUT_MS);
      const response = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address: target }), signal: controller.signal }).finally(() => window.clearTimeout(timeout));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load this treasury.");
      session.setReportResponse(data); session.setRiskV2(data.riskV2 ?? null); router.push("/overview");
    } catch (caught) { setError(caught instanceof Error && caught.name === "AbortError" ? "The request timed out. Try again." : caught instanceof Error ? caught.message : "Unable to load this treasury."); } finally { setLoading(false); }
  }

  function openTreasuryRoute(event: React.MouseEvent<HTMLAnchorElement>) {
    if (session.reportResponse) return;
    event.preventDefault();
    setError("Search for a treasury first.");
    document.getElementById("treasury-address")?.focus();
  }

  return <div className="min-h-screen bg-[#fbfbfd] text-slate-900"><PublicHeader onPortfolioClick={openTreasuryRoute} />
    <main>
      <section className="mx-auto max-w-6xl px-5 pb-24 pt-20 sm:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold text-violet-600">Treasury portfolio tracking</p>
          <h1 className="mt-4 text-4xl font-bold tracking-[-0.045em] text-slate-950 sm:text-6xl">Know what a treasury holds.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-500">Search any supported address to view positions, risk, and onchain activity.</p>
          <div className="mx-auto mt-10 max-w-2xl text-left"><label htmlFor="treasury-address" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Address or Web3 ID</label><div className="flex rounded-2xl border border-slate-300 bg-white p-1.5 shadow-[0_10px_35px_rgba(15,23,42,0.06)] focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100"><Search className="ml-3 h-5 w-5 shrink-0 self-center text-slate-400" /><input id="treasury-address" value={address} onChange={(event) => setAddress(event.target.value)} onKeyDown={(event) => event.key === "Enter" && analyze()} placeholder="Search address / Web3 ID" className="h-12 min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-slate-400" /><button type="button" onClick={analyze} disabled={loading} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}{loading ? "Loading" : "Search"}</button></div>{error ? <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p> : null}</div>
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white"><div className="mx-auto grid max-w-6xl gap-0 md:grid-cols-3"><LandingLink title="Track a portfolio" description="Balances, allocations, and supported DeFi positions." href="/overview" onClick={openTreasuryRoute} /><LandingLink title="Review activity" description="Completed execution records and proof history." href="/proof-trail" onClick={openTreasuryRoute} /><LandingLink title="How it works" description="A straightforward view of the TreasuryOS workflow." href="/how-it-works" /></div></section>
      <section className="mx-auto max-w-6xl px-5 py-16"><div className="grid gap-10 md:grid-cols-2"><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Portfolio</p><h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">One address, one clear view.</h2><p className="mt-3 max-w-md text-sm leading-6 text-slate-500">See the current portfolio value, largest holdings, risk drivers, and stress scenarios in one place.</p></div><div className="border-l border-slate-200 pl-8"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Proofs</p><h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Every completed action is traceable.</h2><p className="mt-3 max-w-md text-sm leading-6 text-slate-500">Review the report, simulation, transaction, and attestation connected to an execution.</p></div></div></section>
    </main>
    <footer className="border-t border-slate-200"><div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>© 2026 TreasuryOS</span><div className="flex gap-5"><Link href="/proof-attestation">Proofs</Link><Link href="/how-it-works">How it works</Link></div></div></footer>
  </div>;
}

function PublicHeader({ onPortfolioClick }: { onPortfolioClick: (event: React.MouseEvent<HTMLAnchorElement>) => void }) { return <header className="border-b border-slate-200 bg-white/85 backdrop-blur"><div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-5"><Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-slate-950"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white"><ShieldCheck className="h-5 w-5" /></span>TreasuryOS</Link><nav className="flex items-center gap-6 text-sm font-medium text-slate-500 sm:gap-9"><Link className="text-slate-950" href="/overview" onClick={onPortfolioClick}>Portfolio</Link><Link href="/proof-attestation">Proofs</Link><Link href="/how-it-works">How it works</Link></nav><span className="hidden rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 sm:inline">KeeperHub managed</span></div></header>; }
function LandingLink({ title, description, href, onClick }: { title: string; description: string; href: string; onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void }) { return <Link href={href} onClick={onClick} className="group border-b border-slate-200 px-6 py-8 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"><p className="text-base font-semibold text-slate-900">{title}</p><p className="mt-2 text-sm leading-6 text-slate-500">{description}</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-violet-600">Open <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>; }
