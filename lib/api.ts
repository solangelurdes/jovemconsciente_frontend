const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- os componentes antigos de components_web não indicam o tipo
export async function apiFetch<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + endpoint, { credentials: "include", ...options });
  } catch {
    throw new ApiError(0, "Não foi possível contactar o servidor. Verifique a ligação.");
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? body?.message ?? "Ocorreu um erro inesperado");
  }
  return body as T;
}

export function apiSend<T = { message: string }>(method: string, endpoint: string, data?: unknown) {
  return apiFetch<T>(endpoint, {
    method,
    ...(data !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  });
}

export const fileUrl = (path: string) => `${API_URL}/${path}`;

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Ocorreu um erro inesperado";
