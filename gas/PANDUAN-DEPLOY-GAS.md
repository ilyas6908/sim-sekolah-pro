# Panduan Pemasangan Backend Google Apps Script Terpadu (`SIM Sekolah Pro v3.1.0`)

Folder `gas/` memuat 3 skrip backend terpadu siap pasang ke Google Apps Script / Google Sheets sekolah Anda:

1. Buka [script.google.com](https://script.google.com) dan buat proyek baru *(atau dari Google Spreadsheet → **Ekstensi > Apps Script**)*.
2. Salin **3 berkas** dari folder `gas/` ke editor Apps Script:
   - **`code.gs`** (ganti isi `Code.gs` bawaan — mencakup modul CBT, LJK OMR, dan endpoint snapshot **`SimProSnapshots`** `simSnapshotSave` & `simSnapshotGet`)
   - **`setup.gs`** (buat Script baru bernama `setup`)
   - **`ljk-service.gs`** (buat Script baru bernama `ljk-service`)
3. Simpan semua (`Ctrl+S`), pilih berkas `setup`, pilih fungsi **`setupDatabase`**, lalu klik **Run** (berikan izin akses Google Sheets & Drive).
4. *(Opsional Gemini AI)*: Jalankan fungsi `setGeminiApiKey` atau isi API Key Gemini di menu **Pengaturan Sistem** setelah login Admin di `cloud.html`.
5. Klik **Deploy → New deployment → Type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
6. Salin **Web App URL** (`/exec`) lalu tempelkan di **Tata Kelola & Backup → Cloud GAS & AI Gemini** di `SIM Sekolah Pro` untuk mengaktifkan login sesi Cloud GAS dan **Sinkron Otomatis `SimStore ↔ Cloud GAS`** (`SimProSnapshots`).

> **Catatan Teknis Chunking 40.000 Karakter/Sel:**
> Baik **LjkWorkspaces** maupun **SimProSnapshots** (`simSnapshotSave` / `simSnapshotGet`) otomatis memecah JSON penuh `SimStore`, logo kop, dan modul kustom ke pecahan `40.000` karakter agar aman dari batas `50.000` karakter per sel Google Sheets.
