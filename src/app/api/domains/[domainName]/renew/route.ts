import { apiError, nameComRequest, normalizeDomain, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";
type Context = { params: Promise<{ domainName: string }> };

export async function POST(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    const body = await request.json();
    const years = body.years === undefined ? 1 : Number(body.years);
    if (!Number.isInteger(years) || years < 1 || years > 10) {
      return Response.json({ error: "years must be an integer from 1 to 10." }, { status: 400 });
    }
    const payload: { years: number; purchasePrice?: number } = { years };
    if (body.purchasePrice !== undefined) {
      const price = Number(body.purchasePrice);
      if (!Number.isFinite(price) || price <= 0) return Response.json({ error: "purchasePrice must be a positive number." }, { status: 400 });
      payload.purchasePrice = price;
    }
    // For premium renewals, obtain the exact renewalPrice for the same term from Name.com pricing first.
    return Response.json(await nameComRequest(`/domains/${encodeURIComponent(domainName)}:renew`, {
      method: "POST", body: JSON.stringify(payload)
    }), { status: 201 });
  } catch (error) { return apiError(error); }
}
