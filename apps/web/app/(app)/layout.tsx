import { AppTopBar } from "@/components/treasury/app-top-bar";
import { DashboardRedirect } from "@/components/treasury/dashboard-redirect";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="app-shell min-h-screen bg-[#fbfbfd] text-slate-900">
      <AppTopBar />
      <DashboardRedirect />
      <main className="min-h-screen">{children}</main>
    </div>
  );
}
