import { apiError, nameComRequest, normalizeDomain, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    requireAppAccess(request);
    const body = await request.json();
    if (!Array.isArray(body.domainNames) || body.domainNames.length < 1 || body.domainNames.length > 50) {
      return Response.json({ error: "Provide between 1 and 50 domain names." }, { status: 400 });
    }
    const domainNames = [...new Set(body.domainNames.map(normalizeDomain))];
    const result = await nameComRequest("/domains:checkAvailability", {
      method: "POST",
      body: JSON.stringify({ domainNames, purchaseType: "registration" })
    });
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
