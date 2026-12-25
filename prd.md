# PRD — SIM Sekolah Pro (`v3.1.0 • Build 30`)

## 1. Visi & Tujuan Produk
Menyatukan **SIM Sekolah AjarMerdeka** dengan **SmartEdu One × PustakaAjar Deep Learning** dalam satu platform **Single Source of Truth**, lengkap dengan pustaka modul lintas mata pelajaran Fase D serta sinkronisasi snapshot otomatis ke Google Apps Script / Google Sheets.

## 2. Branding & Identitas Dinamis
- Pola judul & footer resmi: `SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @<Tahun Berjalan>`.
- Slug repositori & domain: `sim-sekolah-pro` (`https://github.com/ilyas6908/sim-sekolah-pro` & `https://sim-sekolah-pro.vercel.app`).

## 3. Spesifikasi Fitur v3.1.0
1. **Pustaka Modul Deep Learning Lintas Mapel (`57 Dokumen`)**:
   - Dataset gabungan `BIN_DL_SEED` (33 dokumen Bahasa Indonesia) + `CROSS_MAPEL_DL_SEED` (`src/modules/kurikulum-lintas-mapel-dl.js`, 24 dokumen mencakup Matematika, IPA, IPS, Pendidikan Pancasila, Bahasa Inggris, dan Koding & AI KKA 127/P/2025).
   - Mendukung filter dropdown & pill per Mata Pelajaran, editor mapel dokumen, badge mapel di kartu, dan label tanda tangan pengesahan dinamis (`Guru Mata Pelajaran <mapel>`).
2. **Sinkron Otomatis `SimStore ↔ Cloud GAS`**:
   - Backend `gas/code.gs` menambahkan endpoint terautentikasi `simSnapshotSave` & `simSnapshotGet` pada sheet `SimProSnapshots` dengan *chunking* `40.000` karakter agar bebas error batas 50.000 karakter Google Sheets.
   - Frontend `UnifiedBridge` & workspace *Tata Kelola & Backup → Cloud GAS & AI Gemini* menyediakan login sesi GAS, toggle Auto-Sync (`debounce 2500ms` + retry saat online), simpan snapshot manual, dan pulihkan snapshot lengkap (`SimStore` + logo kop + modul DL kustom/suntingan) melalui konfirmasi aman.
3. **Arsitektur Terpadu Lainnya**:
   - Scanner LJK OMR Kamera + KR-20 (`Gradebook → Scanner LJK OMR`), Label & Tanda Terima Rapor (`7 Kebiasaan & Wali`), Waka Auto-Solver + Excel `.xlsx`, Mode Cloud (`cloud.html`), Portal CBT (`ujian.html`), Cek QR (`cek.html`), dan Android Compose (`app/`).
