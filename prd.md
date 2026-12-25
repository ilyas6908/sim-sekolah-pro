# PRD — SIM Sekolah Pro (`v3.4.1 • Build 40`)

## 1. Visi & Tujuan Produk
Menyatukan **SIM Sekolah AjarMerdeka** dengan **SmartEdu One × PustakaAjar Deep Learning** dalam satu platform **Single Source of Truth**, lengkap dengan importer perangkat ajar multi-format seluruh mata pelajaran standar Kemendikdasmen, navigasi sinkron lintas menu, pustaka modul lintas mata pelajaran, serta sinkronisasi snapshot otomatis ke Google Apps Script / Google Sheets.

## 2. Branding & Identitas Dinamis
- Pola judul & footer resmi: `SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @<Tahun Berjalan>`.
- Slug repositori & domain: `sim-sekolah-pro` (`https://github.com/ilyas6908/sim-sekolah-pro` & `https://sim-sekolah-pro.vercel.app`).

## 3. Spesifikasi Fitur v3.3.0
1. **Navigasi Sinkron 2 Arah Lintas Menu (`SimPhosphorGallery` ↔ `AppRouter` ↔ Topbar/Overflow)**:
   - Setiap klik pada 16 ikon panel Phosphor 4 kolom (`Beranda`, `Statistik`, `Akademik`, `Siswa & GTK`, `Modul Ajar`, `Asesmen & LJK`, `Jadwal & Absen`, `Cetak & Rapor`, `Verifikasi QR`, `Scanner OMR`, `Cloud GAS`, `Portal PIN`, `E-Disposisi`, `Kas BOS`, `Deep Learning`, `Pengaturan`) langsung menuju menu/workspace/halaman berkesesuaian.
   - Sebaliknya, perpindahan modul melalui Topbar, Overflow Menu, Quick Jump, Portal Peran, maupun Katalog `50` Menu otomatis menyinkronkan status `.is-active` (`aria-current`, `aria-pressed`) dan lencana monospace ikon Phosphor terkait.
2. **Importer Perangkat Ajar Multi-Format Semua Mapel Kemendikdasmen (`PDF / DOCX / Excel`)**:
   - Modul `src/modules/perangkat-importer.js` (`window.SimPerangkatImporter`) mendukung impor satu atau banyak berkas sekaligus: **PDF (`lib/pdf.min.js`)**, **Word (`.docx` XML OOXML + tabel via `JSZip` & HTML `.doc`)**, **Excel (`.xlsx` / `.xls` multi-sheet via `XLSX`)**, **CSV**, **TXT/MD**, dan **JSON**.
   - Klasifikasi otomatis standar **Permendikdasmen No. 10 & 13/2025**, **BSKAP No. 046/H/KR/2025**, dan **KKA No. 127/P/2025** untuk **16 kelompok mapel** (PAIBP, Pendidikan Pancasila, Bahasa Indonesia, Matematika, IPA, IPS, Bahasa Inggris, KKA, PJOK, Seni Budaya, Prakarya, Informatika, Bahasa Daerah, BK, Kokurikuler, Lintas Mapel) dan **11 jenis dokumen** (`Modul Ajar`, `ATP`, `CP`, `KKTP`, `Prota`, `Promes`, `LKPD`, `Asesmen`, `Kokurikuler`, `Jurnal & Refleksi`, `Perangkat Lainnya`) lintas Fase A–F (`I–XII`).
   - Semua hasil impor terkumpul bersama 57 modul bawaan di **Bank Perangkat Semua Mapel**, dapat diedit teks & sel tabelnya, dicetak PDF ber-Kop + TTD stempel `30mm`, diekspor Word (`.doc`), masuk ke **Bundel Supervisi PDF**, dan disinkronkan via `UnifiedBridge` ke Cloud GAS `SimProSnapshots`.
3. **Presisi Cetak TTD Stempel 3 cm (`30mm`) & Orientasi Portrait/Landscape (`A4` & `F4`)**:
   - Seluruh template laporan cetak (`SimStore.openPrintReport`, `SimStore.exportWordDoc`, `UnifiedBridge.sigBlock` & `printHtml`, `bin-deeplearning.js`, `analisis-km.js`, `smartedu-views.js`, dan `.ljk-ttd`) menggeser blok tanda tangan Kepala Sekolah ke kanan tepat `30mm` (~3 cm) sehingga memberi ruang bersih untuk stempel resmi sekolah pada sisi kiri maupun kanan tanda tangan tanpa bertabrakan dengan tepi kertas.
   - Pemilih orientasi & ukuran kertas langsung (`#simPrintOrient` dan `#ub_pg_mode`: `A4 Portrait`, `A4 Landscape`, `F4 Portrait`, `F4 Landscape`) memperbarui aturan `@page` secara akurat termasuk perbaikan `F4 Landscape` (`330mm 215mm`), konversi tanggal pengesahan ke format Indonesia panjang (`25 Desember 2026`), dan proteksi tabel lebar agar tidak terpotong saat cetak/PDF.
2. **Panel Koleksi Ikon Phosphor Interaktif (Grid 4 Kolom Lintas Device)**:
   - Komponen `src/modules/phosphor-gallery.js` (`window.SimPhosphorGallery`) menampilkan 16 ikon vektor SVG Phosphor (`ph-house`, `ph-chart-bar`, `ph-graduation-cap`, `ph-users-three`, dst.) dalam grid tetap **4 kolom** (`repeat(4, minmax(0, 1fr))`) yang responsif di Desktop, Tablet, maupun Ponsel.
   - Setiap tombol ikon menampilkan sorotan status aktif (`.is-active`, `aria-pressed`), nama kelas ikon (`ph-*`) & snippet HTML `<i class="ph ...">` dalam lencana monospace, pencarian instan, dan tombol salin kelas.
3. **Pustaka Modul Deep Learning Lintas Mapel (`57 Dokumen`)**:
   - Dataset gabungan `BIN_DL_SEED` (33 dokumen Bahasa Indonesia) + `CROSS_MAPEL_DL_SEED` (`src/modules/kurikulum-lintas-mapel-dl.js`, 24 dokumen mencakup Matematika, IPA, IPS, Pendidikan Pancasila, Bahasa Inggris, dan Koding & AI KKA 127/P/2025).
   - Mendukung filter dropdown & pill per Mata Pelajaran, editor mapel dokumen, badge mapel di kartu, dan label tanda tangan pengesahan dinamis (`Guru Mata Pelajaran <mapel>`).
2. **Sinkron Otomatis Real-Time Multi-Device `Admin → Guru & TU` (`SimProSnapshots` & Tabel Sheets)**:
   - Backend `gas/code.gs` menyediakan endpoint `simSyncStatus_` (cek revisi hemat kuota), `simSyncKeyInfo_` & `simSyncRotateKey_` (kunci undangan `sync_key` Admin), `simSnapshotSave_` (dengan penomoran revisi monoton `rev` & opsi sinkron ke tabel native), `simSnapshotGet_` (dapat diakses sesi GAS `AGS` atau `sync_key` resmi dari Link Undangan), serta `simSyncMasterSheets_` (menyelaraskan Profil Sekolah, Kelas & Siswa ke tabel Google Sheets `26. SmartEdu One`).
   - Frontend `UnifiedBridge` & workspace *Tata Kelola & Backup → Cloud GAS & AI Gemini* mendukung 1-Klik Link & QR Undangan Guru/TU (`?gas=&sync=&role=GURU|TAS`), Auto-Push otomatis (termasuk Logo Kop, PIN Portal, Agenda Kalender, dan Perangkat Ajar PDF/DOCX/Excel), Auto-Pull berkala/saat fokus tab (`visibilitychange` & polling `25 detik`), **Smart Merge** (Master Data ikut 100% Admin sedangkan Jurnal/Nilai/LJK lokal Guru tetap aman), **Kunci Master Read-Only**, Pemilih Nama Saya dari daftar GTK Admin, dan live auto-refresh di `cloud.html`.
3. **Arsitektur Terpadu Lainnya**:
   - Scanner LJK OMR Kamera + KR-20 (`Gradebook → Scanner LJK OMR`), Label & Tanda Terima Rapor (`7 Kebiasaan & Wali`), Waka Auto-Solver + Excel `.xlsx`, Mode Cloud (`cloud.html`), Portal CBT (`ujian.html`), Cek QR (`cek.html`), dan Android Compose (`app/`).
