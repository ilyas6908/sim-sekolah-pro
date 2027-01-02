<#
.SYNOPSIS
  Memecah gas/code.gs menjadi 4 file ringan di gas/split/ agar copy-paste ke editor Google Apps Script aman & anti terpotong.
#>
$ErrorActionPreference = "Stop"

$GasDir = Join-Path (Split-Path -Parent $PSScriptRoot) "gas"
$SplitDir = Join-Path $GasDir "split"
$CodePath = Join-Path $GasDir "code.gs"
$SetupPath = Join-Path $GasDir "setup.gs"

if (-not (Test-Path $CodePath)) { throw "gas/code.gs tidak ditemukan: $CodePath" }
if (-not (Test-Path $SetupPath)) { throw "gas/setup.gs tidak ditemukan: $SetupPath" }
if (-not (Test-Path $SplitDir)) { New-Item -ItemType Directory -Force -Path $SplitDir | Out-Null }

$lines = Get-Content -Path $CodePath -Encoding UTF8
$idxUjian = -1
$idxSync = -1

for ($i = 0; $i -lt $lines.Count; $i++) {
  if ($idxUjian -lt 0 -and $lines[$i] -match '^function studentExams_\(') { $idxUjian = $i }
  if ($idxSync -lt 0 -and $lines[$i] -match '^function verifySimSyncAccess_\(') { $idxSync = $i }
}

if ($idxUjian -lt 1 -or $idxSync -le $idxUjian) {
  throw "Batas split (studentExams_ / verifySimSyncAccess_) tidak ditemukan di gas/code.gs"
}

$part1 = ($lines[0..($idxUjian - 1)] -join "`r`n") + "`r`n"
$part2 = ($lines[$idxUjian..($idxSync - 1)] -join "`r`n") + "`r`n"
$part3 = ($lines[$idxSync..($lines.Count - 1)] -join "`r`n") + "`r`n"

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $SplitDir "1_KodeInti.gs"), $part1, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $SplitDir "2_UjianDanLjk.gs"), $part2, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $SplitDir "3_SuratDanSync.gs"), $part3, $utf8NoBom)
Copy-Item -Force $SetupPath (Join-Path $SplitDir "4_Setup.gs")

Write-Host ("Split GAS selesai: 1_KodeInti={0} baris, 2_UjianDanLjk={1} baris, 3_SuratDanSync={2} baris, 4_Setup disalin." -f $idxUjian, ($idxSync - $idxUjian), ($lines.Count - $idxSync)) -ForegroundColor Green
