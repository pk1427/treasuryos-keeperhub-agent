"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { shortenHash } from "@/lib/utils";
import { useTreasurySession } from "@/components/treasury/session-context";
import type { ExecutionPlan, PlanStep } from "@/lib/ai/plan-types";
import { StatusPill } from "@/components/ui/treasury-primitives";

export default function ExecutionPage() {
  const session = useTreasurySession();
  const {
    analyzedAddress: address,
    reportResponse,
    isKeeperHubManaged,
    executionResult,
    setExecutionResult,
  } = session;

  const report = reportResponse?.report;
  const reportHash = reportResponse?.reportHash;
  const [plan, setPlan] = useState<ExecutionPlan | null>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [planStatus, setPlanStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [simulation, setSimulation] = useState<Record<string, unknown> | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [publishConfirmationOpen, setPublishConfirmationOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"live" | "history">("live");
  const [executionHistory, setExecutionHistory] = useState<
    Array<{
      date: string;
      txHash: string;
      explorer: string;
      status: string;
      executionMode: string | null;
      reportHash: string | null;
      executionId: string;
      gasUsed: string | null;
    }>
  >([]);

  useEffect(() => {
    const historyWallet = report?.address ?? address;
    if (!historyWallet) return;
    fetch(`/api/execution-history?wallet=${historyWallet}`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("History unavailable")))
      .then(({ history }) => setExecutionHistory(history.map((entry: { id: string; executionId: string | null; createdAt: string; txHash: string; status: string; executionMode: string | null; reportHash: string | null; gasUsed: string | null }) => ({ date: new Date(entry.createdAt).toLocaleString(), txHash: entry.txHash, explorer: `https://sepolia.etherscan.io/tx/${entry.txHash}`, status: entry.status, executionMode: entry.executionMode, reportHash: entry.reportHash, executionId: entry.executionId ?? entry.id, gasUsed: entry.gasUsed }))))
      .catch(() => undefined);
  }, [address, report?.address, executionResult]);

  const locked = !isKeeperHubManaged;
  async function loadPlan() {
    if (!report?.address) return;
    setLoading(true);
    setError(null);
    setPlan(null);
    setPlanId(null);
    setPlanStatus(null);

    try {
      const response = await fetch("/api/execution-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: report.address }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Failed to generate execution plan");
      setPlan(data);
      setPlanId(data.id ?? null);
      setPlanStatus(data.status ?? "PLANNED");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Plan generation failed");
    } finally {
      setLoading(false);
    }
  }

  async function executePlan() {
    if (!planId || !plan) return;
    setActionLoading(true);
    setError(null);

    try {
      const effectiveWalletAddress = report?.address ?? address;
      if (!effectiveWalletAddress) {
        throw new Error("Wallet address is required");
      }

      const response = await fetch(`/api/execution-plan/${planId}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: effectiveWalletAddress }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Execution failed");

      setExecutionResult({
        txHash: data.txHash,
        explorer: data.explorerUrl,
        status: data.status,
        executionMode: data.executionMode,
        keeperhub: data.keeperhub,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Execution failed");
    } finally {
      setActionLoading(false);
    }
  }

  const expectedOutcome = plan?.expectedOutcome;
  const ethExposureBefore = expectedOutcome?.ethExposureBefore ?? 0;
  const ethExposureAfter = expectedOutcome?.ethExposureAfter ?? 0;
  const usdcBalanceBefore = report?.snapshot.positions.find(
    (position) => position.asset === "USDC"
  )?.amountUsd ?? 0;
  const usdcBalanceAfter = expectedOutcome
    ? usdcBalanceBefore + (plan.steps.find((s) => s.action === "swap" && s.toAsset === "USDC")?.amountUsd ?? 0)
    : usdcBalanceBefore;

  const slippageBps = 50;
  const minReceived = expectedOutcome
    ? (plan.steps.find((s) => s.action === "swap" && s.toAsset === "USDC")?.amountUsd ?? 0) * (1 - slippageBps / 10000)
    : 0;
  const simulationPassed = Boolean((simulation as { overallSuccess?: boolean } | null)?.overallSuccess);

  return (
    <div className="min-h-screen bg-zinc-950">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-xl font-semibold tracking-tight text-slate-950">Execution</h1>
        {locked ? (
          <Card className="rounded-xl border-amber-500/30 bg-amber-500/10">
            <CardContent className="flex items-start gap-3 p-6">
              <Activity className="mt-0.5 h-5 w-5 text-amber-300" />
              <div>
                <p className="font-medium text-amber-200">KeeperHub managed treasury required</p>
                <p className="mt-1 text-sm text-zinc-400">
                  This agent executes only through KeeperHub for the configured organization treasury. Scan the managed treasury address to unlock execution.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : executionResult ? (
          <ExecutionResult result={executionResult} reportHash={reportHash} ethExposureBefore={ethExposureBefore} ethExposureAfter={ethExposureAfter} usdcBalanceBefore={usdcBalanceBefore} usdcBalanceAfter={usdcBalanceAfter} />
        ) : (
          <div className="space-y-6">
            <div className="flex gap-2 border-b border-white/10 pb-2">
              <button
                type="button"
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  activeTab === "live"
                    ? "bg-cyan-400/10 text-cyan-300"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
                onClick={() => setActiveTab("live")}
              >
                Live Plan
              </button>
              <button
                type="button"
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  activeTab === "history"
                    ? "bg-cyan-400/10 text-cyan-300"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
                onClick={() => setActiveTab("history")}
              >
                Execution History
              </button>
            </div>

            {activeTab === "history" ? (
              <ExecutionHistory history={executionHistory} />
            ) : loading ? (
              <StagedLoading
                steps={[
                  "Analyzing risk data",
                  "Building execution plan",
                  "Checking preconditions",
                ]}
              />
            ) : error ? (
              <ExecutionError error={error} onRetry={loadPlan} />
            ) : plan && plan.steps.length > 0 ? (
              <div className="space-y-6">
                <ExecutionScope plan={plan} />
                <AgentReasoningCard plan={plan} planStatus={planStatus ?? "PLANNED"} simulationPassed={simulationPassed} slippageBps={slippageBps} minReceived={minReceived} />
                <div className="-mt-3 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
                  {planStatus === "PLANNED" ? (
                    <Button
                      className="bg-violet-600 text-white hover:bg-violet-700"
                      disabled={actionLoading}
                      onClick={async () => {
                        if (!planId) return;
                        setActionLoading(true);
                        setError(null);
                        try {
                          const response = await fetch(`/api/execution-plan/${planId}/approve`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ walletAddress: report?.address ?? address }),
                          });
                          const data = await response.json();
                          if (!response.ok) throw new Error(data.error ?? "Approval failed");
                          setPlanStatus(data.status ?? "APPROVED");
                        } catch (caught) {
                          setError(caught instanceof Error ? caught.message : "Approval failed");
                        } finally {
                          setActionLoading(false);
                        }
                      }}
                    >
                      {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Approve plan
                    </Button>
                  ) : null}
                  {planStatus === "APPROVED" && !simulation ? (
                    <Button className="bg-violet-600 text-white hover:bg-violet-700" onClick={async () => {
                      setSimulating(true);
                      try {
                        const response = await fetch(`/api/execution-plan/${planId}/simulate`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ walletAddress: report?.address ?? address }),
                        });
                        const data = await response.json();
                        if (!response.ok) {
                          if (data.stale) setPlanStatus("STALE");
                          throw new Error(data.error ?? "Simulation failed");
                        }
                        setSimulation(data);
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Simulation failed");
                      } finally {
                        setSimulating(false);
                      }
                    }} disabled={simulating}>
                      {simulating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Simulate
                    </Button>
                  ) : null}
                  {(planStatus === "APPROVED" && simulationPassed) ? (
                    <Button onClick={() => setPublishConfirmationOpen(true)} disabled={actionLoading || publishConfirmationOpen} className="bg-violet-600 text-white hover:bg-violet-700">
                      <Send className="h-4 w-4" />
                      Publish to KeeperHub
                    </Button>
                  ) : null}
                  {planStatus === "APPROVED" && simulationPassed && publishConfirmationOpen ? (
                    <div className="w-full rounded-xl border border-violet-400/30 bg-violet-400/[0.08] p-4">
                      <p className="text-sm font-medium text-violet-100">Confirm managed execution</p>
                      <p className="mt-1 text-xs leading-5 text-zinc-400">KeeperHub&apos;s managed execution account will submit this simulated plan on Sepolia. Price, liquidity, and the final transaction outcome are not guaranteed.</p>
                      <div className="mt-3 flex gap-2">
                        <Button onClick={executePlan} disabled={actionLoading} className="bg-violet-600 hover:bg-violet-500">
                          {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                          Confirm and submit
                        </Button>
                        <Button variant="ghost" onClick={() => setPublishConfirmationOpen(false)}>Cancel</Button>
                      </div>
                    </div>
                  ) : null}
                  {planStatus === "APPROVED" && simulation && !simulationPassed ? <p className="text-sm text-rose-600">Simulation did not pass. Review the plan or generate a new one before submitting.</p> : null}
                </div>
              </div>
            ) : plan && plan.steps.length === 0 ? (
              <div className="space-y-5"><ExecutionScope /><section className="border-t border-slate-200 pt-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-violet-300" />
                    Execution plan
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-amber-200">No supported action is ready for this treasury.</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    No supported action is available for this treasury. Review the current holdings or generate a new plan later.
                  </p>
                  <Button onClick={loadPlan} className="mt-3" variant="outline" size="sm">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Regenerate Plan
                  </Button>
                </CardContent>
              </section></div>
            ) : (
              <div className="space-y-5"><ExecutionScope /><section className="border-t border-slate-200 pt-6"><p className="text-base font-semibold text-slate-900">Create an execution plan</p><p className="mt-2 text-sm text-slate-500">The plan is based on the current treasury snapshot. Nothing is submitted at this step.</p><Button onClick={loadPlan} className="mt-4 bg-violet-600 hover:bg-violet-700"><Activity className="h-4 w-4" />Generate plan</Button></section></div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function ExecutionResult({ result, reportHash, ethExposureBefore, ethExposureAfter, usdcBalanceBefore, usdcBalanceAfter }: { result: { txHash: string; explorer: string; status: string; keeperhub?: { gasUsed: string; executedAt: string } | null }; reportHash?: string; ethExposureBefore: number; ethExposureAfter: number; usdcBalanceBefore: number; usdcBalanceAfter: number }) {
  return <section className="max-w-3xl bg-white py-2"><div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-600" /><h2 className="text-xl font-semibold text-slate-950">Execution confirmed</h2></div><p className="mt-2 text-sm text-slate-500">The managed execution account submitted this plan on Sepolia.</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700">{result.status}</span></div><dl className="mt-6 divide-y divide-slate-100 border-y border-slate-100"><ResultRow label="Transaction" value={shortenHash(result.txHash)} link={result.explorer} /><ResultRow label="Report" value={reportHash ? shortenHash(reportHash) : "—"} /><ResultRow label="ETH allocation" value={`${(ethExposureBefore * 100).toFixed(0)}% → ${(ethExposureAfter * 100).toFixed(0)}%`} /><ResultRow label="USDC balance" value={`$${usdcBalanceBefore.toLocaleString()} → $${usdcBalanceAfter.toLocaleString()}`} />{result.keeperhub ? <ResultRow label="Executed" value={new Date(result.keeperhub.executedAt).toLocaleString()} /> : null}</dl><div className="mt-5 flex items-center justify-between"><p className="text-xs text-slate-500">{result.keeperhub ? `${Number(result.keeperhub.gasUsed).toLocaleString()} gas used` : ""}</p><Button asChild className="bg-violet-600 text-white hover:bg-violet-700"><a href="/proof-trail">View proof trail <ArrowRight className="h-4 w-4" /></a></Button></div></section>;
}
function ResultRow({ label, value, link }: { label: string; value: string; link?: string }) { return <div className="flex items-center justify-between gap-4 py-3 text-sm"><dt className="text-slate-500">{label}</dt><dd className="flex items-center gap-2 font-mono text-xs text-slate-800">{value}{link ? <a href={link} target="_blank" rel="noreferrer" className="text-violet-600"><ExternalLink className="h-4 w-4" /></a> : null}</dd></div>; }

function ExecutionScope({ plan }: { plan?: ExecutionPlan | null }) {
  const swapStep = plan?.steps.find((step) => step.action === "swap");
  const planSummary = swapStep
    ? `${swapStep.amountToken ?? `${swapStep.amountUsd?.toLocaleString() ?? "Planned"} ${swapStep.fromAsset ?? ""}`} → ${swapStep.toAsset ?? ""}`
    : "Generate a plan to review the proposed action.";

  return (
    <section className="border-b border-slate-200 pb-6" aria-labelledby="execution-scope-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p id="execution-scope-title" className="text-sm font-semibold text-violet-700">Execution scope</p>
          <p className="mt-1 text-sm text-zinc-200">{planSummary}</p>
        </div>
        {plan ? <StatusPill tone="ai">Plan ready</StatusPill> : null}
      </div>
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="font-medium text-slate-500">Available scope</dt><dd className="mt-1 text-slate-800">Sepolia · ETH/USDC swaps · Uniswap V3</dd></div>
        <div><dt className="font-medium text-slate-500">Execution policy</dt><dd className="mt-1 text-slate-800">$50,000 limit · 0.5% slippage cap · 10-minute expiry</dd></div>
      </dl>
    </section>
  );
}

function AgentReasoningCard({
  plan,
  planStatus,
  simulationPassed,
  slippageBps,
  minReceived,
}: {
  plan: ExecutionPlan;
  planStatus: string;
  simulationPassed: boolean;
  slippageBps: number;
  minReceived: number;
}) {
  const swapStep = plan.steps.find((s) => s.action === "swap");
  const primaryStep = plan.steps[0];

  return (
    <Card className="rounded-xl bg-zinc-900/70">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-violet-300" />
          Proposed plan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs uppercase text-zinc-500">Decision</p>
            <p className="mt-1 text-lg font-semibold text-zinc-100">
              {primaryStep ? `${actionLabel(primaryStep.action)} ${primaryStep.fromAsset ?? primaryStep.asset ?? ""} → ${primaryStep.toAsset ?? ""}` : "No action"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-zinc-500">Input</p>
            <p className="mt-1 text-lg font-semibold text-zinc-100">
              {swapStep ? `${swapStep.amountToken ?? `${swapStep.amountUsd?.toFixed(2)} ${swapStep.fromAsset ?? ""}`}` : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-zinc-500">Estimated Output</p>
            <p className="mt-1 text-lg font-semibold text-emerald-300">
              {swapStep ? `~${swapStep.amountUsd ? swapStep.amountUsd.toLocaleString() : "—"} USDC` : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-zinc-500">Reason</p>
            <p className="mt-1 text-sm text-zinc-300">{primaryStep?.reason ?? "—"}</p>
          </div>
        </div>

        <div className="border-y border-slate-200 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Quote</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-zinc-500">Est. output</p>
              <p className="font-mono text-sm text-emerald-300">~{swapStep?.amountUsd?.toLocaleString() ?? "—"} USDC</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Min. received ({slippageBps / 100}% slippage)</p>
              <p className="font-mono text-sm text-zinc-200">~{minReceived.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Network</p>
              <p className="font-mono text-sm text-slate-600">Sepolia testnet</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <PreconditionCheck label="Treasury verified" passed />
          <PreconditionCheck label="Snapshot current" passed={planStatus !== "STALE"} />
          <PreconditionCheck label="Simulation passed" passed={simulationPassed} />
        </div>
      </CardContent>
    </Card>
  );
}

function PreconditionCheck({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {passed ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
      ) : (
        <Activity className="h-4 w-4 text-zinc-600" />
      )}
      <span className={passed ? "text-zinc-300" : "text-zinc-500"}>{label}</span>
    </div>
  );
}

function ExecutionHistory({
  history,
}: {
  history: Array<{
    date: string;
    txHash: string;
    explorer: string;
    status: string;
    executionMode: string | null;
    reportHash: string | null;
    executionId: string;
    gasUsed: string | null;
  }>;
}) {
  if (history.length === 0) {
    return (
      <Card className="rounded-xl border-dashed border-zinc-700">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Activity className="mb-3 h-8 w-8 text-zinc-600" />
          <p className="text-sm text-zinc-500">No execution history yet. Execute a plan to see it here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl bg-zinc-900/70">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Mode</th>
                <th className="px-4 py-3 font-medium">Tx Hash</th>
                <th className="px-4 py-3 font-medium">Report Hash</th>
                <th className="px-4 py-3 font-medium">Execution ID</th>
                <th className="px-4 py-3 font-medium">Gas Used</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {history.map((entry) => (
                <tr key={entry.txHash} className="bg-zinc-950/40">
                  <td className="px-4 py-3 text-zinc-300">{entry.date}</td>
                  <td className="px-4 py-3 text-zinc-200">{entry.executionMode === "keeperhub" ? "KeeperHub" : "Direct"}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-zinc-300">{shortenHash(entry.txHash)}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">{entry.reportHash ? shortenHash(entry.reportHash) : "Legacy"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">{shortenHash(entry.executionId)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">{entry.gasUsed ? Number(entry.gasUsed).toLocaleString() : "—"}</td>
                  <td className="px-4 py-3">
                    <Badge variant="low" className="normal-case">{entry.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Button asChild variant="ghost" size="sm">
                      <a href={`/proof-trail?tx=${entry.txHash}`}>View Trail <ArrowRight className="h-4 w-4" /></a>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function StagedLoading({ steps }: { steps: string[] }) {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (steps.length === 0) return;
    let index = 0;
    const interval = setInterval(() => {
      index += 1;
      if (index >= steps.length) {
        clearInterval(interval);
      } else {
        setCurrentStep(index);
      }
    }, 800);
    return () => clearInterval(interval);
  }, [steps]);

  return (
    <Card className="rounded-xl bg-zinc-900/70">
      <CardContent className="flex flex-col gap-3 p-6">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          {steps[currentStep] ?? "Preparing..."}
        </div>
        <div className="flex gap-2">
          {steps.map((step, i) => (
            <div
              key={step}
              className={cn("h-1 flex-1 rounded-full", i <= currentStep ? "bg-cyan-400" : "bg-zinc-800")}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ExecutionError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <Card className="rounded-xl border-red-500/30 bg-red-500/10">
      <CardContent className="p-6">
        <p className="text-sm text-red-400">{error}</p>
        <p className="mt-2 text-xs text-zinc-500">
          If funds were moved, check the transaction on Etherscan. If not, review the error and retry.
        </p>
        <Button onClick={onRetry} className="mt-3" variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </CardContent>
    </Card>
  );
}

function actionLabel(action: PlanStep["action"]): string {
  switch (action) {
    case "swap": return "Swap";
    case "repay": return "Repay";
    case "supply": return "Supply";
    case "withdraw": return "Withdraw";
    case "collect-fees": return "Collect Fees";
    case "rebalance": return "Rebalance";
    default: return action;
  }
}
