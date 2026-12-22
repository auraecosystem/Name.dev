import { randomUUID } from "node:crypto";
import { apiError, nameComRequest, normalizeDomain, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    requireAppAccess(request);
    const body = await request.json();
    const domainName = normalizeDomain(body.domainName);
    const years = body.years === undefined ? 1 : Number(body.years);
    if (!Number.isInteger(years) || years < 1 || years > 10) {
      return Response.json({ error: "years must be an integer from 1 to 10." }, { status: 400 });
    }

    // Re-check purchasability immediately before any purchase operation.
    const availability = await nameComRequest<{ results?: Array<{ domainName: string; purchasable?: boolean; purchaseType?: string; premium?: boolean; purchasePrice?: string }> }>(
      "/domains:checkAvailability",
      { method: "POST", body: JSON.stringify({ domainNames: [domainName], purchaseType: "registration" }) }
    );
    const match = availability.results?.find(item => item.domainName.toLowerCase() === domainName);
    if (!match?.purchasable) {
      return Response.json({ error: "This domain is not currently purchasable for registration.", availability }, { status: 409 });
    }
    if (match.premium || (match.purchaseType && match.purchaseType !== "registration")) {
      return Response.json({ error: "Premium or non-standard acquisition is not enabled in this checkout flow.", availability }, { status: 409 });
    }

    const domain: Record<string, unknown> = { domainName, years, purchaseType: "registration" };
    if (body.tldRequirements !== undefined) {
      if (!body.tldRequirements || typeof body.tldRequirements !== "object" || Array.isArray(body.tldRequirements)) {
        return Response.json({ error: "tldRequirements must be an object." }, { status: 400 });
      }
      domain.tldRequirements = body.tldRequirements;
    }

    const result = await nameComRequest("/domains", {
      method: "POST",
      headers: { "X-Idempotency-Key": randomUUID() },
      body: JSON.stringify({ domain })
    });
    return Response.json(result, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
