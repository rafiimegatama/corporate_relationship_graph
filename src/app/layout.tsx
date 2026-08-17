import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata = {
  title: "Peta Hubungan Korporasi",
  description: "Pemetaan, verifikasi, dan penelusuran hubungan korporasi untuk kantor notaris.",
};

// Minimal root layout shared by /login (no shell) and the authenticated
// (app) route group (full sidebar+header shell, see src/app/(app)/layout.tsx).
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
