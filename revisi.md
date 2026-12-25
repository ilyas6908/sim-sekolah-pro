# Catatan Revisi & Rilis — SIM Sekolah Pro

## v3.2.0 • Build 32
**Presisi Cetak TTD Stempel 3 cm (`30mm`), Portrait & Landscape (`A4`/`F4`), serta Koleksi Ikon Phosphor 4 Kolom**

### Ringkasan Perubahan
- **Geser TTD `30mm` (~3 cm) untuk Stempel Sekolah**:
  - `assets/store.js` (`openPrintReport` & `exportWordDoc`): Menggunakan grid tanda tangan `30mm minmax(0,1fr) minmax(0,1fr)` (`.sig-stamp-gap`) dan spacer tabel Word `30mm`, serta memformat tanggal pengesahan ISO ke tanggal Indonesia panjang.
  - `assets/unified-bridge.js` (`sigBlock`), `src/modules/bin-deeplearning.js`, `src/modules/analisis-km.js`, `src/modules/smartedu-views.js`, dan `assets/omr-bindl.css` (`.ljk-ttd`): Menyeragamkan offset kiri `30mm` pada seluruh dokumen cetak & Word.
- **Presisi Cetak Portrait & Landscape (`A4` & `F4`)**:
  - Memperbaiki aturan `@page` pada `F4 Landscape` (`330mm 215mm`) di `UnifiedBridge.printHtml` serta menambahkan kontrol pengubah kertas/orientasi langsung (`#simPrintOrient` & `#ub_pg_mode`) di jendela pratinjau cetak (`A4 Portrait`, `A4 Landscape`, `F4 Portrait`, `F4 Landscape`), termasuk dukungan otomatis landscape pada Leger Nilai & Jadwal Induk.
- **Panel Koleksi Ikon Phosphor Interaktif (Grid 4 Kolom Semua Device)**:
  - Menambahkan modul `src/modules/phosphor-gallery.js` (`SimPhosphorGallery`) dan gaya responsif 4 kolom (`.ph-grid-4`) pada `assets/app.css`, tampil di halaman utama (`#ikon-phosphor`) dan tab `Toolkit Mengajar → Koleksi Ikon Phosphor` (menu ke-49).
  - Klik ikon memperbarui sorotan aktif (`.is-active`, `aria-pressed`), menampilkan kelas `ph-*` & tag HTML dalam lencana monospace, disertai filter instan & tombol salin kelas.

## v3.1.1 • Build 31
**Hapus Data Contoh Sekolah dari Produksi (`index.html`, `app.js`, `store.js`, `modules_core.js`)**

### Ringkasan Perubahan
- **Penghapusan Data Contoh Sekolah**: Menghapus tombol `Muat Data Contoh Sekolah` (`#btnLoadDemoData`) pada header workspace dan menghapus fungsi internal `loadDemoSample()` dari `assets/store.js`, sehingga tidak ada risiko data dummy siswa/GTK/keuangan masuk tidak sengaja ke database lokal maupun snapshot Cloud GAS sekolah saat operasional berjalan.
- **Pembaruan Panduan Kosong Workspace**: Mengarahkan pengguna kosong langsung ke input manual, impor CSV/XLSX resmi sekolah, atau Bank Modul Deep Learning.
- **Pembaruan Service Worker (`v3.1.1 • Build 31`)**: Memastikan browser pengguna otomatis memperbarui cache PWA tanpa menyisakan tombol contoh lama.

## v3.1.0 • Build 30
- Ekspansi **Pustaka Modul Deep Learning Lintas Mapel** (`57` perangkat: Bahasa Indonesia 33 + Matematika, IPA, IPS, Pendidikan Pancasila, Bahasa Inggris, KKA 127/P/2025).
- Penambahan **Sinkron Otomatis `SimStore ↔ Cloud GAS`** pada sheet `SimProSnapshots` (`simSnapshotSave` / `simSnapshotGet`).

## v3.0.0 • Build 29
- Penyatuan awal **SIM Sekolah AjarMerdeka** dengan **SmartEdu One × PustakaAjar BIN Deep Learning**, Scanner LJK OMR Kamera + KR-20, Label & Tanda Terima Rapor, serta Mode Cloud GAS.
