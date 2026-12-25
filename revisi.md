# Catatan Revisi & Rilis — SIM Sekolah Pro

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
