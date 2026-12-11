# Dumps the Maxford database (uploaded books and pictures are inside it) to <Root>\backups.
# Runs nightly and before every release. Keeps 14 nightly and 5 before-release copies.
param([string]$Root = 'E:\Maxford', [string]$Label = 'nightly')

$ErrorActionPreference = 'Stop'
$line = Get-Content "$Root\shared\.env" | Where-Object { $_ -like 'DATABASE_URL=*' }
$url = [Uri]($line -replace '^DATABASE_URL=', '')
$user, $password = $url.UserInfo -split ':', 2
$env:PGPASSWORD = $password
$file = "$Root\backups\$Label-$(Get-Date -Format 'yyyyMMdd-HHmmss').dump"
& "$Root\tools\pgsql\bin\pg_dump.exe" -h $url.Host -p $url.Port -U $user -Fc -f $file $url.AbsolutePath.TrimStart('/')
if ($LASTEXITCODE -ne 0) { throw "Database backup failed (exit $LASTEXITCODE)." }
$env:PGPASSWORD = ''
$keep = if ($Label -eq 'nightly') { 14 } else { 5 }
Get-ChildItem "$Root\backups\$Label-*.dump" | Sort-Object Name -Descending | Select-Object -Skip $keep | Remove-Item
