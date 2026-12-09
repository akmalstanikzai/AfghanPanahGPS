# RouteCore GPS Management

## Contract document attachments

Contracts support Driving license, Card, Notebook, Driver's picture, and Car
registration files in the private `sahilgps` R2 bucket. Documents appear on the
public QR scan page and stay out of contract printing/PDFs. Complete the backend
setup in [Contract attachments and R2](docs/contract-attachments-r2.md) before use.

## Start locally

1. Add your Supabase URL and publishable key to the single `.env` file.
2. Run `npm install`.
3. Run `npm run dev`.

The app uses Supabase Auth for email/password sign-in. Create a user in Supabase Authentication before logging in.

## Enable customers and transportation companies

Open the Supabase SQL Editor, paste the full contents of `supabase/migrations/202609050001_initial_gps_management.sql`, and run it once. It creates the customer and transportation-company tables, their relationship, indexes, timestamps, and authenticated-user create/read/update/delete policies.

## Transportation-company payments and internal discounts

Run `supabase/migrations/202609080001_company_payments_and_discounts.sql` in the project's Supabase SQL Editor after the existing migrations. The frontend requires this migration before saving contracts with the new accounting fields. It has been tested against an isolated PostgreSQL runtime; applying it to the hosted database requires SQL Editor access.

In Contracts, select the transportation company and choose **Transportation company pays** under **Payment and discount**. Enter a discount in AFN and any amount received now (zero for unpaid). The document still shows the original full contract amount. Finance shows the company balance below the branch/technician balances, with expandable contracts and payment history. Record subsequent receipts there; the system applies them to the oldest unpaid contracts and updates Paid / Partial paid / Unpaid automatically.

Company contracts are excluded from branch debts. Discounts reduce the amount owed, never cash received. Editing a contract preserves its receipts and retires the earlier version from financial totals; renewal creates a separate new balance. Once receipts exist, the payment owner cannot change during editing. Existing records retain their previous accounting responsibility until explicitly edited.

Regression checks: `npm run test:finance` (ledger arithmetic, company transaction migration, and unchanged document output).

## Contract numbering and list display update

Run `supabase/migrations/202609080002_contract_numbering.sql` in Supabase SQL Editor. New records receive a new sequential contract number even when older imported numbers exceed the previous sequence. The frontend no longer submits a manually copied contract number. Existing documents and records are preserved.

Finance now displays each contract underneath its branch/technician group, including paid records when the checkbox is selected. Recent accounting controls use the selected English, Dari, or Pashto language. The document's total-amount cell has extra padding and separate lines for words and numbers; discount and payment-status fields are still excluded from the document.

## Staff Excel tools and availability

Technicians and Employees each provide Export Excel, Download template, and Import Excel. Imports add new records after validation and preview; they do not overwrite existing staff. Duplicate NIDs are rejected. Use text cells for phone numbers and NIDs to retain leading zeros. Photos and document attachments remain managed in the staff form.

Contract technician availability also respects the employee record with the same Tazkira/NID. Inactive entries are dimmed and disabled; suspended entries are hidden. Both technician and matching employee must be active to assign a new contract. Existing contract documents retain their recorded names.

Run `supabase/migrations/202609080006_staff_status.sql` to enable the suspended technician status and enforce availability at the database boundary. Run `npm run test:staff` for import/export and availability checks.

## QR inventory and technician assignments

Run `supabase/migrations/20261204161816_qr_inventory.sql` in this app's Supabase SQL Editor after the existing migrations, then deploy the frontend to Vercel. No new environment variables are needed.

The QR codes page saves batches of one or five codes, lists them in rows, and labels each as Assigned or Unassigned with the technician's name. PNG downloads include the eight-digit number below the QR image. All generated links use `https://verification.panahgps.com/scan/<number>`, including when working locally. Existing saved codes also use this production address when displayed, printed, or downloaded again. Previously downloaded PNGs using localhost or the old Vercel address must be downloaded again to use the new subdomain.

In Inventory, select the QR codes card to view only unassigned codes. In Technicians, use Assign QR codes, or open a technician's profile to assign available codes and return held codes to inventory. Returns preserve assignment history. Database constraints prevent two technicians holding the same code, including concurrent requests. All stock and assignment data remains restricted to its owning account. The separate public `/scan/<number>` page requires no login; the contract-details migration below adds linked contract information.

Codes generated before this migration were not saved; this version manages newly saved codes. To verify the schema and stock rules locally, run `node --test scripts/qr-inventory-db.test.mjs src/lib/qrCodes.test.js`.

## Attach QR codes to contracts and show public details

Run `supabase/migrations/20261204173215_qr_contract_details.sql` after the QR inventory migration, then deploy the frontend. Assign a QR code to the contract's technician first (for a branch-only contract, a technician in that branch), then select its number in the contract editor and save. Existing contracts can be linked through Edit; choosing No QR code and saving removes that term's link.

The public scan page shows the contract's status, days remaining, start and expiry dates, owner name/phone/Tazkira/address, driver name/phone/route/terminal, company name/representative/phone/address, and vehicle plate/registration/type/model/color/capacity/chassis. Anyone with the QR number can read these fields through the public lookup. Status uses Kabul's date; the expiry date is inclusive, with “Expires today” on the final day. The page supports English, Dari and Pashto and refreshes on focus and every minute.

Renewals keep the selected QR code. A future renewal leaves the current term visible until the new term starts; thereafter the new term's dates and details are returned. One code cannot be linked to unrelated contracts or parallel renewal forks. Linked stock cannot be returned or reassigned until its active contract links are removed. Anonymous callers can access only the explicitly listed public fields for one exact QR number; contract tables, raw contract JSON, payment history, account details and staff records remain private. The reference-field migration below adds the device identifiers and calculated remaining balance. The privileged read function is in `qr_private`; keep this schema out of the Supabase Data API's exposed schemas.

Verification: `node --test scripts/qr-contract-db.test.mjs src/lib/contractQr.test.js src/lib/contractEdit.test.js src/lib/qrCodes.test.js`.

## Reference-picture field coverage

Run `supabase/migrations/20261205150136_qr_reference_details.sql` after the earlier QR migrations to include the reference picture's GPS IMEI, device model, GPS SIM number, recorded office address and remaining balance in public verification. Deploy the frontend afterwards. The balance uses the existing accounting rules, including discounts, branch fees, contract receipts and dated group-payment allocation; zero is displayed as Settled. Only this resulting balance is public, with no payment history, account details, raw totals or internal IDs.

Device IMEI and GPS SIM numbers are hidden on the verification page. The public page now covers sticker number, active/expired status, remaining days, duration, start/end dates, elapsed percentage, all seven vehicle fields, device model, transportation company name/representative/phone, driver name, owner name/phone and the office address in the header. Other saved party details are retained. Blank rows and wholly empty detail cards are omitted. Missing balance data is omitted rather than treated as settled.

Not stored separately: a verified official WhatsApp contact/link, a dedicated plate-series/category field (such as مرکزی), and a model-variant field separate from vehicle model/year. The plate-registration and vehicle-model text are shown exactly as entered. The header always shows the Khurshid Plaza office address in Dari, Pashto or English and wraps on small mobile screens. Reference-company branding, address and contact numbers are not copied into this system.
