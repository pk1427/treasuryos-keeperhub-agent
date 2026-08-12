import { NextResponse } from "next/server";
import { executionHistoryRepo } from "@/server/repositories";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wallet = searchParams.get("wallet");

  if (!wallet) {
    return NextResponse.json({ error: "wallet required" }, { status: 400 });
  }

  try {
    const history = await executionHistoryRepo.listByWallet(wallet);
    const serialized = history.map((entry) => ({
      id: entry.id,
      executionId: entry.executionId ?? entry.id,
      createdAt: entry.createdAt.toISOString(),
      txHash: entry.txHash,
      status: entry.status,
      executionMode: entry.executionMode,
      reportHash: entry.reportHash,
      gasUsed: entry.gasUsed,
      keeperhubAudit: entry.keeperhubAudit,
    }));

    return NextResponse.json({ history: serialized });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load execution history" },
      { status: 500 }
    );
  }
}
