"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { shortenHash } from "@/lib/utils";
import Link from "next/link";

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

export function ActivityPanel({ wallet }: { wallet?: string }) {
  const [proofs, setProofs] = useState<ProofRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!wallet) return;

    const query = new URLSearchParams({ wallet });
    let cancelled = false;

    void Promise.resolve()
      .then(() => {
        setLoading(true);
        setError(null);
        return fetch(`/api/proofs?${query.toString()}`);
      })
      .then((response) =>
        response.ok
          ? response.json()
          : response.json().then((data) => Promise.reject(new Error(data.error ?? "Failed to load proofs")))
      )
      .then((data: { proofs: ProofRecord[] }) => {
        if (!cancelled) {
          setProofs(data.proofs ?? []);
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Failed to load proofs");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [wallet]);

  if (loading) {
    return (
      <Card className="rounded-xl bg-zinc-900/70">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <div className="mb-2 rounded-xl border border-white/10 bg-zinc-950 p-2">
            <CheckCircle2 className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="text-sm text-zinc-500">Loading activity...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="rounded-xl border-red-500/30 bg-red-500/10">
        <CardContent className="p-4 text-sm text-red-200">{error}</CardContent>
      </Card>
    );
  }

  if (proofs.length === 0) {
    return (
      <Card className="rounded-xl border-dashed border-zinc-700">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <div className="mb-2 rounded-xl border border-white/10 bg-zinc-950 p-2">
            <CheckCircle2 className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="text-base font-medium text-zinc-200">
            No activity yet
          </p>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
            Execute a plan to generate the first proof record.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 backdrop-blur-xl">
        <div className="border-b border-white/10 px-4 py-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Recent Proofs
            </p>
            <Badge variant="outline" className="normal-case">
              {proofs.length} record{proofs.length !== 1 ? "s" : ""}
            </Badge>
          </div>
        </div>
        <div className="divide-y divide-zinc-800">
          {proofs.map((proof) => (
            <div
              key={proof.id}
              className="flex items-center justify-between gap-4 bg-zinc-950 px-4 py-2 transition hover:bg-zinc-900/60"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant="low" className="normal-case">
                    {proof.status}
                  </Badge>
                  <span className="text-sm font-medium text-zinc-200">
                    {proof.executionMode === "keeperhub" ? "KeeperHub" : "Direct"} execution
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                  <span>{new Date(proof.createdAt).toLocaleDateString()}</span>
                  <span className="font-mono">Tx: {shortenHash(proof.txHash)}</span>
                  <span className="font-mono">Report: {shortenHash(proof.reportHash ?? "")}</span>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href={`/proof-trail?execution=${proof.id}`}>
                  Full view
                  <ExternalLink className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
