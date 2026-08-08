import { TreasurySessionProvider } from "@/components/treasury/session-context";

export default function LandingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TreasurySessionProvider>
      {children}
    </TreasurySessionProvider>
  );
}