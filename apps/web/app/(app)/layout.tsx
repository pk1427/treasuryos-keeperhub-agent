import { TreasurySessionProvider } from "@/components/treasury/session-context";
import { Navbar } from "@/components/treasury/navbar";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TreasurySessionProvider>
      <Navbar />
      <main className="min-h-screen">{children}</main>
    </TreasurySessionProvider>
  );
}