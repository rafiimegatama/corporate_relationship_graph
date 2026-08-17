"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ClientApiError } from "@/lib/apiClient";
import { Button } from "@/components/ui/Button";

interface StaffOption {
  id: string;
  name: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [staffId, setStaffId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<StaffOption[]>("/api/staff").then(setStaffList).catch(() => setStaffList([]));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/api/auth/login", { staffId, pin });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-navy)] px-4">
      <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-white p-8 shadow-xl">
        <h1 className="mb-1 text-lg font-semibold text-[var(--color-text)]">Corporate Relationship Graph</h1>
        <p className="mb-6 text-sm text-[var(--color-muted)]">Notary office staff login</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Staff member
            <select className="input" value={staffId} onChange={(e) => setStaffId(e.target.value)} required>
              <option value="" disabled>
                Select your name
              </option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            PIN
            <input
              className="input"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              required
            />
          </label>

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

          <Button type="submit" disabled={loading || !staffId} className="mt-2 justify-center">
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
