# One-time setup of a Windows server, run as administrator ON the server. Everything lives under <Root>;
# no system-wide installers, PATH changes or restarts, and IIS and other databases are left alone.
#
# Before running, put these in <Root>\downloads: node.zip (Node 22 win-x64), git.zip (MinGit 64-bit),
# pg.zip (PostgreSQL 17 Windows binaries), winsw.exe (WinSW x64), and optionally database.dump
# (pg_dump -Fc --no-owner --no-privileges of an existing database to copy over).
# Copy deploy.ps1 and backup.ps1 to <Root>\deploy.
param(
  [Parameter(Mandatory)][string]$Domain,        # public address, e.g. books.example.com
  [Parameter(Mandatory)][string]$ProxyAddress,  # the only machine allowed to reach the app (the HTTPS proxy)
  [string]$Root = 'E:\Maxford',
  [int]$AppPort = 4000,
  [int]$DbPort = 5432
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

foreach ($name in 'MaxfordPostgres', 'MaxfordApp') {
  if (Get-Service $name -ErrorAction SilentlyContinue) { throw "$name already exists: this server is already set up." }
}
foreach ($p in $AppPort, $DbPort) {
  if (Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue) { throw "Port $p is already in use." }
}

function Check($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)." } }
function Secret { $bytes = New-Object byte[] 24; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); -join ($bytes | ForEach-Object { $_.ToString('x2') }) }

foreach ($folder in 'tools', 'releases', 'shared', 'state', 'logs', 'backups', 'deploy', 'service', 'npm-cache') {
  New-Item -ItemType Directory -Force "$Root\$folder" | Out-Null
}
# Administrators and SYSTEM only; the two service accounts get just what they need below.
# (S-1-5-19 is LocalService, which runs the app; S-1-5-20 is NetworkService, which runs PostgreSQL.)
icacls $Root /inheritance:r /grant '*S-1-5-32-544:(OI)(CI)F' '*S-1-5-18:(OI)(CI)F' "$($env:USERDOMAIN)\$($env:USERNAME):(OI)(CI)F" | Out-Null
icacls $Root /grant '*S-1-5-19:(RX)' '*S-1-5-20:(RX)' | Out-Null

# --- portable tools
Expand-Archive "$Root\downloads\node.zip" "$Root\tools\node-unpacked" -Force
Move-Item (Get-ChildItem "$Root\tools\node-unpacked" -Directory | Select-Object -First 1).FullName "$Root\tools\node"
Remove-Item "$Root\tools\node-unpacked"
Expand-Archive "$Root\downloads\git.zip" "$Root\tools\git" -Force
Expand-Archive "$Root\downloads\pg.zip" "$Root\tools\pg-unpacked" -Force
Move-Item "$Root\tools\pg-unpacked\pgsql" "$Root\tools\pgsql"
Remove-Item "$Root\tools\pg-unpacked" -Recurse -Force

# --- PostgreSQL: its own cluster, reachable from this machine only
$bin = "$Root\tools\pgsql\bin"
$superPassword = Secret
$appPassword = Secret
Set-Content "$Root\shared\pg-superuser.txt" $superPassword -Encoding ascii
& "$bin\initdb.exe" -D "$Root\pgdata" -U postgres -A scram-sha-256 "--pwfile=$Root\shared\pg-superuser.txt" -E UTF8 --locale=C | Out-Null
Check 'initdb'
Add-Content "$Root\pgdata\postgresql.conf" "`nlisten_addresses = '127.0.0.1'`nport = $DbPort`nlogging_collector = on`nlog_filename = 'postgres-%a.log'`nlog_truncate_on_rotation = on"
icacls "$Root\tools" /grant '*S-1-5-19:(OI)(CI)RX' '*S-1-5-20:(OI)(CI)RX' | Out-Null
icacls "$Root\pgdata" /grant '*S-1-5-20:(OI)(CI)F' | Out-Null
& "$bin\pg_ctl.exe" register -N MaxfordPostgres -D "$Root\pgdata" -U 'NT AUTHORITY\NetworkService' -S auto
Check 'pg_ctl register'
Start-Service MaxfordPostgres
foreach ($attempt in 1..30) { Start-Sleep 2; & "$bin\pg_isready.exe" -h 127.0.0.1 -p $DbPort | Out-Null; if ($LASTEXITCODE -eq 0) { break } }
Check 'PostgreSQL start'

$env:PGPASSWORD = $superPassword
& "$bin\psql.exe" -h 127.0.0.1 -p $DbPort -U postgres -v ON_ERROR_STOP=1 -q -c "CREATE ROLE maxford LOGIN PASSWORD '$appPassword'" -c "CREATE DATABASE maxford OWNER maxford ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0"
Check 'creating the database'
$env:PGPASSWORD = $appPassword
if (Test-Path "$Root\downloads\database.dump") {
  & "$bin\pg_restore.exe" -h 127.0.0.1 -p $DbPort -U maxford -d maxford --no-owner --no-privileges --exit-on-error "$Root\downloads\database.dump"
  Check 'restoring the copied database'
  # sign-ins made on the old machine do not carry over
  & "$bin\psql.exe" -h 127.0.0.1 -p $DbPort -U maxford -d maxford -q -c "DO `$`$ BEGIN IF to_regclass('public.sessions') IS NOT NULL THEN DELETE FROM sessions; END IF; END `$`$"
  Check 'clearing old sessions'
}
$env:PGPASSWORD = ''

# --- app settings
Set-Content "$Root\shared\.env" -Encoding ascii -Value @(
  "DATABASE_URL=postgres://maxford:$appPassword@127.0.0.1:$DbPort/maxford"
  "PORT=$AppPort"
  "APP_ORIGINS=https://$Domain"
  'COOKIE_SECURE=true'
  'TRUST_PROXY=true'
  'SERVE_FRONTEND=true'
  'SESSION_TTL_HOURS=168'
  'MAX_IMAGE_MB=25'
  'MAX_AUDIO_MB=25'
  'NODE_ENV=production'
)
icacls "$Root\shared" /grant '*S-1-5-19:(RX)' | Out-Null
icacls "$Root\shared\.env" /grant '*S-1-5-19:R' | Out-Null
icacls "$Root\releases" /grant '*S-1-5-19:(OI)(CI)RX' | Out-Null
icacls "$Root\logs" /grant '*S-1-5-19:(OI)(CI)M' | Out-Null

# --- the app as a Windows service
Copy-Item "$Root\downloads\winsw.exe" "$Root\service\MaxfordApp.exe"
Set-Content "$Root\service\MaxfordApp.xml" -Encoding ascii -Value @"
<service>
  <id>MaxfordApp</id>
  <name>MaxfordApp</name>
  <description>Maxford Global website and API ($Domain)</description>
  <executable>$Root\tools\node\node.exe</executable>
  <arguments>--env-file=$Root\shared\.env src\server.js</arguments>
  <workingdirectory>$Root\current\backend</workingdirectory>
  <depend>MaxfordPostgres</depend>
  <startmode>Automatic</startmode>
  <onfailure action="restart" delay="10 sec"/>
  <logpath>$Root\logs</logpath>
  <log mode="roll-by-size"><sizeThreshold>10240</sizeThreshold><keepFiles>5</keepFiles></log>
</service>
"@
& "$Root\service\MaxfordApp.exe" install
Check 'installing the app service'
sc.exe config MaxfordApp obj= 'NT AUTHORITY\LocalService' password= '""' | Out-Null
Check 'setting the service account'
icacls "$Root\service" /grant '*S-1-5-19:(OI)(CI)RX' | Out-Null

New-NetFirewallRule -DisplayName "Maxford app (from $ProxyAddress only)" -Direction Inbound -Protocol TCP -LocalPort $AppPort -RemoteAddress $ProxyAddress -Action Allow | Out-Null

# --- releases every 3 minutes, a backup every night
$system = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1) -StartWhenAvailable
$shell = 'powershell.exe'
Register-ScheduledTask -TaskPath '\Maxford\' -TaskName 'Release' -Principal $system -Settings $settings `
  -Action (New-ScheduledTaskAction -Execute $shell -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$Root\deploy\deploy.ps1`" -Root `"$Root`"") `
  -Trigger (New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(3) -RepetitionInterval (New-TimeSpan -Minutes 3)) | Out-Null
Register-ScheduledTask -TaskPath '\Maxford\' -TaskName 'Backup' -Principal $system -Settings $settings `
  -Action (New-ScheduledTaskAction -Execute $shell -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$Root\deploy\backup.ps1`" -Root `"$Root`"") `
  -Trigger (New-ScheduledTaskTrigger -Daily -At '02:00') | Out-Null

Write-Output 'Set up. The first release starts within a few minutes of a tested commit on main.'
