import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, ScanLine, Send, ShieldCheck } from "lucide-react";

const workflow = [
  { icon: ScanLine, title: "Scan", detail: "Treasury balances and supported positions are read from Sepolia." },
  { icon: ShieldCheck, title: "Assess", detail: "Risk is evaluated against concentration, liquidity, and stress scenarios." },
  { icon: FileCheck2, title: "Plan and simulate", detail: "A constrained ETH/USDC plan is generated and simulated before submission." },
  { icon: Send, title: "Submit and verify", detail: "KeeperHub submits the approved plan and the resulting record is available in Proofs." },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#fbfbfd] text-slate-900">
      <main className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
        <section className="max-w-2xl">
          <p className="text-sm font-semibold text-violet-600">How it works</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Treasury monitoring with managed execution.</h1>
          <p className="mt-4 text-base leading-7 text-slate-500">TreasuryOS analyzes a public treasury. For the configured managed treasury, KeeperHub can submit a constrained, simulated execution plan.</p>
        </section>

        <section className="mt-12 border-y border-slate-200 py-7">
          <div className="grid gap-6 sm:grid-cols-3"><ScopeItem label="Network" value="Sepolia testnet" /><ScopeItem label="Execution" value="Uniswap V3 ETH ↔ USDC swaps" /><ScopeItem label="Authority" value="KeeperHub managed execution account" /></div>
        </section>

        <section className="mt-12">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Workflow</p>
          <ol className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
            {workflow.map((step, index) => <li key={step.title} className="flex gap-5 py-5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-sm font-semibold text-violet-700">{String(index + 1).padStart(2, "0")}</span><div><div className="flex items-center gap-2"><step.icon className="h-4 w-4 text-violet-600" /><h2 className="font-semibold text-slate-900">{step.title}</h2></div><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{step.detail}</p></div></li>)}
          </ol>
        </section>

        <section className="mt-12 grid gap-8 border-t border-slate-200 pt-8 md:grid-cols-[1fr_auto] md:items-center">
          <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Verification</p><h2 className="mt-3 text-xl font-semibold text-slate-950">Every submitted plan has a proof record.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Proofs link the risk report, simulation, transaction, KeeperHub audit data, and onchain attestation where available.</p></div>
          <Link href="/proof-attestation" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700">View proofs <ArrowRight className="h-4 w-4" /></Link>
        </section>

        <div className="mt-10 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500"><CheckCircle2 className="mr-2 inline h-4 w-4 text-emerald-600" />Analysis is read-only for public addresses. Managed execution is available only for the configured organization treasury.</div>
      </main>
    </div>
  );
}

function ScopeItem({ label, value }: { label: string; value: string }) { return <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p><p className="mt-2 text-sm font-medium text-slate-900">{value}</p></div>; }
