# Panduan Pemasangan & Distribusi Link Google Apps Script (`SIM Sekolah Pro v3.12.0`)

Folder `gas/` memuat 3 skrip backend terpadu siap pasang ke Google Apps Script / Google Sheets sekolah Anda:

1. Buka [script.google.com](https://script.google.com) dan buat proyek baru *(atau dari Google Spreadsheet → **Ekstensi > Apps Script**)*.
2. Salin **3 berkas** dari folder `gas/` ke editor Apps Script secara utuh:
   - **`code.gs`** (ganti isi `Code.gs` bawaan — memuat modul CBT, Persuratan Resmi `SuratDinas`/`DisposisiSurat`, penguncian data inti Admin, safe server-side merge `SimProSnapshots`, serta endpoint `simUpdateContactProfile` untuk sinkron pembaruan No. WA & status wajah dari HP Guru/Siswa)
   - **`setup.gs`** (`v2.2.1` — buat Script baru bernama `setup`, lengkap dengan fast-path bebas timeout & `setupSuratOnly()`)
   - **`ljk-service.gs`** (buat Script baru bernama `ljk-service`)
3. Simpan semua (`Ctrl+S`), pilih berkas `setup`, pilih fungsi **`setupDatabase`** (atau **`setupSuratOnly`** bila Spreadsheet lama sudah aktif dan hanya menambah tabel persuratan), lalu klik **Run** (berikan izin akses Google Sheets & Drive).
4. *(Opsional Gemini AI)*: Jalankan fungsi `setGeminiApiKey` atau isi API Key Gemini di menu **Pengaturan Sistem** setelah login Admin di `cloud.html`.
5. Klik **Deploy → New deployment** *(atau bila memperbarui backend lama seperti upgrade ke `v3.12.0`, klik **Manage deployments → ikon Edit (pensil) → Version: New version → Deploy**)* dengan **Type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   > **Penting untuk `simUpdateContactProfile`:** Jika Web App lama belum diperbarui dengan `New version`, pembaruan No. WA & status wajah dari perangkat Guru/Orang Tua tidak akan masuk ke Buku Induk Admin.
6. Salin **Web App URL** (`/exec`), tempelkan di **Tata Kelola & Backup → Cloud GAS & AI Gemini** di `SIM Sekolah Pro`, login sebagai `ADMIN`, lalu tekan **Kirim Update ke Semua Device**.
7. Masih di panel **Cloud GAS → `3. Pusat Distribusi Link Resmi Sekolah`** (atau di menu **Petunjuk Peran**):
   - **Kepala Sekolah**: Salin link berparameter `role=KEPALA_SEKOLAH&ws=governance&sub=otoritas`
   - **Guru & Wali Kelas**: Salin link berparameter `role=GURU&ws=rpp&sub=editor` *(tinggal pakai data Siswa/GTK/Jadwal dari Admin, tidak bisa mengubah data inti)*
   - **TU / TAS**: Salin link berparameter `role=TAS&ws=tu_ops&sub=surat`
   - **Siswa Ujian CBT**: Gunakan link **`cloud.html?gas=<URL_GAS>&mode=siswa`** *(CBT Online Server)* atau **`ujian.html?gas=<URL_GAS>`** *(CBT Paket `.cbt.json`)*
   - **Siswa & Orang Tua (Nilai, Kehadiran, Izin Online & Pengumuman)**: Salin link berparameter `role=SISWA_ORTU&ws=governance&sub=ortu` + **`cek.html`** untuk validasi QR.

> **Catatan Teknis Chunking 40.000 Karakter/Sel:**
> Baik **LjkWorkspaces** maupun **SimProSnapshots** (`simSnapshotSave` / `simSnapshotGet`) otomatis memecah JSON penuh `SimStore`, logo kop, dan modul kustom ke pecahan `40.000` karakter agar aman dari batas `50.000` karakter per sel Google Sheets.
