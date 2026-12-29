# Panduan Deploy Google Apps Script (Versi Pecah 4 File Ringan — Anti Terpotong)

File `gas/code.gs` (`346 KB`, `5.582` baris) telah dipecah menjadi **4 file ringan** agar copy-paste ke editor Google Apps Script **cepat, stabil, dan tidak pernah terpotong** lagi:

| Urutan | Nama File di Repo | Ukuran | Nama File di Apps Script |
| :--- | :--- | :--- | :--- |
| 1 | `1_KodeInti.gs` | ~123 KB | `Kode.gs` (timpa isi lama) |
| 2 | `2_UjianDanLjk.gs` | ~165 KB | `UjianDanLjk.gs` *(File → + → Skrip)* |
| 3 | `3_SuratDanSync.gs` | ~51 KB | `SuratDanSync.gs` *(File → + → Skrip)* |
| 4 | `4_Setup.gs` | ~18 KB | `Setup.gs` *(timpa isi lama)* |

## Langkah Deploy di Google Apps Script
1. Buka Google Spreadsheet database sekolah → klik **Ekstensi → Apps Script**.
2. Di panel kiri (**File**):
   - Buka **`Kode.gs`** → tekan `Ctrl+A` → `Delete` → tempel isi **`1_KodeInti.gs`**.
   - Klik ikon **`+` (Tambahkan file) → Skrip** → beri nama **`UjianDanLjk`** → tempel isi **`2_UjianDanLjk.gs`**.
   - Klik ikon **`+` → Skrip** → beri nama **`SuratDanSync`** → tempel isi **`3_SuratDanSync.gs`**.
   - Buka **`Setup.gs`** (atau buat baru) → `Ctrl+A` → `Delete` → tempel isi **`4_Setup.gs`**.
3. Pastikan **TIDAK ada** duplikasi `code.gs` utuh lama yang tersisa di project Apps Script.
4. Tekan **`Ctrl+S`** (Simpan) — seluruh 4 file harus bersih tanpa tanda error merah.
5. Jika baru pertama kali: pilih fungsi **`setupDatabase`** di dropdown atas → klik **Jalankan (Run)** → izinkan akses akun Google sekolah.
6. Klik **Deploy → Kelola deployment → ikon Pensil (Edit)** → **Versi: *Versi baru*** → **Deploy**.
   - *(Jika baru pertama kali: **Deploy → Deployment baru → Jenis: Aplikasi web → Jalankan sebagai: Saya → Yang memiliki akses: Siapa saja → Deploy**.)*
7. Salin **URL Web App (`/exec`)** → tempelkan di menu **Tata Kelola & Backup → Cloud GAS** pada **SIM Sekolah Pro**.

> **Tips PowerShell (copy utuh ke clipboard tanpa takut terpotong):**
> ```powershell
> Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\gas\split\1_KodeInti.gs" | Set-Clipboard
> Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\gas\split\2_UjianDanLjk.gs" | Set-Clipboard
> Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\gas\split\3_SuratDanSync.gs" | Set-Clipboard
> Get-Content -Raw -Encoding UTF8 "sim-sekolah-pro\gas\split\4_Setup.gs" | Set-Clipboard
> ```
