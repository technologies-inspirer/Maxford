# Pull-based release for the Maxford server. A scheduled task runs this every few minutes: when main has a new
# commit whose CI job passed, it builds that commit in its own folder, backs up and updates the database,
# switches the app to it and checks it answers. If it does not answer, the previous release is put back.
# Nothing outside <Root> is touched, and only the MaxfordApp service is restarted.
#
#   deploy.ps1                 deploy the newest tested commit on main, if any
#   deploy.ps1 -Sha <commit>   deploy (or go back to) one commit by hand; also retries a failed one
param([string]$Sha = '', [string]$Root = 'E:\Maxford')

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'

$repository = 'technologies-inspirer/Maxford'
$job = 'maxford-tests'                       # the job name in .github/workflows/ci.yml
$node = "$Root\tools\node"
$git = "$Root\tools\git\cmd\git.exe"
$repo = "$Root\repo"
$releases = "$Root\releases"
$current = "$Root\current"
$state = "$Root\state"
$envFile = "$Root\shared\.env"
$port = 4000
$log = "$Root\logs\deploy.log"

function Note($text) { Add-Content $log ("{0:yyyy-MM-dd HH:mm:ss}  {1}" -f (Get-Date), $text); Write-Output $text }

# Runs a program, keeps its output in the log and stops the release when it fails.
function Run([string]$folder, [string]$program, [string[]]$arguments) {
  Push-Location $folder
  try {
    $ErrorActionPreference = 'Continue'      # PowerShell 5.1 treats any stderr line as an error otherwise
    & $program @arguments 2>&1 | ForEach-Object { "$_" } | Add-Content $log
    if ($LASTEXITCODE -ne 0) { throw "$program $($arguments -join ' ') failed (exit $LASTEXITCODE); see $log" }
  } finally { Pop-Location }
}

function Healthy {
  foreach ($attempt in 1..30) {
    Start-Sleep -Seconds 2
    try {
      if ((Invoke-RestMethod "http://127.0.0.1:$port/api/health" -TimeoutSec 5).ok -and
          (Invoke-WebRequest "http://127.0.0.1:$port/Maxford/" -UseBasicParsing -TimeoutSec 10).StatusCode -eq 200) { return $true }
    } catch { }
  }
  return $false
}

function Switch-To($folder) {
  Stop-Service MaxfordApp -ErrorAction SilentlyContinue
  if (Test-Path $current) { [IO.Directory]::Delete($current) }     # removes the junction only, never its target
  New-Item -ItemType Junction -Path $current -Target $folder | Out-Null
  # the app runs as LocalService and must be able to read the junction itself, not only its target
  icacls $current /grant '*S-1-5-19:(RX)' /L | Out-Null
  Start-Service MaxfordApp
}

$mutex = New-Object Threading.Mutex($false, 'Global\MaxfordDeploy')
if (-not $mutex.WaitOne(0)) { Write-Output 'A release is already running.'; return }
try {
  $env:Path = "$node;$(Split-Path $git);$env:Path"
  $env:npm_config_cache = "$Root\npm-cache"
  $gitOptions = @('-c', 'safe.directory=*', '-c', 'core.autocrlf=false', '-c', 'core.longpaths=true')

  $manual = [bool]$Sha
  if (-not $manual) {
    $line = & $git @gitOptions ls-remote "https://github.com/$repository.git" refs/heads/main
    if ($LASTEXITCODE -ne 0 -or -not $line) { throw 'Could not read main from GitHub.' }
    $Sha = ($line -split '\s+')[0]
    $deployed = Get-Content "$state\deployed.txt" -ErrorAction SilentlyContinue
    $failed = Get-Content "$state\failed.txt" -ErrorAction SilentlyContinue
    if ($Sha -eq $deployed -or $Sha -eq $failed) { return }

    $checks = Invoke-RestMethod "https://api.github.com/repos/$repository/commits/$Sha/check-runs?check_name=$job" -Headers @{ 'User-Agent' = 'maxford-deploy' }
    $run = $checks.check_runs | Sort-Object started_at | Select-Object -Last 1
    if (-not $run -or $run.status -ne 'completed') { return }       # still testing: look again next time
    if ($run.conclusion -ne 'success') {
      Set-Content "$state\failed.txt" $Sha
      Note "Not deploying $Sha : CI ended with '$($run.conclusion)'."
      return
    }
  }

  Note "Releasing $Sha"
  try {
    if (-not (Test-Path "$repo\.git")) {
      Run $Root $git ($gitOptions + @('init', '-q', $repo))
      Run $repo $git ($gitOptions + @('remote', 'add', 'origin', "https://github.com/$repository.git"))
    }
    Run $repo $git ($gitOptions + @('fetch', '-q', '--depth', '1', 'origin', $Sha))
    $full = (& $git @gitOptions -C $repo rev-parse FETCH_HEAD).Trim()
    $release = "$releases\$($full.Substring(0, 12))"
    $previous = if (Test-Path $current) { (Get-Item $current).Target | Select-Object -First 1 }

    if ($release -ne $previous) {
      if (Test-Path $release) { Remove-Item $release -Recurse -Force }
      Run $repo $git ($gitOptions + @('worktree', 'prune'))
      Run $repo $git ($gitOptions + @('worktree', 'add', '-q', '--detach', $release, $full))
      Run $release "$node\npm.cmd" @('ci', '--no-audit', '--no-fund')
      Run $release "$node\npm.cmd" @('run', 'build')
      Run "$release\backend" "$node\npm.cmd" @('ci', '--omit=dev', '--no-audit', '--no-fund')
    }

    & "$Root\deploy\backup.ps1" -Root $Root -Label 'before-release'
    Run "$release\backend" "$node\node.exe" @("--env-file=$envFile", 'scripts/migrate.js')
    Run "$release\backend" "$node\node.exe" @("--env-file=$envFile", 'scripts/seed.js')

    Switch-To $release
    if (-not (Healthy)) {
      if ($previous -and $previous -ne $release) { Switch-To $previous; Note "Put back $previous" }
      throw 'The new release did not answer its health check.'
    }
  } catch {
    Set-Content "$state\failed.txt" $Sha
    Note "FAILED $Sha : $($_.Exception.Message)"
    throw
  }

  Set-Content "$state\deployed.txt" $full
  Remove-Item "$state\failed.txt" -ErrorAction SilentlyContinue
  Note "Live: $full"

  # keep the three newest releases (the live one is always among them or skipped)
  Get-ChildItem $releases -Directory | Sort-Object CreationTime -Descending | Select-Object -Skip 3 |
    Where-Object { $_.FullName -ne $release } | ForEach-Object { Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
  Run $repo $git ($gitOptions + @('worktree', 'prune'))
} finally {
  $mutex.ReleaseMutex()
}
