"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock3, ExternalLink, FileCheck2, Loader2, RadioTower, Send, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { shortenHash } from "@/lib/utils";
import { useTreasurySession } from "@/components/treasury/session-context";
import { PageTransition } from "@/components/treasury/page-transition";

type ProofRecord = {
  id: string;
  wallet: string;
  txHash: string;
  chain: string;
  protocol: string;
  status: string;
  reportHash: string | null;
  executionMode: string | null;
  executionId: string | null;
  gasUsed: string | null;
  simulationResult: Record<string, unknown> | null;
  keeperhubAudit: Record<string, unknown> | null;
  attestationTxHash: string | null;
  executionProofHash: string | null;
  createdAt: string;
};

function ProofTrailContent() {
  const searchParams = useSearchParams();
  const { reportResponse, analyzedAddress } = useTreasurySession();
  const wallet = reportResponse?.report.address ?? analyzedAddress;
  const [proofs, setProofs] = useState<ProofRecord[]>([]);
  const [selected, setSelected] = useState<ProofRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const executionId = searchParams.get("execution");
  const txHash = searchParams.get("tx");

  useEffect(() => {
    if (!wallet) return;

    const query = new URLSearchParams({ wallet });
    if (executionId) query.set("execution", executionId);
    if (txHash) query.set("tx", txHash);

    void Promise.resolve().then(() => {
      setLoading(true);
      setError(null);
      return fetch(`/api/proofs?${query.toString()}`);
    })
      .then((response) => response.ok ? response.json() : response.json().then((data) => Promise.reject(new Error(data.error ?? "Failed to load proofs"))))
      .then((data: { proofs: ProofRecord[]; selected: ProofRecord | null }) => {
        setProofs(data.proofs);
        setSelected(data.selected);
      })
      .catch((caught: unknown) => {
        setProofs([]);
        setSelected(null);
        setError(caught instanceof Error ? caught.message : "Failed to load proofs");
      })
      .finally(() => setLoading(false));
  }, [executionId, txHash, wallet]);

  if (!wallet) {
    return <div className="min-h-screen bg-zinc-950"><main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"><EmptyState message="Scan a treasury to load its completed execution proofs." /></main></div>;
  }
  if (loading) return <LoadingState />;

  return (
    <PageTransition>
      <div className="min-h-screen bg-zinc-950">
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="text-xl font-semibold tracking-tight text-slate-950">Activity</h1>
          {error ? <ErrorState error={error} /> : null}
          {!selected && !error ? <EmptyState message="No completed proof records exist for this treasury." /> : null}
          {selected ? <ProofDetails proof={selected} proofs={proofs} /> : null}
        </main>
      </div>
    </PageTransition>
  );
}

function ProofDetails({ proof, proofs }: { proof: ProofRecord; proofs: ProofRecord[] }) {
  const keeperHub = proof.executionMode === "keeperhub";
  const stages = [
    { label: "Report", detail: proof.reportHash ? "Report hash preserved" : "Legacy record", done: Boolean(proof.reportHash) },
    { label: "Simulation", detail: proof.simulationResult ? "Simulation preserved" : "Simulation unavailable", done: Boolean(proof.simulationResult) },
    { label: "Execution", detail: `${keeperHub ? "KeeperHub" : "Direct"} transaction confirmed`, done: Boolean(proof.txHash) },
    ...(keeperHub ? [{ label: "KeeperHub Audit", detail: proof.keeperhubAudit ? "Audit preserved" : "Audit unavailable", done: Boolean(proof.keeperhubAudit) }] : []),
    { label: "Attestation", detail: proof.attestationTxHash ? "Onchain attestation confirmed" : "Attestation unavailable", done: Boolean(proof.attestationTxHash) },
    { label: "Proof", detail: proof.executionProofHash ? "Immutable proof record complete" : "Proof unavailable", done: Boolean(proof.executionProofHash) },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-600" /><p className="font-semibold text-emerald-950">Confirmed onchain</p></div>
            <p className="mt-1 text-sm text-slate-500">Created {new Date(proof.createdAt).toLocaleString()} · {keeperHub ? "KeeperHub execution" : "Direct execution"}</p>
          </div>
          <span className="w-fit rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold capitalize text-emerald-700">{proof.status}</span>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Proof timeline</p>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((stage, index) => <li key={stage.label}><div className="flex items-center gap-2"><span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${stage.done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"}`}>{stage.done ? "✓" : index + 1}</span><p className="truncate text-sm font-semibold text-slate-800">{stage.label}</p></div><p className="mt-2 text-xs leading-5 text-slate-500">{stage.detail}</p></li>)}
        </ol>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Record details</p><dl className="mt-3 divide-y divide-slate-100">
          <ProofRow icon={FileCheck2} label="Report hash" value={proof.reportHash} />
          <ProofRow icon={Send} label="Execution transaction" value={proof.txHash} explorer />
          <ProofRow icon={RadioTower} label="Attestation transaction" value={proof.attestationTxHash} explorer />
          <ProofRow icon={ShieldCheck} label="Execution proof" value={proof.executionProofHash} />
          <ProofRow icon={Clock3} label="Execution ID" value={proof.executionId ?? proof.id} />
          <ProofRow icon={Clock3} label="Gas used" value={proof.gasUsed ? Number(proof.gasUsed).toLocaleString() : "Unavailable"} />
        </dl></section>
        <RecentProofs proofs={proofs} selectedId={proof.id} />
      </div>
    </div>
  );
}

function ProofRow({ icon: Icon, label, value, explorer = false }: { icon: typeof FileCheck2; label: string; value: string | null; explorer?: boolean }) {
  const link = explorer && value ? `https://sepolia.etherscan.io/tx/${value}` : null;
  return <div className="flex items-center gap-3 py-3"><Icon className="h-4 w-4 shrink-0 text-violet-600" /><dt className="w-40 shrink-0 text-sm text-slate-500">{label}</dt><dd className="min-w-0 flex flex-1 items-center gap-2"><span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-700">{value?.startsWith("0x") ? shortenHash(value) : value ?? "Unavailable"}</span>{link ? <a className="text-violet-600 hover:text-violet-800" href={link} target="_blank" rel="noreferrer" aria-label={`Open ${label} on Etherscan`}><ExternalLink className="h-4 w-4" /></a> : null}</dd></div>;
}

function RecentProofs({ proofs, selectedId }: { proofs: ProofRecord[]; selectedId: string }) {
  return <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Recent proofs</p><div className="mt-3 divide-y divide-slate-100">{proofs.length === 0 ? <p className="py-3 text-sm text-slate-500">No additional proofs.</p> : proofs.map((proof) => <a key={proof.id} href={`/proof-trail?execution=${proof.id}`} className={`block rounded-lg px-3 py-3 transition ${proof.id === selectedId ? "bg-violet-50" : "hover:bg-slate-50"}`}><span className="block font-mono text-xs font-semibold text-slate-800">{shortenHash(proof.txHash)}</span><span className="mt-1 block text-xs text-slate-500">{new Date(proof.createdAt).toLocaleString()}</span></a>)}</div></section>;
}

function LoadingState() { return <div className="flex min-h-screen items-center justify-center bg-zinc-950"><Loader2 className="h-7 w-7 animate-spin text-zinc-500" /></div>; }
function EmptyState({ message }: { message: string }) { return <Card className="rounded-xl border-dashed border-zinc-700"><CardContent className="py-16 text-center text-sm text-zinc-500">{message}</CardContent></Card>; }
function ErrorState({ error }: { error: string }) { return <Card className="rounded-xl border-red-500/30 bg-red-500/10"><CardContent className="p-4 text-sm text-red-200">{error}</CardContent></Card>; }

export default function ProofTrailPage() { return <Suspense fallback={<LoadingState />}><ProofTrailContent /></Suspense>; }
