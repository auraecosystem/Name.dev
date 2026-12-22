import { apiError, nameComRequest, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Verify server-side authentication and connectivity to the configured Name.com Core API. */
export async function GET(request: Request) {
  try {
    requireAppAccess(request);
    const response = await nameComRequest<unknown>("/hello", { method: "GET" });
    return Response.json({
      ok: true,
      environment: process.env.NAMECOM_ENV || "sandbox",
      message: "Name.com Core API connection successful.",
      response
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error);
  }
}
