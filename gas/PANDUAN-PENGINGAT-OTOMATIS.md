# Panduan Pengingat Mingguan Otomatis (Telegram / Email / AuditLog)

File: `gas/weekly-digest.gs` (aman: **tanpa token di dalam kode aplikasi web**).

## Langkah Pasang (3 Menit)
1. Buka editor **Google Apps Script** milik `SIM Sekolah Pro`.
2. Klik tanda **+** → **Skrip** → beri nama `weekly-digest.gs` → tempel isi `gas/weekly-digest.gs` → **Simpan (Ctrl+S)**.
3. Buka **Project Settings (⚙️) → Script Properties → Add script property**, isi sesuai kebutuhan:
   - `TELEGRAM_BOT_TOKEN` — token bot dari `@BotFather` *(opsional)*
   - `TELEGRAM_CHAT_ID` — ID chat/grup Admin *(opsional)*
   - `DIGEST_EMAIL` — email Admin/Kepsek, boleh dipisah koma *(opsional)*
   - `MASTER_PIP_SHEET_ID` — ID Google Sheet PIP bila terpisah dari Sheet utama *(opsional)*
4. Pilih fungsi **`runWeeklyDigestNow`** lalu klik **Run** untuk uji coba (cek tab `AuditLog`, Telegram, atau Email).
5. Pilih fungsi **`setupWeeklyDigestTrigger`** lalu klik **Run** sekali — rekap otomatis terkirim **setiap Senin pukul 07:00 WIB**.

Untuk mematikan pengingat kapan saja, jalankan **`disableWeeklyDigestTrigger`**.
