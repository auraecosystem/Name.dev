import { apiError, nameComRequest, normalizeDomain, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";
type Context = { params: Promise<{ domainName: string; recordId: string }> };

export async function PUT(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw, recordId } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    if (!/^\d+$/.test(recordId)) return Response.json({ error: "Invalid record ID." }, { status: 400 });
    const body = await request.json();
    const result = await nameComRequest(`/domains/${encodeURIComponent(domainName)}/records/${recordId}`, {
      method: "PUT", body: JSON.stringify(body)
    });
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw, recordId } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    if (!/^\d+$/.test(recordId)) return Response.json({ error: "Invalid record ID." }, { status: 400 });
    const result = await nameComRequest(`/domains/${encodeURIComponent(domainName)}/records/${recordId}`, { method: "DELETE" });
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
