# SIM Sekolah Pro (`v3.10.0 • Build 47`)

**SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @2026**

Ekosistem Sistem Informasi Manajemen Sekolah terpadu yang menyatukan **SIM Sekolah AjarMerdeka (`v2.12.0`)** dengan **SmartEdu One × PustakaAjar Deep Learning (`v2.4.0+`)** ke dalam satu platform **Single Source of Truth** (PWA Web, Cloud Google Apps Script, dan proyek Android Kotlin).

## Fitur Terintegrasi (`50 Menu Fungsional`)

1. **Impor Perangkat Ajar Semua Mapel (`PDF / DOCX / Excel / CSV / JSON`) & Pustaka 57+ Modul DL**
   - Akses langsung lewat *RPP+ & Perangkat* -> *Impor PDF / DOCX / Excel* atau tombol *Impor PDF / DOCX / Excel* di *Bank Perangkat Semua Mapel* maupun via ikon *Deep Learning* (`ph-sparkle`).
   - Mengekstrak dokumen asli **PDF**, **Word (`.docx` & HTML `.doc`)**, dan **Excel (`.xlsx` / `.xls` / `.csv`)** secara offline di browser (paragraf, daftar & tabel), mendeteksi otomatis mapel, kelas/fase, dan jenis (**ATP, CP BSKAP 046/2025, KKTP, Prota, Promes, Modul Ajar, LKPD, Asesmen, Kokurikuler, Jurnal & Refleksi, KKA 127/P/2025**), lalu mengumpulkannya dalam satu bank perangkat siap sunting, cetak ber-Kop + TTD stempel `30mm`, ekspor Word, dan sinkron Cloud GAS.
2. **Navigasi Sinkron Lintas Menu & Koleksi Ikon Phosphor 4 Kolom**
   - Klik ikon di panel Phosphor langsung membuka menu/workspace/halaman berkesesuaian sekaligus menyinkronkan sorotan aktif pada Topbar, Overflow Menu, Workspace Tab, dan Lencana Kelas Monospace (`ph-house`, `ph-chart-bar`, dst.).
   - Akses langsung lewat *RPP+ & Perangkat* -> *Bank Modul Deep Learning (57)*.
   - Mencakup **Bahasa Indonesia (33 dokumen)**, **Matematika**, **IPA**, **IPS**, **Pendidikan Pancasila**, **Bahasa Inggris**, dan **Koding & Kecerdasan Artifisial / KKA (Kepmendikdasmen 127/P/2025)**.
   - Filter cepat & tombol pill per Mapel/Kelas/Jenis, editor interaktif teks & tabel, pratinjau kop 2-logo, cetak PDF & ekspor Word sesuai mapel dokumen.
2. **Sinkron Otomatis `SimStore ↔ Cloud GAS` (`SimProSnapshots`)**
   - Akses lewat *Tata Kelola & Backup* -> *Cloud GAS & AI Gemini*.
   - Mendukung login akun Web App GAS (`/exec`), **Sinkron Otomatis** setiap mutasi `SimStore` (dengan debounce hemat kuota & retry saat online), serta **Simpan & Pulihkan Snapshot Penuh** (`SimStore` + logo kop + modul kustom DL) berbasis *chunking* `40.000` karakter di tab Sheets `SimProSnapshots`.
3. **Scanner LJK OMR Kamera (Warp 1132×1600) & Psikometri KR-20**
   - Menarik roster siswa langsung dari Buku Induk (`SimStore.students`) via `UnifiedBridge`, koreksi kamera Otsu + fallback entri manual, analisis KR-20/TK/DP, remedial KM, dan dorong skor ke kolom `SAS` Buku Nilai.
4. **Cetak Label Rapor (18/Hal) & Tanda Terima Rapor Zig-Zag**
   - Mengambil data siswa per kelas serta Wali Kelas + NIP langsung dari Direktori GTK.
5. **Waka Akademik Pro, TU/BOS, BK, CBT (`ujian.html`) & Cek QR (`cek.html`)**

## Struktur Direktori Utama

- `index.html`, `ujian.html`, `cek.html`, `cloud.html`, `sw.js`, `manifest.webmanifest`, `version.json`
- `assets/` — State & bridge terpadu (`store.js`, `unified-bridge.js`, `modules_core.js`, `modules_ops.js`, `app.js`, `app.css`, `omr-bindl.css`)
- `src/` — Engine & Pustaka Deep Learning (`kurikulum-bin-dl.js`, `kurikulum-lintas-mapel-dl.js`, `bin-deeplearning.js`, `ljk-omr.js`, `ljk-ui.js`, `rapor-prints.js`, `analisis-km.js`, `smartedu-views.js`, `main.js`)
- `gas/` — Backend Google Apps Script (`code.gs`, `setup.gs`, `ljk-service.gs`, `PANDUAN-DEPLOY-GAS.md`)
- `app/` — Sumber proyek Android (Kotlin + Jetpack Compose)
