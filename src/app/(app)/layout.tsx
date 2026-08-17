import { requireSession } from "@/lib/requireSession";
import { AppShellClient } from "@/components/AppShellClient";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const session = requireSession(); // redirects to /login if not authenticated
  return (
    <AppShellClient staffName={session.staffName} role={session.role}>
      {children}
    </AppShellClient>
  );
}
