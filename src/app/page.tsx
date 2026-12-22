"use client";

import { useState } from "react";

type AvailabilityResult = {
  domainName: string;
  purchasable?: boolean;
  purchasePrice?: string | number;
  premium?: boolean;
};

export default function Home() {
  const [adminToken, setAdminToken] = useState("");
  const [domain, setDomain] = useState("");
  const [years, setYears] = useState("1");
  const [tldRequirements, setTldRequirements] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [registration, setRegistration] = useState<unknown>(null);
  const [connection, setConnection] = useState<{ ok: boolean; environment?: string; message?: string; response?: unknown } | null>(null);

  async function callApi(path: string, body: unknown, key?: string) {
    const response = await fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-name-dev-admin-token": adminToken,
        ...(key ? { "Idempotency-Key": key } : {})
      },
      body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed.");
    return data;
  }

  async function testConnection() {
    setBusy(true); setError(""); setStatus(""); setConnection(null);
    try {
      const response = await fetch("/api/namecom/hello", { headers: { "x-name-dev-admin-token": adminToken }, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Name.com connection test failed.");
      setConnection(data);
      setStatus("Name.com Core API connection successful.");
    } catch (e) { setError(e instanceof Error ? e.message : "Connection test failed."); }
    finally { setBusy(false); }
  }

  async function checkAvailability() {
    setBusy(true); setError(""); setStatus(""); setRegistration(null); setAvailability(null);
    try {
      const data = await callApi("/api/domains/availability", { domainNames: [domain] });
      const found = data.results?.find((item: AvailabilityResult) => item.domainName.toLowerCase() === domain.trim().toLowerCase());
      setAvailability(found || null);
      setStatus(found?.purchasable ? "Available for standard registration." : "Not purchasable for standard registration.");
    } catch (e) { setError(e instanceof Error ? e.message : "Availability check failed."); }
    finally { setBusy(false); }
  }

  async function registerDomain() {
    if (!availability?.purchasable) return;
    let requirements: Record<string, string> | undefined;
    if (tldRequirements.trim()) {
      try {
        const parsed: unknown = JSON.parse(tldRequirements);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
        requirements = parsed as Record<string, string>;
      } catch { setError("TLD requirements must be a valid JSON object."); return; }
    }
    if (!window.confirm(`Register ${domain} for ${years} year(s) in the configured Name.com environment?`)) return;
    const key = idempotencyKey || crypto.randomUUID();
    setIdempotencyKey(key);
    setBusy(true); setError(""); setStatus("");
    try {
      const data = await callApi("/api/domains", {
        domainName: domain, years: Number(years), ...(requirements ? { tldRequirements: requirements } : {})
      }, key);
      setRegistration(data); setStatus("Registration request accepted by Name.com."); setIdempotencyKey(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Registration failed. Retry will reuse the same idempotency key."); }
    finally { setBusy(false); }
  }

  const clearCheckout = () => { setAvailability(null); setRegistration(null); setIdempotencyKey(null); setError(""); setStatus(""); };

  return <main>
    <div className="eyebrow">Aura Ecosystem · Registrar integration</div>
    <h1>Own your<br/>digital address.</h1>
    <p className="sub">Name.dev is a domain control surface powered by the Name.com Core API. Search first, verify pricing, then register deliberately.</p>
    <section className="panel stack">
      <div><h2>Connection access</h2><p className="muted">Enter the application access token configured by the server operator. It is kept in this page's memory only.</p></div>
      <div><label htmlFor="adminToken">Name.dev access token</label><input id="adminToken" type="password" autoComplete="off" placeholder="Application access token" value={adminToken} onChange={e=>{setAdminToken(e.target.value);setConnection(null);}}/></div>
      <div className="field"><button disabled={busy || !adminToken} onClick={testConnection}>{busy ? "Testing…" : "Test Name.com connection"}</button></div>
      {connection && <pre className="result" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(connection,null,2)}</pre>}
    </section>
    <section className="panel">
      <h2>Find a domain</h2>
      <p className="muted">Check a fully qualified domain name. Availability and pricing can change; the server checks again before registration.</p>
      <div className="field"><input aria-label="Domain name" placeholder="yourbrand.com" value={domain} onChange={e=>{setDomain(e.target.value);clearCheckout();}}/><button disabled={busy || !adminToken || !domain.trim()} onClick={checkAvailability}>{busy ? "Working…" : "Check availability"}</button></div>
      {availability && <div className="result"><div><strong>{availability.domainName}</strong><div className="small">{availability.premium ? "Premium domain" : "Standard registration"}</div></div><div>{availability.purchasePrice !== undefined ? String(availability.purchasePrice) : "Price returned at checkout"}</div></div>}
      {availability?.purchasable && <div className="stack" style={{marginTop:16}}>
        <div className="field"><select aria-label="Registration period" value={years} onChange={e=>{setYears(e.target.value);setIdempotencyKey(null);}}><option value="1">1 year</option><option value="2">2 years</option><option value="3">3 years</option><option value="5">5 years</option><option value="10">10 years</option></select></div>
        <div><label htmlFor="tldRequirements">Registry-specific requirements (optional JSON)</label><input id="tldRequirements" placeholder={'{"X-NICSE-IDNUMBER":"your-valid-id"}'} value={tldRequirements} onChange={e=>{setTldRequirements(e.target.value);setIdempotencyKey(null);}}/><p className="small">Only enter valid information required by the relevant registry. Requirements differ by TLD.</p></div>
        <button disabled={busy} onClick={registerDomain}>Review & register</button>
      </div>}
      {status && <p className="status" role="status">{status}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {registration !== null && <pre className="result" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(registration,null,2)}</pre>}
    </section>
    <section className="panel"><h2>Sandbox first</h2><p className="muted">The default environment is Name.com sandbox. Sandbox registrations do not create public domains or incur production charges. Production requires an explicit server-side environment and credential change.</p></section>
    <footer>Credentials remain on the server. This starter is a single-operator console, not a multi-tenant customer checkout system.</footer>
  </main>;
}
