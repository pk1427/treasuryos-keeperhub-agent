"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  AttestationResult,
  AttestationSimulation,
  RiskReport,
  RiskReportV2,
} from "@treasuryos/shared";

type ReportResponse = {
  report: RiskReport;
  reportHash: `0x${string}`;
  riskV2: RiskReportV2;
};

type TreasurySessionState = {
  analyzedAddress: string;
  setAnalyzedAddress: (address: string) => void;
  isKeeperHubManaged: boolean;
  reportResponse: ReportResponse | null;
  setReportResponse: (response: ReportResponse | null) => void;
  riskV2: RiskReportV2 | null;
  setRiskV2: (risk: RiskReportV2 | null) => void;
  keeperHubSimulation: AttestationSimulation | null;
  setKeeperHubSimulation: (simulation: AttestationSimulation | null) => void;
  attestation: AttestationResult | null;
  setAttestation: (attestation: AttestationResult | null) => void;
  executionResult: {
    txHash: string;
    explorer: string;
    status: string;
    executionMode?: string;
    actualOutput?: {
      asset: "USDC";
      amount: string;
    } | null;
    postExecution?: {
      totalValueUsd: number;
      ethValueUsd: number;
      usdcValueUsd: number;
      ethAllocation: number;
      usdcAllocation: number;
    } | null;
    keeperhub?: {
      executionId: string;
      transactionHash: string;
      explorerUrl: string;
      chainId: number;
      gasUsed: string;
      sponsored: boolean;
      finalStatus: string;
      executedAt: string;
    } | null;
  } | null;
  setExecutionResult: (result: TreasurySessionState["executionResult"]) => void;
};

const TreasurySessionContext = createContext<TreasurySessionState | null>(null);
const STORAGE_KEY = "treasuryos.session.v1";

const KEEPERHUB_ORG_WALLET = "0x1DB018D456bC00810BD02E76787be42CAD7F60cF";

type StoredSession = {
  analyzedAddress?: string;
  reportResponse?: ReportResponse | null;
  riskV2?: RiskReportV2 | null;
  keeperHubSimulation?: AttestationSimulation | null;
  attestation?: AttestationResult | null;
  executionResult?: TreasurySessionState["executionResult"];
};

export function TreasurySessionProvider({ children }: { children: ReactNode }) {
  const [analyzedAddress, setAnalyzedAddress] = useState("");
  const [reportResponse, setReportResponse] = useState<ReportResponse | null>(null);
  const [riskV2, setRiskV2] = useState<RiskReportV2 | null>(null);
  const [keeperHubSimulation, setKeeperHubSimulation] =
    useState<AttestationSimulation | null>(null);
  const [attestation, setAttestation] = useState<AttestationResult | null>(null);
  const [executionResult, setExecutionResult] =
    useState<TreasurySessionState["executionResult"]>(null);

  const scanned = reportResponse?.report.address ?? analyzedAddress;
  const isKeeperHubManaged = Boolean(
    scanned && scanned.toLowerCase() === KEEPERHUB_ORG_WALLET.toLowerCase()
  );

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
      const stored = JSON.parse(raw) as StoredSession;
      window.queueMicrotask(() => {
        setAnalyzedAddress(stored.analyzedAddress ?? "");
        setReportResponse(stored.reportResponse ?? null);
        setRiskV2(stored.riskV2 ?? null);
        setKeeperHubSimulation(stored.keeperHubSimulation ?? null);
        setAttestation(stored.attestation ?? null);
        setExecutionResult(stored.executionResult ?? null);
      });
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    const stored: StoredSession = {
      analyzedAddress,
      reportResponse,
      riskV2,
      keeperHubSimulation,
      attestation,
      executionResult,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  }, [
    analyzedAddress,
    attestation,
    executionResult,
    keeperHubSimulation,
    reportResponse,
    riskV2,
  ]);

  return (
    <TreasurySessionContext.Provider
      value={{
        analyzedAddress,
        setAnalyzedAddress,
        isKeeperHubManaged,
        reportResponse,
        setReportResponse,
        riskV2,
        setRiskV2,
        keeperHubSimulation,
        setKeeperHubSimulation,
        attestation,
        setAttestation,
        executionResult,
        setExecutionResult,
      }}
    >
      {children}
    </TreasurySessionContext.Provider>
  );
}

export function useTreasurySession() {
  const context = useContext(TreasurySessionContext);
  if (!context) {
    throw new Error("useTreasurySession must be used within TreasurySessionProvider");
  }
  return context;
}
