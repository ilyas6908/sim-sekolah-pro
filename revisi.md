# Catatan Revisi & Rilis — SIM Sekolah Pro

## v3.1.0 • Build 30
**Ekspansi Pustaka Deep Learning Lintas Mapel & Sinkron Otomatis SimStore ↔ Cloud GAS**

### Ringkasan Perubahan
- **Pustaka Modul Deep Learning Lintas Mapel (`src/modules/kurikulum-lintas-mapel-dl.js`)**: Menambahkan 24 perangkat kurikulum & Modul Ajar Deep Learning Fase D (Kelas VII–IX) untuk **Matematika, IPA, IPS, Pendidikan Pancasila, Bahasa Inggris, dan Koding & AI (KKA 127/P/2025)** sehingga total bank pustaka berjumlah **57 dokumen** (`33 BIN + 24 Lintas Mapel`).
- **Filter Mapel & Pengesahan Dinamis (`src/modules/bin-deeplearning.js`)**: Menambahkan filter dropdown + pill mata pelajaran, input `Mata Pelajaran` pada form edit/tambah modul, badge mata pelajaran pada kartu, dan label tanda tangan PDF/Word dinamis sesuai mapel dokumen.
- **Backend Snapshot GAS Chunked (`gas/code.gs`)**: Menambahkan route `simSnapshotSave` & `simSnapshotGet` yang menyimpan snapshot JSON ke tab Sheets `SimProSnapshots` dengan pemecahan 40.000 karakter/sel dan validasi arsip/peran (`ADMIN`, `GURU`, baca oleh `KEPSEK`).
- **Sinkron Otomatis Client (`assets/unified-bridge.js`, `assets/modules_ops.js`)**: Menambahkan manajemen sesi login GAS, toggle **Sinkron Otomatis** (`SimStore.subscribe` debounce + auto-retry saat `online`), serta aksi *Simpan Snapshot* & *Pulihkan Snapshot* ke UI *Tata Kelola & Backup → Cloud GAS & AI Gemini*.
- **Penyelarasan Versi & Cache PWA**: Memperbarui `version.json`, `index.html`, `cloud.html`, `ujian.html`, `cek.html`, `sw.js` (`APP_SHELL` menyertakan `kurikulum-lintas-mapel-dl.js`), `store.js`, `app.js`, dan `app/build.gradle.kts` ke **`3.1.0 • Build 30`**.

## v3.0.0 • Build 29
- Penyatuan awal **SIM Sekolah AjarMerdeka** dengan **SmartEdu One × PustakaAjar BIN Deep Learning**, Scanner LJK OMR Kamera + KR-20, Label & Tanda Terima Rapor, serta Mode Cloud GAS.
