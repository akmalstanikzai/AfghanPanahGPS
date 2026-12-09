# Contract documents in Cloudflare R2

The bucket is `sahilgps`. Keep its Public Development URL disabled and do not
connect a public custom domain. No R2 CORS policy is needed: uploads pass through
the backend, and documents are opened with short-lived signed GET links.

## 1. Create the R2 credentials

In Cloudflare **R2 Object Storage → Overview → Manage API Tokens**, create an
account API token named `sahilgps-contract-files`. Choose **Object Read & Write**
and apply it only to `sahilgps`. Securely save the **Access Key ID**, **Secret
Access Key**, and the **S3 endpoint** shown in Cloudflare. The secret is shown
only once. Use the endpoint exactly as provided, including a jurisdiction
subdomain if applicable; do not include the bucket name in the endpoint.

Reference: https://developers.cloudflare.com/r2/api/tokens/

## 2. Add backend secrets in this application's Supabase project

Open **Edge Functions → Secrets** and add:

| Name | Value |
| --- | --- |
| `R2_BUCKET_NAME` | `sahilgps` |
| `R2_ENDPOINT` | The S3 endpoint, usually `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID` | The Access Key ID from the new R2 token |
| `R2_SECRET_ACCESS_KEY` | The Secret Access Key from the new R2 token |

Do not paste secrets into chat, source files, or frontend `VITE_` variables.
Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` automatically to deployed Edge Functions.

## 3. Install the database migration

In the same Supabase project's **SQL Editor**, run
`supabase/migrations/20261209154809_contract_attachments.sql` after all existing
migrations. It adds the attachment table, ownership checks, and a service-only
QR lookup. Keep `qr_private` out of the Data API's exposed schemas.

Alternatively, use the project's normal migration deployment process.

## 4. Deploy the backend and frontend

Deploy the complete `supabase/functions/contract-attachments` directory,
including `index.ts`, `handler.js`, and `storage.js`. The gateway JWT check must
be **off for this function** because its public QR read action requires no login.
The function itself verifies the Supabase user and contract ownership for every
management action; public callers can only request the files for one exact QR
number. Do not change JWT settings for any other function.

Using a current Supabase CLI, after linking the correct project:

```sh
supabase functions deploy contract-attachments --no-verify-jwt
```

If using the Dashboard editor, create `contract-attachments`, add all three files,
deploy, and disable **Verify JWT with legacy secret** in that function's settings.
Then deploy the updated frontend with its existing Supabase URL and publishable
key. No extra frontend environment variables are required.

## Use

At the end of the contract form, **Contract documents** provides one upload
placeholder per category. Select files before saving a new contract or renewal;
previews appear immediately, and the files upload after the contract is saved.
Failed uploads remain selected with an **Upload selected files** retry button.
Existing saved contracts allow immediate attachment management when viewed or edited. Each category
accepts multiple JPG, PNG, WebP, or PDF files, up to 10 MiB (shown as 10 MB in the
UI) each. On saved contracts, uploads and removals take effect immediately,
independently of Save contract. Removal asks for confirmation. The backend verifies file signatures,
size, user identity, and contract ownership and generates unique object keys.

Categories: Driving license, Card, Notebook, Driver's picture, Car registration.
Card and Notebook intentionally retain these English labels in all languages.

The QR scan page displays image previews and opens images and PDFs in an on-page
viewer without requiring login. Close the viewer or press Escape to return to
the details; document clicks do not navigate to R2 or open another tab.
Anyone who obtains the QR number/link can view the files.
Signed links expire after five minutes; the gallery refreshes every minute and
when the browser regains focus. Refresh documents renews them manually.
Already downloaded copies cannot be revoked by removing an attachment.

Attachments belong to the individual contract term. A renewal starts with no
inherited attachments; select its own files in the form. The scan page selects the same term
as the contract details: a future renewal does not replace today's term until
its start date. Deactivated/unlinked contracts have no public file lookup.

Documents are outside the printable contract DOM and excluded from browser
printing, contract printing, and generated contract PDFs. They do not modify
the contract's page layout. Remove attachments before deleting their contract;
the database blocks contract deletion while attachments exist to prevent orphaned
R2 objects. Do not delete R2 objects manually during normal use.

## Verify after deployment

1. Save/open a contract linked to a QR code; upload an image and a PDF under the
   correct categories. Refresh and reopen the contract; both files should remain.
2. Scan the QR in a private browser window without signing in. Confirm the image
   preview and PDF link open. Confirm another contract's files are not shown.
3. Print/download the contract: no attachment images, filenames, or extra pages
   should appear.
4. Remove a file, refresh the scan page, and confirm it disappears. The R2 object
   should also be removed. Already downloaded copies remain with their recipients.
5. Confirm an unsigned upload/removal request is rejected and another account
   cannot manage this contract's files.

Local checks: `node --test scripts/contract-attachments.test.mjs scripts/contract-attachments-db.test.mjs`, then `npm run build`.

## Troubleshooting

- **Documents could not be loaded:** check the migration and function deployment.
- **File storage is not connected yet:** add the four R2 secrets above.
- **Storage error:** check the endpoint and bucket-scoped R2 credentials.
- **HTTP 401 when viewing publicly:** turn off the gateway JWT check for only
  `contract-attachments`; public QR viewing intentionally has no session token.
- **No public files after renewal:** upload documents to the term currently
  selected on the scan page. They are not automatically copied between terms.
