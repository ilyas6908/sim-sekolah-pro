# PRD — SIM Sekolah Pro (`v3.0.0 • Build 29`)

## 1. Visi & Tujuan Produk
Menyatukan sistem manajemen sekolah **SIM Sekolah AjarMerdeka (`v2.12.0`)** dengan **SmartEdu One × PustakaAjar BIN Deep Learning (`v2.4.0`)** ke dalam satu aplikasi terpadu dengan filosofi **Single Source of Truth** (`SimStore` sebagai sumber tunggal data sekolah, siswa, GTK, dan nilai) tanpa duplikasi data maupun regresi fitur.

## 2. Branding & Identitas Dinamis
- Pola judul & footer resmi: `SIM [Nama Sekolah] Pro by Ilyas Auliya Alqarany @<Tahun Berjalan>` (default `SIM Sekolah Pro by Ilyas Auliya Alqarany @2026`).
- Slug repositori & domain: `sim-sekolah-pro` (`https://github.com/ilyas6908/sim-sekolah-pro` & `https://sim-sekolah-pro.vercel.app`).
- Profil sekolah mendukung 2 logo (Logo Daerah di kiri kop, Logo Sekolah di kanan kop) dan kota/kabupaten tanda tangan resmi.

## 3. Arsitektur Terpadu (Single Source of Truth)
1. **`UnifiedBridge` (`assets/unified-bridge.js`)**:
   - Menyediakan shim API kompatibel (`SEApp`, `SmartEduModule.kop`, `sigBlock`, `printHtml`, `state.boot`) langsung dari `SimStore`.
   - Mendorong daftar siswa aktif dari `SimStore.students` ke `LjkModule` (`setRoster`) agar pemindaian LJK OMR langsung mengenal siswa SIM Sekolah.
   - Mendorong skor hasil LJK OMR ke kolom `SAS` Buku Nilai KKTP (`syncLjkScoresToGradebook`).
   - Menyinkronkan perubahan identitas dari editor Pustaka BIN kembali ke `SimStore.school`.
2. **Modul Baru Terpasang di Workspace SIM Sekolah (`48 Menu`)**:
   - *RPP+ & Perangkat* -> `Bank Modul BIN VII–IX (33)` (`BinDeepLearningModule` + `BIN_DL_SEED`).
   - *Nilai, Katrol & LJK* -> `Scanner LJK OMR Kamera + KR-20` (`LjkEngine` + `LjkModule`).
   - *7 Kebiasaan, BK & Wali* -> `Label Rapor (18/Hal)` & `Tanda Terima Rapor` (`SimRaporPrints`).
   - *Tata Kelola & Backup* -> `Cloud GAS & AI Gemini` (`SEApi` `/exec` URL + `LjkModule` sync + tautan `cloud.html`).
3. **Isolasi Gaya CSS (`assets/omr-bindl.css`)**:
   - Gaya khusus OMR, BIN-DL, Modal `SEUi`, dan Cetak Rapor dibatasi pada `#omrMount`, `#bindlMount`, `#raporPrintMount`, `#modal-root`, `.ljk-ov`, `.ljk-tur`, `#print-area`.
4. **Mode Cloud & Android Companion**:
   - `cloud.html` menyediakan antarmuka SmartEdu Cloud berbasis Google Apps Script (`gas/`) dan Gemini AI.
   - `app/` diselaraskan ke `versionCode = 29`, `versionName = "3.0.0"`.
