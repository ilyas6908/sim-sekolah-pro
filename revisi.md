# Catatan Revisi & Rilis — SIM Sekolah Pro

## v3.0.0 • Build 29
**Integrasi Penuh SIM Sekolah AjarMerdeka + SmartEdu One × PustakaAjar BIN Deep Learning**

### Ringkasan Perubahan
- **Skema Unified Bridge (`assets/unified-bridge.js`)**: Menghubungkan `SimStore` ke `BinDeepLearningModule`, `LjkModule`, dan `SEApi` secara langsung tanpa perlu input ulang profil sekolah atau daftar siswa.
- **Pustaka BIN Deep Learning (`33 Dokumen Fase D VII–IX`)**: Terpasang pada tab baru di modul *RPP+ & Perangkat* (`sub: "bin"`), lengkap dengan pencarian, pratinjau dokumen tabel penuh, editor interaktif, cetak PDF 2-logo, dan ekspor Word.
- **Scanner LJK OMR Kamera + Psikometri KR-20**: Terpasang pada tab baru di modul *Nilai, Katrol & LJK* (`sub: "omr"`), dilengkapi tarik roster otomatis dan sinkron nilai LJK OMR ke kolom `SAS` Buku Nilai KKTP.
- **Cetak Label Rapor (18/Hal) & Tanda Terima Rapor (`src/modules/rapor-prints.js`)**: Terpasang di modul *7 Kebiasaan, BK & Wali* (`sub: "labelrapor"` & `sub: "tandaterima"`), mengambil data siswa dan Wali Kelas + NIP langsung dari `SimStore`.
- **Cloud GAS & AI Gemini (`cloud.html` & `gas/`)**: Terpasang di modul *Tata Kelola & Backup* (`sub: "cloud"`) untuk konfigurasi Web App Google Apps Script `/exec` dan akses penuh SmartEdu Cloud.
- **Identitas & Branding Dinamis**: Judul, header, laporan PDF, halaman `ujian.html`, dan `cek.html` menampilkan pola `SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @<Tahun>` dengan dukungan Logo Daerah (`assets/logo-kab.png`), Logo Sekolah (`assets/logo-sekolah.png`), dan kota TTD.
- **Service Worker (`sw.js`) & Katalog (`48 Menu`)**: Memperbarui cache PWA multi-halaman (`index.html`, `cloud.html`, `ujian.html`, `cek.html`) serta perbaikan caching navigasi per-rute.
- **Template Siswa 7A–9H**: Tombol unduh cepat `Contoh 7A–9H` pada workspace Daftar Siswa.
