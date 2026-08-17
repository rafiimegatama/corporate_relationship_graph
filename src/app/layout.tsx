import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata = {
  title: "Corporate Relationship Graph",
  description: "Legal/corporate relationship mapping, verification, and audit for the notary office.",
};

// Minimal root layout shared by /login (no shell) and the authenticated
// (app) route group (full sidebar+header shell, see src/app/(app)/layout.tsx).
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
