import { requireSession } from "@/lib/requireSession";
import { AppShellClient } from "@/components/AppShellClient";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession(); // redirects to /login if not authenticated
  return (
    <AppShellClient staffName={session.staffName} role={session.role}>
      {children}
    </AppShellClient>
  );
}
