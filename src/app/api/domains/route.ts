import { apiError, nameComRequest, normalizeDomain, requireAppAccess, NameComError } from "@/lib/namecom";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    requireAppAccess(request);
    const url = new URL(request.url);
    const page = Math.max(1, Math.min(10000, Number(url.searchParams.get("page") || 1)));
    const perPage = Math.max(1, Math.min(100, Number(url.searchParams.get("perPage") || 50)));
    if (!Number.isInteger(page) || !Number.isInteger(perPage)) {
      return Response.json({ error: "page and perPage must be integers." }, { status: 400 });
    }
    return Response.json(await nameComRequest(`/domains?page=${page}&perPage=${perPage}`));
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    requireAppAccess(request);
    const body = await request.json();
    const domainName = normalizeDomain(body.domainName);
    const years = body.years === undefined ? 1 : Number(body.years);
    if (!Number.isInteger(years) || years < 1 || years > 10) {
      return Response.json({ error: "years must be an integer from 1 to 10." }, { status: 400 });
    }
    const idempotencyKey = request.headers.get("idempotency-key");
    if (!idempotencyKey || idempotencyKey.length > 128) {
      throw new NameComError("A valid Idempotency-Key header is required for registration.", 400);
    }

    const availability = await nameComRequest<{ results?: Array<{ domainName: string; purchasable?: boolean; purchaseType?: string; premium?: boolean }> }>(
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
    if (body.tldRequirements !== undefined && (!body.tldRequirements || typeof body.tldRequirements !== "object" || Array.isArray(body.tldRequirements))) {
      return Response.json({ error: "tldRequirements must be an object." }, { status: 400 });
    }

    const payload = {
      domain: { domainName },
      years,
      purchaseType: "registration",
      ...(body.tldRequirements !== undefined ? { tldRequirements: body.tldRequirements } : {})
    };
    const result = await nameComRequest("/domains", {
      method: "POST",
      headers: { "X-Idempotency-Key": idempotencyKey },
      body: JSON.stringify(payload)
    });
    return Response.json(result, { status: 201 });
  } catch (error) { return apiError(error); }
}
