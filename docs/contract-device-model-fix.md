# Contract device model correction

The printable contract previously contained fixed text FMC920. The IMEI was dynamic, so a contract could show the correct identifier with the wrong model name.

The form and printable document now resolve the device model using the exact trimmed IMEI in the signed-in account's device inventory. Existing contracts can be downloaded with the corrected inventory model without recreating them or changing payments. Unverified legacy model values are not used as a fallback. A uniquely matched model is required for saving or downloading; a previously verified model snapshot can be retained if historical stock is unavailable.

Apply `supabase/migrations/202609270001_contract_device_model.sql`, then push and redeploy. The migration adds a same-owner lookup trigger for future inserts/edits; it does not bulk-update old contracts or financial records. The trigger stores the matched model, inventory ID, and IMEI in contract data. Download old PDFs again after deployment; existing files cannot update themselves.

Regression cases include AP001145's reported IMEI 864035054764932 resolving to 403CD, stale/spoofed models, IMEI changes, conflicting matches, missing inventory, account isolation, and printable HTML showing the resolved model.
