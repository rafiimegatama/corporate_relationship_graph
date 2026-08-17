import Link from "next/link";
import { Card } from "@/components/ui/Card";

// Every dashboard card links to the exact filtered list that produced its
// number (Section 14: "avoid dead-end dashboard cards").
export function StatCard({ label, value, href, tone = "default" }: { label: string; value: number; href: string; tone?: "default" | "warning" }) {
  return (
    <Link href={href}>
      <Card className="transition hover:border-[var(--color-primary)]">
        <p className="text-sm text-[var(--color-muted)]">{label}</p>
        <p className={`mt-1 text-2xl font-semibold ${tone === "warning" && value > 0 ? "text-[var(--color-warning)]" : "text-[var(--color-text)]"}`}>
          {value}
        </p>
      </Card>
    </Link>
  );
}
