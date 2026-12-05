# Security review — 16 September 2026

## Result and scope
Local code, package audit, migration definitions, isolated PostgreSQL tests, authentication/deletion tests, tracked-file credential-pattern scan, and read-only production HTTP/API checks were reviewed. This is not a guarantee of complete security or an authenticated production penetration test. No customer records were modified. Production deployment and database hardening remain pending.

## Fixed locally
- Upgraded SheetJS from vulnerable 0.18.5 to official 0.20.3 (prototype pollution and regular-expression denial-of-service fixes). The npm registry version is stale; the package is pinned to the publisher's tarball with lockfile integrity. [Publisher installation guidance](https://docs.sheetjs.com/docs/getting-started/installation/frameworks/).
- Overrode ExcelJS's vulnerable uuid dependency with CommonJS-compatible 11.1.1. Spreadsheet and report tests and the production build pass. npm audit now reports zero known vulnerabilities; this does not establish absence of undiscovered vulnerabilities.
- Added production Vercel and local Vite headers: deny framing, nosniff, no-referrer (also protects recovery URL referrers), disable unused camera/microphone/geolocation, and constrain object embedding/base URLs. This deliberately limited CSP is not a complete script-execution/XSS policy.
- Added a migration enforcing same-owner relationships on 34 foreign-key links. RLS alone does not stop a user submitting another user's UUID in their own row. The new checks cover inserts and updates, including privileged writes. Existing data is not rewritten; an existing invalid link will need correction before its row can be updated.
- Revoked public schema object-creation privileges from browser roles to protect privileged routines' object resolution.
- Expanded ignored secret-file patterns. Pattern scan of 1,205 tracked files found no matching private keys, secret Supabase keys, service-role JWTs, AWS keys, or GitHub tokens. This was not a full historical secret audit.
- Corrected a stale document regression test that duplicated an import already committed; no contract design changes.

## Verification
- Full regression suite: 129 passed, zero failed after the stale test was fixed.
- Both targeted tenant-security tests passed; the second was added after that suite run. Full migration chain applied on an empty isolated database, all business tables have RLS, 34 ownership triggers installed, authenticated role cannot execute privileged deletion RPC.
- Two-user tests cover reads, writes, updates, deletion isolation, anonymous visibility and cross-owner references. Existing finance, inventory, report escaping, recovery and deletion tests also passed.
- Production build passed, with the existing large-bundle warning.
- Live site returned HTTP 200 with HTTPS/HSTS. Its deployed bundle points to the same backend checked.
- Anonymous GET requests to 24 tables: 23 returned empty arrays; carry-forward table denied access. No business records returned. This does not prove authenticated tenant isolation on the deployed database.
- Live site lacked the added security headers at audit time; they require redeployment.
- Live public Auth settings show sign-up enabled and email auto-confirm disabled. Public sign-up should be disabled for this private business system.

## Apply before client handover
1. In Supabase SQL Editor, run `scripts/security-database-check.sql`. Review RLS flags (all business tables true), privileged function grants (password_verified_delete must not be available to anon/authenticated), bucket visibility and cross-owner link counts (expected zero). This script returns metadata/counts only.
2. Apply `supabase/migrations/202609160001_tenant_reference_security.sql` after the existing migrations. Run the check again. Do not delete or reset accounts or historical money. If existing invalid links are reported, reconcile them explicitly rather than dropping records.
3. Push these changes and redeploy Vercel to activate the dependency fixes and browser headers. Run `node scripts/security-live-check.mjs` from the project directory to repeat the read-only production checks. It reads only the public app credentials from .env and writes a local ignored JSON report.
4. In Supabase Authentication settings, disable **Allow new users to sign up**. Continue creating intended users through the admin dashboard. Existing users can still log in. Check the exact production Site URL and redirect allow-list; remove unused or broad production wildcards while retaining explicitly needed local recovery URLs.
5. Enable MFA for Supabase, Vercel and GitHub administrator accounts; use separate client and maintenance logins. Rotate any still-active passwords previously shared in screenshots. Confirm backups and perform a restore test in a separate project, never over the client's database.
6. With your own test account and a separately authorized test account, verify deployed data isolation and reset/email-change flows. Do not use the client's password or production records for destructive tests.

## Not independently verified
No Supabase management credentials or client sessions were available. Applied production migration versions, authenticated cross-user requests, actual storage policies, admin MFA, backups/restores, Auth rate limits/CAPTCHA, SMTP delivery and production recovery redirects therefore require the checks above. The audit did not run destructive probes, load tests, or publish changes. Email delivery remains dependent on the configured provider. Preserve the separate maintenance-account model: it must not gain access to the client's data merely for testing.
