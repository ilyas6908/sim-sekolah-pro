# Panduan Sinkronisasi Ekosistem (Opsi C: Lokal 1-Klik + GitHub Actions)

`SIM Sekolah Pro` menjadi **sumber utama (*master*)** untuk modul bersama di:
- **`26. SmartEdu One`** (`lib/prota-promes-engine.js`)
- **`28. LAPORAN PIP`** (`src/widgets.js`, `src/styles.css`, `gas-receiver/Code.gs`)

> **Aturan Privasi Wajib:** File `seed-data.js`, `.env`, dan `.vercel` **selalu diblokir** oleh *Privacy Guard* agar data 55 siswa PIP tidak pernah masuk ke repo publik.

## 1. Pantau dari Dalam Aplikasi (Admin)
Buka menu **Tata Kelola / Cloud & Sinkron → Status Versi Ekosistem** di `SIM Sekolah Pro`. Panel ini membaca `version.json` live dari ketiga aplikasi (`Tersinkron ✓` / `Perlu Update` / `Offline`).

## 2. Mode 1-Klik Lokal (`scripts/sync-ecosystem.ps1`)
```powershell
# Simulasi aman (lihat file apa yang akan disinkronkan):
powershell -ExecutionPolicy Bypass -File scripts\sync-ecosystem.ps1 -DryRun

# Sinkron + uji sintaks + push GitHub + deploy Vercel:
powershell -ExecutionPolicy Bypass -File scripts\sync-ecosystem.ps1 -Message "chore: update shared modules"

# Hanya sinkron lokal + uji tanpa push/deploy:
powershell -ExecutionPolicy Bypass -File scripts\sync-ecosystem.ps1 -SkipPush
```

## 3. Mode Otomatis Cloud (GitHub Actions)
Workflow berada di `.github/workflows/sync-ecosystem.yml`. Agar berjalan otomatis saat push ke `main` (atau tombol **Run workflow** di tab *Actions*):
1. Buka **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Buat token dengan akses **Repository access** ke `26.SmartEdu-Claude-Antigravity-Pak-Ilyas` & `28.-LAPORAN-PIP-SMPN-1-GONDANG` (**Contents: Read and write**).
3. Buka repo `sim-sekolah-pro` → **Settings → Secrets and variables → Actions → New repository secret**.
4. Beri nama **`ECOSYSTEM_SYNC_TOKEN`**, tempel token, klik **Add secret**.
*(Token **tidak pernah** disimpan di dalam kode web/browser.)*
