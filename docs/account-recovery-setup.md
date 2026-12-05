# Afghan Panah account access

The login footer now reads Afghan Panah. Account settings is in the dashboard sidebar. These changes update the existing Supabase user; they do not create a new user or move the user's business data.

## Production setup
1. Deploy this app.
2. Supabase Authentication > URL Configuration: set Site URL to https://sahil-gps.vercel.app/ and add https://sahil-gps.vercel.app/?auth=recovery and https://sahil-gps.vercel.app/ to allowed Redirect URLs. Add your actual local development root and its ?auth=recovery URL only if testing locally. Use the corresponding domain if the production domain changes.
3. Configure a custom SMTP sender in Supabase Authentication. Enter the email provider host, port, username, password, verified sender address, and sender name Afghan Panah. Keep SMTP secrets in Supabase, never in VITE variables. Supabase's default sender is restricted to project team addresses and is not suitable for customer email delivery.
4. Keep Secure email change enabled: confirm using both the old and new inboxes. Keep the default recovery and change-email templates' ConfirmationURL links; the provider handles the tokens. You may brand their subject and text Afghan Panah.
5. Set the server-side minimum password length to at least 8, matching the app. If you enable additional secure-password-change/reauthentication requirements, validate that configuration before release; provider errors are shown by the app.
6. Test with an account you control: send a reset email, open it, set matching passwords, sign in with the new password, verify the old password fails. Repeat using an expired/used link. Test email change with both inboxes and confirm the existing contracts and balances remain attached to the same account.

## Client procedure
Administrator-managed recovery: the public Forgot password option has been removed. The administrator sends a recovery email to the existing user through Supabase Auth. The client opens the newest link, sets the password twice, then signs in. The app retains the PASSWORD_RECOVERY handler for these links. Email delivery still requires a working sender; disabling custom SMTP restores the restricted default Supabase sender, not unrestricted email delivery.

Change password while signed in: Account settings > enter current password and the new password twice > Change password. Sign in again afterwards.

Change email: Account settings > Change email > current password and new email > Send confirmation. Complete the email confirmations. Then use the new email and existing password. Until confirmation completes, follow Supabase's confirmation instructions rather than assuming the new address is active.

If the client loses access to their email, self-service email recovery is unavailable. The project administrator must verify the client's identity and help restore access through Supabase Auth administration. Do not create a replacement user: business records are owned by the original user ID. Never ask the client to send their password.

Local tests verify auth calls and validation; production email delivery and project configuration require the live smoke test above. No production account credentials were changed during development.

Sources: https://supabase.com/docs/guides/auth/auth-smtp ; https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail ; https://supabase.com/docs/reference/javascript/auth-updateuser
