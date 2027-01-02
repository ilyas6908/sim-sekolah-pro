<#
.SYNOPSIS
  Sinkronisasi 1-Klik Ekosistem Sekolah:
  SIM Sekolah Pro (Induk) -> 26. SmartEdu One & 28. LAPORAN PIP (+ FOLDER-KHUSUS-GITHUB)

.DESCRIPTION
  Hanya menyalin file modul bersama sesuai allow-list di ecosystem.json.
  File privat seperti seed-data.js, .env, dan .vercel TIDAK PERNAH disalin atau ditimpa.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\sync-ecosystem.ps1 -DryRun
  powershell -ExecutionPolicy Bypass -File scripts\sync-ecosystem.ps1 -SkipDeploy
  powershell -ExecutionPolicy Bypass -File scripts\sync-ecosystem.ps1 -Message "chore: sync shared modules"
#>
param(
  [switch]$DryRun,
  [switch]$SkipPush,
  [switch]$SkipDeploy,
  [switch]$IncludePipUi,
  [switch]$Force,
  [string]$Message = "chore(ecosystem): sync shared modules from sim-sekolah-pro"
)

$ErrorActionPreference = "Stop"

$SimRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$ManifestPath = Join-Path $SimRoot "ecosystem.json"
if (-not (Test-Path $ManifestPath)) {
  throw "ecosystem.json tidak ditemukan di $ManifestPath"
}

$Manifest = Get-Content -Raw $ManifestPath | ConvertFrom-Json
$ParentWorkspace = (Resolve-Path (Join-Path $SimRoot "..\..")).Path
$SmartEduRoot = Join-Path $ParentWorkspace "26.SmartEdu-Claude-Antigravity-Pak-Ilyas"
$PipRoot = Join-Path $ParentWorkspace "28. LAPORAN PIP"
$PipMirrorRoot = Join-Path $PipRoot "FOLDER-KHUSUS-GITHUB"
$VercelCmd = (Get-Command vercel.cmd -ErrorAction SilentlyContinue).Source
if (-not $VercelCmd) { $VercelCmd = (Get-Command vercel -ErrorAction SilentlyContinue).Source }

function Assert-NotBlockedPath([string]$relPath) {
  $norm = $relPath.Replace('\', '/').ToLowerInvariant()
  foreach ($blk in @("seed-data.js", ".env", ".vercel", "gaswebhookurl")) {
    if ($norm -like "*$blk*") {
      throw "PRIVACY GUARD: Diblokir menyalin path sensitif: $relPath"
    }
  }
}

function Sync-FilePair([string]$srcAbs, [string]$dstAbs, [string]$label) {
  Assert-NotBlockedPath $srcAbs
  Assert-NotBlockedPath $dstAbs
  if (-not (Test-Path $srcAbs)) {
    Write-Host "  [SKIP] Sumber tidak ditemukan: $srcAbs" -ForegroundColor Yellow
    return $false
  }
  $srcHash = (Get-FileHash $srcAbs -Algorithm SHA256).Hash
  if (Test-Path $dstAbs) {
    $dstHash = (Get-FileHash $dstAbs -Algorithm SHA256).Hash
    if ($srcHash -eq $dstHash) {
      Write-Host "  [SAME] $label (identik)" -ForegroundColor DarkGray
      return $false
    }
    $srcTime = (Get-Item $srcAbs).LastWriteTimeUtc
    $dstTime = (Get-Item $dstAbs).LastWriteTimeUtc
    if (($dstTime -gt $srcTime) -and (-not $Force)) {
      Write-Host "  [WARN] $label dilewati: target lebih baru ($($dstTime.ToString('u')) > $($srcTime.ToString('u'))). Gunakan -Force bila yakin." -ForegroundColor Yellow
      return $false
    }
  }
  if ($DryRun) {
    Write-Host "  [DRY-RUN] Akan menyalin: $label" -ForegroundColor Cyan
    return $true
  }
  $dstDir = Split-Path -Parent $dstAbs
  if (-not (Test-Path $dstDir)) { New-Item -ItemType Directory -Force -Path $dstDir | Out-Null }
  Copy-Item -Force $srcAbs $dstAbs
  Write-Host "  [SYNC] $label" -ForegroundColor Green
  return $true
}

Write-Host "=== SYNC EKOSISTEM SIM SEKOLAH PRO ===" -ForegroundColor Cyan
if ($DryRun) { Write-Host "Mode: DRY-RUN (tidak mengubah file / git / Vercel)" -ForegroundColor Yellow }

$ChangedTargets = @{}

# 1. Sinkron ke 26. SmartEdu One
if (Test-Path $SmartEduRoot) {
  Write-Host "`n[1/2] Target: 26. SmartEdu One ($SmartEduRoot)" -ForegroundColor White
  $seChanged = $false
  foreach ($item in $Manifest.syncAllowList.'smartedu-one') {
    $s = Join-Path $SimRoot $item.src
    $d = Join-Path $SmartEduRoot $item.dst
    if (Sync-FilePair $s $d "$($item.src) -> $($item.dst)") { $seChanged = $true }
  }
  if ($seChanged) { $ChangedTargets['smartedu-one'] = $SmartEduRoot }
} else {
  Write-Host "`n[1/2] [SKIP] Folder 26. SmartEdu One tidak ditemukan di $SmartEduRoot" -ForegroundColor Yellow
}

# 2. Sinkron ke 28. LAPORAN PIP (+ FOLDER-KHUSUS-GITHUB)
if (Test-Path $PipRoot) {
  Write-Host "`n[2/2] Target: 28. LAPORAN PIP ($PipRoot)" -ForegroundColor White
  $pipChanged = $false
  foreach ($item in $Manifest.syncAllowList.'sim-pip-standalone') {
    $s = Join-Path $SimRoot $item.src
    $d = Join-Path $PipRoot $item.dst
    if (Sync-FilePair $s $d "$($item.src) -> $($item.dst)") { $pipChanged = $true }
    if (Test-Path $PipMirrorRoot) {
      $dm = Join-Path $PipMirrorRoot $item.dst
      [void](Sync-FilePair $s $dm "$($item.src) -> FOLDER-KHUSUS-GITHUB/$($item.dst)")
    }
  }
  if ($IncludePipUi -and $Manifest.optionalUiSync.'sim-pip-standalone') {
    foreach ($item in $Manifest.optionalUiSync.'sim-pip-standalone') {
      $s = Join-Path $SimRoot $item.src
      $d = Join-Path $PipRoot $item.dst
      if (Sync-FilePair $s $d "$($item.src) -> $($item.dst) [UI]") { $pipChanged = $true }
      if (Test-Path $PipMirrorRoot) {
        $dm = Join-Path $PipMirrorRoot $item.dst
        [void](Sync-FilePair $s $dm "$($item.src) -> FOLDER-KHUSUS-GITHUB/$($item.dst) [UI]")
      }
    }
  }
  if ($pipChanged) { $ChangedTargets['sim-pip-standalone'] = $PipRoot }
} else {
  Write-Host "`n[2/2] [SKIP] Folder 28. LAPORAN PIP tidak ditemukan di $PipRoot" -ForegroundColor Yellow
}

if ($DryRun) {
  Write-Host "`nDRY-RUN selesai. Perubahan terdeteksi di: $($ChangedTargets.Keys -join ', ')" -ForegroundColor Cyan
  exit 0
}

# 3. Validasi sintaks JS setelah sinkron
Write-Host "`n[CHECK] Validasi sintaks modul bersama..." -ForegroundColor White
& node --check (Join-Path $SimRoot "src\modules\prota-promes-engine.js")
if ($LASTEXITCODE -ne 0) { throw "Syntax error di prota-promes-engine.js" }
if (Test-Path $SmartEduRoot) {
  & node --check (Join-Path $SmartEduRoot "lib\prota-promes-engine.js")
  if ($LASTEXITCODE -ne 0) { throw "Syntax error di 26.SmartEdu/lib/prota-promes-engine.js" }
}
Get-Content -Raw (Join-Path $SimRoot "pip\src\widgets.js") | & node --input-type=module --check
if ($LASTEXITCODE -ne 0) { throw "Syntax error di pip/src/widgets.js" }
Write-Host "  [OK] Semua cek sintaks lulus." -ForegroundColor Green

# 4. Git commit & push + Vercel deploy hanya untuk repo yang berubah
if (-not $SkipPush) {
  foreach ($key in $ChangedTargets.Keys) {
    $repoDir = $ChangedTargets[$key]
    if (-not (Test-Path (Join-Path $repoDir ".git"))) { continue }
    Write-Host "`n[GIT] Push $key ($repoDir)..." -ForegroundColor Cyan
    if ($key -eq 'smartedu-one') {
      $sePaths = @($Manifest.syncAllowList.'smartedu-one' | ForEach-Object { $_.dst })
      foreach ($p in $sePaths) { if (Test-Path (Join-Path $repoDir $p)) { & git -C $repoDir add $p } }
    } elseif ($key -eq 'sim-pip-standalone') {
      $pipPaths = @($Manifest.syncAllowList.'sim-pip-standalone' | ForEach-Object { $_.dst })
      if ($IncludePipUi -and $Manifest.optionalUiSync.'sim-pip-standalone') {
        $pipPaths += @($Manifest.optionalUiSync.'sim-pip-standalone' | ForEach-Object { $_.dst })
      }
      foreach ($p in $pipPaths) { if (Test-Path (Join-Path $repoDir $p)) { & git -C $repoDir add $p } }
    }
    $diffCheck = & git -C $repoDir diff --cached --name-only
    if (-not $diffCheck) {
      Write-Host "  [SKIP] Tidak ada perubahan staged di $key." -ForegroundColor DarkGray
      continue
    }
    & git -C $repoDir commit -m $Message
    if ($LASTEXITCODE -ne 0) { throw "Git commit gagal di $key" }
    & git -C $repoDir push origin main
    if ($LASTEXITCODE -ne 0) { throw "Git push gagal di $key" }
    Write-Host "  [OK] Pushed $key ke origin/main." -ForegroundColor Green

    if (-not $SkipDeploy -and $VercelCmd -and (Test-Path (Join-Path $repoDir ".vercel"))) {
      Write-Host "[VERCEL] Deploy produksi $key..." -ForegroundColor Cyan
      & $VercelCmd deploy --cwd $repoDir --prod --yes
      if ($LASTEXITCODE -ne 0) { throw "Vercel deploy gagal di $key" }
      Write-Host "  [OK] Deployed $key ke Vercel." -ForegroundColor Green
    }
  }
}

Write-Host "`nSelesai! Seluruh ekosistem yang berubah telah disinkronkan." -ForegroundColor Green
