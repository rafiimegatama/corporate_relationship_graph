"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { api, ClientApiError } from "@/lib/apiClient";
import { STAFF_ROLES, type StaffRole } from "@/lib/enums";
import { STAFF_ROLE_LABEL_ID } from "@/lib/id";

interface StaffRow {
  id: string;
  name: string;
  role: StaffRole;
  status: "ACTIVE" | "INACTIVE";
}

export function StaffAdminClient({ initialStaff }: { initialStaff: StaffRow[] }) {
  const { showToast } = useToast();
  const [staff, setStaff] = useState(initialStaff);
  const [newName, setNewName] = useState("");
  const [newPin, setNewPin] = useState("");
  const [newRole, setNewRole] = useState<StaffRole>("VIEWER");
  const [creating, setCreating] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await api.post<StaffRow>("/api/staff", { name: newName, pin: newPin, role: newRole });
      setStaff((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
      setNewPin("");
      showToast("Staf berhasil dibuat.");
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Staf tidak dapat dibuat.", "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleRoleChange(id: string, role: StaffRole) {
    try {
      await api.patch(`/api/staff/${id}`, { role });
      setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, role } : s)));
      showToast("Peran berhasil diperbarui.");
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Peran tidak dapat diperbarui.", "error");
    }
  }

  async function handleStatusToggle(id: string, status: "ACTIVE" | "INACTIVE") {
    try {
      await api.patch(`/api/staff/${id}`, { status });
      setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      showToast("Status berhasil diperbarui.");
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Status tidak dapat diperbarui.", "error");
    }
  }

  async function handleResetPin(id: string) {
    const newPin = window.prompt("PIN baru (4-8 digit):");
    if (!newPin) return;
    try {
      await api.patch(`/api/staff/${id}`, { newPin });
      showToast("PIN berhasil direset.");
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "PIN tidak dapat direset.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader title="Staf" />
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] text-left text-xs uppercase text-[var(--color-muted)]">
            <tr>
              <th className="py-2">Nama</th>
              <th className="py-2">Peran</th>
              <th className="py-2">Status</th>
              <th className="py-2">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-b border-[var(--color-border)] last:border-0">
                <td className="py-2">{s.name}</td>
                <td className="py-2">
                  <select className="input w-32" value={s.role} onChange={(e) => handleRoleChange(s.id, e.target.value as StaffRole)}>
                    {STAFF_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {STAFF_ROLE_LABEL_ID[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-2">
                  <Badge status={s.status} />
                </td>
                <td className="py-2">
                  <div className="flex gap-2">
                    <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => handleResetPin(s.id)}>
                      Reset PIN
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-2 py-1 text-xs"
                      onClick={() => handleStatusToggle(s.id, s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE")}
                    >
                      {s.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="max-w-md">
        <CardHeader title="Staf Baru" />
        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Nama
            <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            PIN Awal (4-8 digit)
            <input className="input" value={newPin} onChange={(e) => setNewPin(e.target.value)} required pattern="\d{4,8}" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Peran
            <select className="input" value={newRole} onChange={(e) => setNewRole(e.target.value as StaffRole)}>
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {STAFF_ROLE_LABEL_ID[r]}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={creating}>
            {creating ? "Menyimpan..." : "Simpan Staf"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
