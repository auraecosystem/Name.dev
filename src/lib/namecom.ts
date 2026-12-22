import "server-only";

const BASE_URLS = {
  sandbox: "https://api.dev.name.com/core/v1",
  production: "https://api.name.com/core/v1"
} as const;

type Environment = keyof typeof BASE_URLS;

function config() {
  const environment = (process.env.NAMECOM_ENV || "sandbox") as Environment;
  const username = process.env.NAMECOM_USERNAME;
  const token = process.env.NAMECOM_API_TOKEN;

  if (!(environment in BASE_URLS)) {
    throw new Error("NAMECOM_ENV must be sandbox or production.");
  }
  if (!username || !token) {
    throw new Error("Name.com credentials are not configured on the server.");
  }
  if (environment === "sandbox" && !username.endsWith("-test")) {
    throw new Error('Sandbox NAMECOM_USERNAME must end with "-test".');
  }
  if (environment === "production" && username.endsWith("-test")) {
    throw new Error("Production username must not end with -test.");
  }

  return {
    baseUrl: BASE_URLS[environment],
    authorization: `Basic ${Buffer.from(`${username}:${token}`).toString("base64")}`
  };
}

export class NameComError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "NameComError";
  }
}

export async function nameComRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const { baseUrl, authorization } = config();
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: authorization,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers
    },
    signal: init.signal ?? AbortSignal.timeout(15_000)
  });

  const raw = await response.text();
  let payload: unknown = {};
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    payload = { message: raw || "Name.com returned an unreadable response." };
  }

  if (!response.ok) {
    const body = payload as { message?: string; details?: unknown };
    throw new NameComError(
      body.message || `Name.com request failed (${response.status}).`,
      response.status,
      body.details
    );
  }
  return payload as T;
}

export function requireAppAccess(request: Request): void {
  const expected = process.env.NAMEDEV_ADMIN_TOKEN;
  if (!expected) {
    throw new Error("NAMEDEV_ADMIN_TOKEN is not configured.");
  }
  const supplied = request.headers.get("x-name-dev-admin-token") || "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !require("node:crypto").timingSafeEqual(a, b)) {
    throw new NameComError("Unauthorized.", 401);
  }
}

export function normalizeDomain(input: unknown): string {
  if (typeof input !== "string") throw new NameComError("domainName must be a string.", 400);
  const domain = input.trim().toLowerCase().replace(/\.$/, "");
  if (domain.length > 253 || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
    throw new NameComError("Enter a valid fully qualified domain name.", 400);
  }
  return domain;
}

export function apiError(error: unknown) {
  if (error instanceof NameComError) {
    return Response.json(
      { error: error.message, details: error.details },
      { status: error.status }
    );
  }
  const message = error instanceof Error ? error.message : "Unexpected server error.";
  const status = message.includes("not configured") ? 503 : 500;
  return Response.json({ error: message }, { status });
}
