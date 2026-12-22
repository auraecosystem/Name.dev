import { apiError, nameComRequest, normalizeDomain, requireAppAccess } from "@/lib/namecom";

export const runtime = "nodejs";
type Context = { params: Promise<{ domainName: string }> };

export async function GET(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    return Response.json(await nameComRequest(`/domains/${encodeURIComponent(domainName)}`));
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request, context: Context) {
  try {
    requireAppAccess(request);
    const { domainName: raw } = await context.params;
    const domainName = normalizeDomain(decodeURIComponent(raw));
    const body = await request.json();
    const allowed = ["autorenewEnabled", "locked", "privacyEnabled", "nameservers"];
    const update = Object.fromEntries(Object.entries(body).filter(([key]) => allowed.includes(key)));
    if (!Object.keys(update).length || Object.keys(update).length !== Object.keys(body).length) {
      return Response.json({ error: "Provide only supported domain settings: autorenewEnabled, locked, privacyEnabled, nameservers." }, { status: 400 });
    }
    if (update.nameservers !== undefined && (!Array.isArray(update.nameservers) || !update.nameservers.every(value => typeof value === "string"))) {
      return Response.json({ error: "nameservers must be an array of strings." }, { status: 400 });
    }
    for (const key of ["autorenewEnabled", "locked", "privacyEnabled"]) {
      if (update[key] !== undefined && typeof update[key] !== "boolean") {
        return Response.json({ error: `${key} must be a boolean.` }, { status: 400 });
      }
    }
    return Response.json(await nameComRequest(`/domains/${encodeURIComponent(domainName)}`, {
      method: "PATCH", body: JSON.stringify(update)
    }));
  } catch (error) { return apiError(error); }
}
