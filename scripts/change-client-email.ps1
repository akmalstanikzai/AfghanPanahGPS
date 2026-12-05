$ErrorActionPreference = 'Stop'
Write-Host 'Change the EXISTING admin@rayanGPS.af account to info@panahgps.com.'
Write-Host 'This confirms the new email administratively. Verify the client controls that inbox first.'
$confirmation = Read-Host 'Type info@panahgps.com to confirm this exact change'
if ($confirmation -cne 'info@panahgps.com') { throw 'Cancelled. No changes made.' }
$secureKey = Read-Host 'Paste this project service_role key (hidden; never send it in chat)' -AsSecureString
$keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
try {
    $privateKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)
    $privateKey | & node (Join-Path $PSScriptRoot 'change-client-email.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Email update did not complete. Read the message above.' }
} finally {
    $privateKey = $null
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
    $secureKey.Dispose()
}
