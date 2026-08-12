"use client";

import { PositionsPanel } from "@/components/treasury/positions-panel";
import { PageTransition } from "@/components/treasury/page-transition";

export default function PositionsPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PageTransition>
          <h1 className="mb-6 text-xl font-semibold tracking-tight text-slate-950">Positions</h1>
          <PositionsPanel />
        </PageTransition>
      </main>
    </div>
  );
}
