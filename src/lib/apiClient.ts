// Thin fetch wrapper for client components — unwraps the standard
// { success, data, message } / { success, errorCode, message } envelope
// from src/lib/apiResponse.ts so callers just get data or a thrown Error.

export class ClientApiError extends Error {
  constructor(public errorCode: string, message: string, public status: number, public data?: unknown) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.json();
  if (!res.ok || body.success === false) {
    throw new ClientApiError(body.errorCode ?? "UNKNOWN_ERROR", body.message ?? "Permintaan gagal diproses.", res.status, body.data);
  }
  return body.data as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: unknown) => request<T>(url, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(url: string, body?: unknown) => request<T>(url, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
};
