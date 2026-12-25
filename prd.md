# PRD — SIM Sekolah Pro (`v3.2.0 • Build 32`)

## 1. Visi & Tujuan Produk
Menyatukan **SIM Sekolah AjarMerdeka** dengan **SmartEdu One × PustakaAjar Deep Learning** dalam satu platform **Single Source of Truth**, lengkap dengan pustaka modul lintas mata pelajaran Fase D serta sinkronisasi snapshot otomatis ke Google Apps Script / Google Sheets.

## 2. Branding & Identitas Dinamis
- Pola judul & footer resmi: `SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @<Tahun Berjalan>`.
- Slug repositori & domain: `sim-sekolah-pro` (`https://github.com/ilyas6908/sim-sekolah-pro` & `https://sim-sekolah-pro.vercel.app`).

## 3. Spesifikasi Fitur v3.2.0
1. **Presisi Cetak TTD Stempel 3 cm (`30mm`) & Orientasi Portrait/Landscape (`A4` & `F4`)**:
   - Seluruh template laporan cetak (`SimStore.openPrintReport`, `SimStore.exportWordDoc`, `UnifiedBridge.sigBlock` & `printHtml`, `bin-deeplearning.js`, `analisis-km.js`, `smartedu-views.js`, dan `.ljk-ttd`) menggeser blok tanda tangan Kepala Sekolah ke kanan tepat `30mm` (~3 cm) sehingga memberi ruang bersih untuk stempel resmi sekolah pada sisi kiri maupun kanan tanda tangan tanpa bertabrakan dengan tepi kertas.
   - Pemilih orientasi & ukuran kertas langsung (`#simPrintOrient` dan `#ub_pg_mode`: `A4 Portrait`, `A4 Landscape`, `F4 Portrait`, `F4 Landscape`) memperbarui aturan `@page` secara akurat termasuk perbaikan `F4 Landscape` (`330mm 215mm`), konversi tanggal pengesahan ke format Indonesia panjang (`25 Desember 2026`), dan proteksi tabel lebar agar tidak terpotong saat cetak/PDF.
2. **Panel Koleksi Ikon Phosphor Interaktif (Grid 4 Kolom Lintas Device)**:
   - Komponen `src/modules/phosphor-gallery.js` (`window.SimPhosphorGallery`) menampilkan 16 ikon vektor SVG Phosphor (`ph-house`, `ph-chart-bar`, `ph-graduation-cap`, `ph-users-three`, dst.) dalam grid tetap **4 kolom** (`repeat(4, minmax(0, 1fr))`) yang responsif di Desktop, Tablet, maupun Ponsel.
   - Setiap tombol ikon menampilkan sorotan status aktif (`.is-active`, `aria-pressed`), nama kelas ikon (`ph-*`) & snippet HTML `<i class="ph ...">` dalam lencana monospace, pencarian instan, dan tombol salin kelas.
3. **Pustaka Modul Deep Learning Lintas Mapel (`57 Dokumen`)**:
   - Dataset gabungan `BIN_DL_SEED` (33 dokumen Bahasa Indonesia) + `CROSS_MAPEL_DL_SEED` (`src/modules/kurikulum-lintas-mapel-dl.js`, 24 dokumen mencakup Matematika, IPA, IPS, Pendidikan Pancasila, Bahasa Inggris, dan Koding & AI KKA 127/P/2025).
   - Mendukung filter dropdown & pill per Mata Pelajaran, editor mapel dokumen, badge mapel di kartu, dan label tanda tangan pengesahan dinamis (`Guru Mata Pelajaran <mapel>`).
2. **Sinkron Otomatis `SimStore ↔ Cloud GAS`**:
   - Backend `gas/code.gs` menambahkan endpoint terautentikasi `simSnapshotSave` & `simSnapshotGet` pada sheet `SimProSnapshots` dengan *chunking* `40.000` karakter agar bebas error batas 50.000 karakter Google Sheets.
   - Frontend `UnifiedBridge` & workspace *Tata Kelola & Backup → Cloud GAS & AI Gemini* menyediakan login sesi GAS, toggle Auto-Sync (`debounce 2500ms` + retry saat online), simpan snapshot manual, dan pulihkan snapshot lengkap (`SimStore` + logo kop + modul DL kustom/suntingan) melalui konfirmasi aman.
3. **Arsitektur Terpadu Lainnya**:
   - Scanner LJK OMR Kamera + KR-20 (`Gradebook → Scanner LJK OMR`), Label & Tanda Terima Rapor (`7 Kebiasaan & Wali`), Waka Auto-Solver + Excel `.xlsx`, Mode Cloud (`cloud.html`), Portal CBT (`ujian.html`), Cek QR (`cek.html`), dan Android Compose (`app/`).
