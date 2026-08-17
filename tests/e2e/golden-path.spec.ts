import { test, expect, Page } from "@playwright/test";

// Full golden-path E2E against the real running app + real Postgres.
// Seeded (global-setup.ts) with Admin (PIN 1234) and the
// Jane -> PT XYZ (100%) -> PT ABC (80%) ownership structure.
// UI text asserted here is Indonesian (P0 Indonesian-language pass) —
// see src/lib/id.ts for the canonical label dictionary these strings mirror.

async function login(page: Page) {
  // The login page fetches the staff list client-side once on mount; in Next
  // dev mode the very first request can hit on-demand compilation, and the
  // page's fetch has no retry. Reloading (goto) refires the fetch, so retry
  // the navigation until the Admin option is present.
  const adminOption = page.locator("select option", { hasText: "Admin" });
  await expect(async () => {
    await page.goto("/login");
    await expect(adminOption).toHaveCount(1, { timeout: 3000 });
  }).toPass({ timeout: 30000 });

  await page.locator("select").selectOption({ label: "Admin" });
  await page.locator('input[type="password"]').fill("1234");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await login(page);
});

test("dashboard shows real, non-zero seeded counts linking to underlying data", async ({ page }) => {
  // Total Entitas card = 5 seeded entities; links to /entities.
  const totalEntities = page.getByRole("link", { name: /Total Entitas/ });
  await expect(totalEntities).toContainText("5");
  await totalEntities.click();
  await expect(page).toHaveURL(/\/entities$/);
  await expect(page.getByRole("heading", { name: "Cari Entitas" })).toBeVisible();
});

test("create a new entity via the UI", async ({ page }) => {
  const name = `E2E Person ${Date.now()}`;
  await page.goto("/entities/new");
  await page.locator("select").selectOption("PERSON");
  await page.getByLabel(/Nama Tampilan/).fill(name);
  await page.getByRole("button", { name: "Simpan Entitas" }).click();
  // Redirects to the new entity's detail page showing its name.
  await expect(page.getByRole("heading", { name })).toBeVisible();
});

test("full relationship lifecycle: create -> add evidence -> verify evidence -> verify relationship", async ({ page }) => {
  const companyName = `E2E Holdco ${Date.now()}`;

  // A fresh company to own PT ABC, so this test never collides with seed data.
  await page.goto("/entities/new");
  await page.locator("select").selectOption("COMPANY");
  await page.getByLabel(/Nama Tampilan/).fill(companyName);
  await page.getByRole("button", { name: "Simpan Entitas" }).click();
  await expect(page.getByRole("heading", { name: companyName })).toBeVisible();

  // Create a SHAREHOLDER_OF relationship: new company -> PT ABC, 55%.
  await page.goto("/relationships/new");
  await page.locator("select").first().selectOption("SHAREHOLDER_OF");

  // Source picker.
  const sourceInput = page.getByPlaceholder("Cari nama entitas, identifier, atau referensi...").first();
  await sourceInput.fill(companyName);
  await page.getByRole("button", { name: new RegExp(companyName) }).click();

  // Target picker (now the first remaining search input).
  const targetInput = page.getByPlaceholder("Cari nama entitas, identifier, atau referensi...").first();
  await targetInput.fill("PT ABC");
  await page.getByRole("button", { name: /PT ABC/ }).first().click();

  await page.getByLabel(/Persentase Kepemilikan/).fill("55");
  await page.getByRole("button", { name: "Simpan Hubungan" }).click();

  // Lands on relationship detail, status Belum Diverifikasi.
  await expect(page.getByText("Belum Diverifikasi").first()).toBeVisible();

  // Add evidence (open the form, fill, submit — both buttons share the
  // name because the collapsed button is replaced by the form's submit).
  await page.getByRole("button", { name: "Hubungkan Bukti" }).click();
  await page.getByLabel(/Referensi dokumen/).fill("Akta E2E No. 1/2026");
  await page.getByRole("button", { name: "Hubungkan Bukti" }).click();

  // Verify the evidence, scoped to its own row (the relationship-level
  // Verifikasi button also exists on this page and renders earlier in the DOM).
  const evidenceRow = page.locator("li", { hasText: "Akta E2E No. 1/2026" });
  await evidenceRow.getByRole("button", { name: "Verifikasi", exact: true }).click();
  // After refresh the row shows Terverifikasi and its Verifikasi button is gone.
  await expect(evidenceRow.getByText("Terverifikasi")).toBeVisible();
  await expect(evidenceRow.getByRole("button", { name: "Verifikasi", exact: true })).toHaveCount(0);

  // With verified evidence present, verify the relationship itself. The
  // relationship-level Verifikasi (in the Status Verifikasi card) renders
  // before the Bukti Pendukung card, so it is the first remaining button.
  await page.getByRole("button", { name: "Verifikasi", exact: true }).first().click();
  // The relationship status badge in the header should reach Terverifikasi.
  // Not exact-matched: the Badge renders an icon glyph (✓) as a sibling text
  // node before the label, so the element's full text content is "✓Terverifikasi".
  await expect(page.getByText("Terverifikasi").first()).toBeVisible();
});

test("ownership page shows the calculated 80% indirect chain for PT ABC", async ({ page }) => {
  await page.goto("/ownership");
  await page.getByPlaceholder("Cari nama entitas, identifier, atau referensi...").fill("PT ABC");
  await page.getByRole("button", { name: /PT ABC/ }).first().click();

  // Direct owner PT XYZ at 80%, and Jane Doe calculated indirect at 80%.
  await expect(page.getByText("Kepemilikan Tidak Langsung (Dihitung)")).toBeVisible();
  await expect(page.getByText("Jane Doe").first()).toBeVisible();
  await expect(page.getByText(/80\.00%|80%/).first()).toBeVisible();
});

test("graph explorer renders nodes for a focused entity", async ({ page }) => {
  await page.goto("/graph");
  await page.getByPlaceholder("Cari nama entitas, identifier, atau referensi...").fill("PT ABC");
  await page.getByRole("button", { name: /PT ABC/ }).first().click();
  // React Flow renders nodes with the .react-flow__node class once loaded.
  await expect(page.locator(".react-flow__node").first()).toBeVisible({ timeout: 20000 });
  // Focus node + its neighbors (PT XYZ owner, director, PT DEF, etc.) — at
  // least 3 nodes at the default depth. Exact count varies with seed +
  // any relationships created earlier in this run, so assert a floor.
  await expect
    .poll(async () => page.locator(".react-flow__node").count(), { timeout: 20000 })
    .toBeGreaterThanOrEqual(3);
});

// P0-specific: graph relationship-type filter chips are Indonesian-labeled
// and toggle correctly (Step 7 / acceptance criteria "graph relationship
// filters work").
test("graph relationship-type filter toggles and shows an active-filter indicator", async ({ page }) => {
  await page.goto("/graph");
  await page.getByPlaceholder("Cari nama entitas, identifier, atau referensi...").fill("PT ABC");
  await page.getByRole("button", { name: /PT ABC/ }).first().click();
  await expect(page.locator(".react-flow__node").first()).toBeVisible({ timeout: 20000 });

  await page.getByRole("button", { name: "Pemegang Saham", exact: true }).click();
  await expect(page.getByText("Filter aktif")).toBeVisible();
  await expect(page.getByText("Hapus semua")).toBeVisible();

  await page.getByText("Hapus semua").click();
  await expect(page.getByText("Filter aktif")).toHaveCount(0);
});
