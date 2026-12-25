# SIM Sekolah Pro (`v3.0.0 • Build 29`)

**SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @2026**

Ekosistem Sistem Informasi Manajemen Sekolah terpadu yang menyatukan **SIM Sekolah AjarMerdeka (`v2.12.0`)** dengan **SmartEdu One × PustakaAjar BIN Deep Learning (`v2.4.0`)** ke dalam satu platform **Single Source of Truth** (PWA Web, Cloud Google Apps Script, dan proyek Android Kotlin).

## Fitur Terintegrasi (`48 Menu Fungsional`)

1. **Pustaka BIN Deep Learning (Fase D VII–IX • 33 Dokumen Lengkap)**
   - Akses langsung lewat *RPP+ & Perangkat* -> *Bank Modul BIN VII–IX (33)*.
   - Pencarian instan, filter kelas & jenis (ATP / KKTP / Modul Ajar Deep Learning), editor interaktif, pratinjau kop 2-logo, cetak PDF & ekspor Word.
2. **Scanner LJK OMR Kamera (Warp 1132×1600) & Psikometri KR-20**
   - Akses langsung lewat *Nilai, Katrol & LJK* -> *Scanner LJK OMR Kamera + KR-20*.
   - Menarik roster siswa langsung dari Buku Induk (`SimStore.students`) via `UnifiedBridge`, koreksi kamera Otsu + fallback entri manual, analisis KR-20 / TK / DP / pengecoh, remedial & pengayaan KM, serta sinkron 1-klik ke kolom `SAS` Buku Nilai.
3. **Cetak Label Rapor (18/Halaman) & Tanda Terima Rapor Zig-Zag**
   - Akses lewat *7 Kebiasaan, BK & Wali* -> *Label Rapor (18/Hal)* & *Tanda Terima Rapor*.
   - Mengambil data siswa per kelas serta Wali Kelas + NIP langsung dari Direktori GTK secara otomatis.
4. **Identitas Multi-Sekolah Dinamis & Kop Surat Resmi 2 Logo**
   - Header, judul halaman, dokumen cetak PDF, dan atribusi footer berubah otomatis mengikuti nama sekolah (`SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @<Tahun>`).
   - Mendukung Logo Daerah (kiri kop), Logo Sekolah (kanan kop), dan Kota/Kabupaten untuk tanggal tanda tangan.
5. **Cloud Google Apps Script (`/exec`) & Gemini AI (`cloud.html` & `gas/`)**
   - Hubungkan URL Web App GAS melalui *Tata Kelola & Backup* -> *Cloud GAS & AI Gemini* atau buka `cloud.html` untuk portal penuh Google Sheets + Gemini AI.

## Struktur Direktori Utama

- `index.html`, `ujian.html`, `cek.html`, `cloud.html`, `sw.js`, `manifest.webmanifest`, `version.json`
- `assets/` — UI & state utama SIM Sekolah (`store.js`, `modules_core.js`, `modules_ops.js`, `app.js`, `unified-bridge.js`, `omr-bindl.css`)
- `src/` — Engine SmartEdu (`storage-idb.js`, `api-bridge.js`, `ui-kit.js`, `kurikulum-bin-dl.js`, `bin-deeplearning.js`, `ljk-omr.js`, `ljk-ui.js`, `analisis-km.js`, `rapor-prints.js`, `smartedu-views.js`, `main.js`)
- `lib/` — Pustaka offline (`qrcode.min.js`, `xlsx.full.min.js`, `jspdf`, `chart.umd.min.js`, `jszip.min.js`, `html2canvas.min.js`)
- `data/` — Contoh template CSV/XLSX siswa, nilai, wali kelas, dan template LJK ASAS
- `gas/` — Backend Google Apps Script (`code.gs`, `setup.gs`, `ljk-service.gs`, `PANDUAN-DEPLOY-GAS.md`)
- `app/` — Sumber proyek aplikasi Android (Kotlin + Jetpack Compose)
