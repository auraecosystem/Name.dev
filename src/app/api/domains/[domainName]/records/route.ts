import { apiError, nameComRequest, normalizeDomain, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";

type Context = { params: Promise<{ domainName: string }> };

export async function GET(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    const result = await nameComRequest(`/domains/${encodeURIComponent(domainName)}/records`);
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    const body = await request.json();
    const type = String(body.type || "").toUpperCase();
    const allowed = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA"];
    if (!allowed.includes(type)) return Response.json({ error: "Unsupported DNS record type." }, { status: 400 });
    if (typeof body.answer !== "string" || !body.answer.trim()) return Response.json({ error: "answer is required." }, { status: 400 });
    const ttl = body.ttl === undefined ? 300 : Number(body.ttl);
    if (!Number.isInteger(ttl) || ttl < 300) return Response.json({ error: "TTL must be an integer of at least 300 seconds." }, { status: 400 });
    const record = { host: typeof body.host === "string" ? body.host : "@", type, answer: body.answer.trim(), ttl, ...(body.priority !== undefined ? { priority: Number(body.priority) } : {}) };
    const result = await nameComRequest(`/domains/${encodeURIComponent(domainName)}/records`, {
      method: "POST",
      body: JSON.stringify(record)
    });
    return Response.json(result, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
