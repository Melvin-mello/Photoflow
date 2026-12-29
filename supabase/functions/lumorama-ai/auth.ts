import type { AuthenticatedUser } from "./contracts.ts";

export interface AuthConfiguration {
  supabaseURL: string;
  publishableKey: string;
}

export class AuthUnavailableError extends Error {
  constructor() {
    super("Authentication service unavailable.");
    this.name = "AuthUnavailableError";
  }
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");

  if (!header || header.length > 8192) return null;

  const result = /^Bearer ([A-Za-z0-9._-]+)$/i.exec(header);

  if (!result || result[1].length < 20) return null;

  return result[1];
}

export async function authenticate(
  request: Request,
  config: AuthConfiguration,
  transport: typeof fetch = fetch,
): Promise<AuthenticatedUser | null> {
  const token = bearerToken(request);

  if (!token) return null;

  let url: URL;

  try {
    url = new URL(config.supabaseURL);
  } catch {
    throw new AuthUnavailableError();
  }

  if (
    url.protocol !== "https:" ||
    !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
    url.username ||
    url.password ||
    url.port ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    !config.publishableKey ||
    config.publishableKey.startsWith("sb_secret_")
  ) {
    throw new AuthUnavailableError();
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    8000,
  );

  try {
    const response = await transport(
      new URL("/auth/v1/user", url.origin),
      {
        method: "GET",
        headers: {
          apikey: config.publishableKey,
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        redirect: "error",
        signal: controller.signal,
      },
    );

    if (response.status === 401 || response.status === 403) {
      return null;
    }

    if (!response.ok) {
      throw new AuthUnavailableError();
    }

    const data: unknown = await response.json();

    if (
      typeof data !== "object" ||
      data === null ||
      !("id" in data) ||
      typeof data.id !== "string" ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(
        data.id,
      )
    ) {
      throw new AuthUnavailableError();
    }

    if (
      "is_anonymous" in data &&
      data.is_anonymous === true
    ) {
      return null;
    }

    return { id: data.id };
  } catch (error) {
    if (error instanceof AuthUnavailableError) throw error;
    throw new AuthUnavailableError();
  } finally {
    clearTimeout(timer);
  }
}
