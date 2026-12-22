# Name.dev

A server-side Name.com Core API integration for the Aura Ecosystem. The application provides domain availability checks, registration, domain status/settings, renewals, and DNS record management.

## Stack

- Next.js App Router + TypeScript
- Name.com Core API v1
- Server-side HTTP Basic authentication
- Sandbox-first configuration

## Local setup

1. Install Node.js 20.9+.
2. Copy `.env.example` to `.env.local`.
3. Set `NAMECOM_USERNAME` to your Name.com sandbox username with the `-test` suffix.
4. Set `NAMECOM_API_TOKEN` to your sandbox API token.
5. Generate `NAMEDEV_ADMIN_TOKEN` with `openssl rand -hex 32`.
6. Run:

```bash
npm install
npm run dev
```

Open http://localhost:3000 and enter the `NAMEDEV_ADMIN_TOKEN` value in the console.

## Environment variables

| Variable | Description |
|---|---|
| `NAMECOM_ENV` | `sandbox` (default) or `production` |
| `NAMECOM_USERNAME` | Name.com API username; sandbox requires the `-test` suffix |
| `NAMECOM_API_TOKEN` | Name.com API token; never expose to browser code |
| `NAMEDEV_ADMIN_TOKEN` | Random server-side access token required by all API routes |

Production must use `NAMECOM_ENV=production` with production credentials. Do not switch environments until sandbox verification is complete.

## API routes

All routes require `x-name-dev-admin-token`.

- `GET /api/namecom/hello` — verify the configured Name.com Core API credentials and connectivity. The dashboard exposes this as **Test Name.com connection**.

- `GET /api/domains?page=1&perPage=50` — list account domains.
- `POST /api/domains/availability` — check 1–50 fully qualified domains using `domains:checkAvailability`, scoped to standard registration.
- `POST /api/domains` — rechecks availability and registers a domain. Requires `Idempotency-Key`; premium and non-registration purchases are blocked.
- `GET /api/domains/:domainName` — retrieve domain status and expiry details.
- `PATCH /api/domains/:domainName` — update supported settings: autorenew, transfer lock, privacy, and nameservers.
- `POST /api/domains/:domainName/renew` — renew an existing domain. Premium renewals require the exact `purchasePrice` returned by Name.com pricing for the same term.
- `GET /api/domains/:domainName/records` — list DNS records.
- `POST /api/domains/:domainName/records` — create a DNS record.
- `PUT /api/domains/:domainName/records/:recordId` — update a DNS record.
- `DELETE /api/domains/:domainName/records/:recordId` — delete a DNS record.

The UI includes an explicit confirmation step before initial registration. The registration API independently checks availability immediately before purchase and forwards the idempotency key to Name.com.

## Security and production hardening

This is an initial single-operator starter. Before offering it to customers:
- Replace the shared admin token with your application's authenticated user/session model, authorization policies, CSRF protections where applicable, and per-user rate limits.
- Store Name.com credentials in a managed secret store.
- Add audit logging, persisted checkout state, customer/contact ownership, price display and acceptance, and webhook/event reconciliation.
- Validate TLD-specific requirements against Name.com registry documentation. Do not use placeholder identity data.
- Add DNS record schema validation per record type and ownership checks.
- Add automated unit, route, and sandbox integration tests.
- Never log authorization headers, API tokens, or customer identity documents.
- Add explicit confirmation workflows around renewal and destructive DNS/settings changes before exposing those operations in a customer-facing UI.

## Verification

`npm run typecheck` and `npm run build` are the expected local checks. They have not been run in this GitHub-only editing session. Sandbox credentials are required for live API verification.

## API references

- https://docs.name.com/api/v1/overview
- https://docs.name.com/api/v1/reference/domains/check-availability
- https://docs.name.com/api/v1/reference/domains/create-domain
- https://docs.name.com/api/v1/reference/domains/renew-domain
- https://docs.name.com/resources/faq
