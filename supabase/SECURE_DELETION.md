# Enable password-protected deletion

1. Apply `migrations/202609090005_secure_deletion.sql` in the Supabase SQL editor after the earlier migrations.
2. Deploy the Edge Function to the same Supabase project:

   `supabase functions deploy secure-delete --project-ref YOUR_PROJECT_REF`

The function uses Supabase-provided SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY environment variables. Never add the service role key to the frontend or Vite environment.

The server verifies the current session, verifies the entered password against that same account, and then calls a service-only transaction. Direct browser deletes are revoked. Linked records block deletion; batches either fully succeed or make no changes. Retry request IDs prevent an uncertain network response from executing the same deletion twice.

Passwords are not logged or stored. The temporary verification session is signed out without signing out the main browser session. Only table names, deleted record IDs, counts, and timestamps are retained in the server-only request log.

After deployment, test with a disposable record: a wrong password must leave it intact; the correct password must remove only the selected record. No live records were deleted during implementation.
