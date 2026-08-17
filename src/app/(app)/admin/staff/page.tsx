import { requireSession } from "@/lib/requireSession";
import { listStaffFull } from "@/lib/services/staff";
import { StaffAdminClient } from "@/components/admin/StaffAdminClient";

export const dynamic = "force-dynamic";

export default async function StaffAdminPage() {
  const session = await requireSession();
  if (session.role !== "ADMIN") {
    return <p className="text-sm text-[var(--color-danger)]">You do not have permission to view this page.</p>;
  }
  const staff = await listStaffFull();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Staff Admin</h1>
        <p className="text-sm text-[var(--color-muted)]">Manage staff accounts, roles, and PIN resets.</p>
      </div>
      <StaffAdminClient initialStaff={staff as any} />
    </div>
  );
}
