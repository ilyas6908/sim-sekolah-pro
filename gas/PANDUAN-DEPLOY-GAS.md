# 3. FILE GAS — Panduan Pemasangan Backend Google Apps Script Terpadu

Folder ini memuat 3 skrip backend terpadu (**SmartEdu One × PustakaAjar BIN v2.4.0**) siap pasang ke Google Apps Script / Google Sheets milik **SMP NEGERI 1 GONDANG**:

1. Buka [script.google.com](https://script.google.com) dan buat proyek baru *(atau dari Google Spreadsheet → **Ekstensi > Apps Script**)*.
2. Salin **3 berkas** dari folder `3. FILE GAS/` ini ke editor Apps Script:
   - **`code.gs`** (ganti isi `Code.gs` bawaan)
   - **`setup.gs`** (buat Script baru bernama `setup`)
   - **`ljk-service.gs`** (buat Script baru bernama `ljk-service`)
3. Simpan semua (`Ctrl+S`), pilih berkas `setup`, pilih fungsi **`setupDatabase`**, lalu klik **Run** (berikan izin akses Google Sheets & Drive).
4. *(Opsional AI Generator)*: Jalankan fungsi `setGeminiApiKey` atau isi API Key Gemini di menu **Pengaturan Sistem** setelah login Admin (`admin` / `admin123`, segera ganti kata sandi).
5. Klik **Deploy → New deployment → Type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
6. Salin **Web App URL** (`/exec`) dan tempel di tombol **Hubungkan Server GAS** pada halaman awal aplikasi **https://modul-ajar-bahasa-indonesia-dl.vercel.app**.

> **Catatan Teknis Google Sheets (Batas 50.000 Karakter/Sel):**
> Google Sheets membatasi 1 sel maksimal `50.000` karakter. Untuk menjaga integritas data tanpa error ukuran sel pada dokumen Promes 32 kolom atau Modul lengkap **Bank Modul BIN (VII–IX)**, suntingan penuh dokumen BIN disimpan aman di penyimpanan browser (`seScope()`) lengkap dengan tombol **Ekspor / Impor JSON** & **Ekspor Word (`.doc`) / PDF**, sedangkan backend GAS melayani sinkronisasi lengkap Identitas Sekolah, Guru, Siswa, LJK OMR, Nilai, Jurnal, Rapor, & CBT.
