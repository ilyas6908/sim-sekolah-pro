# Catatan Revisi & Rilis — SIM Sekolah Pro

## v3.37.1 • Build 91
- **Notifikasi Merah Berkedip di Gelembung WA & Lonceng Bar Atas (`index.html`, `assets/store.js`, `assets/app.js`, `assets/app.css`):**
  - Menambahkan tombol **Lonceng Notifikasi (`#topbarNotifBtn` + `#topbarNotifBadge`)** di bar atas **tepat sebelah kiri tombol `Lainnya`** (`#navOverflowBtn`) — sinkron real-time dengan badge merah pada gelembung WA (`#waNotifBadge`).
  - Memperbaiki `getActiveNotifications()` di `assets/store.js` agar **Pengumuman kalender hingga 30 hari terakhir** (mis. pengumuman tanggal `2026-12-27`) dan **Agenda hingga 30 hari ke depan** selalu tembus ke kedua badge (angka **`1`** untuk 1 item, **`2`** untuk 2 item, dst.).
  - Menambahkan animasi merah berkedip **`waBadgeBlink`** & goyangan lonceng halus **`bellSwing`** (tetap jelas pada `prefers-reduced-motion: reduce`).

## v3.37.0 • Build 90
- **Paket 6 Penyempurnaan Modern SaaS (`index.html`, `assets/app.css`, `assets/app.js`, `assets/modules_ops.js`, `src/modules/bin-deeplearning.js`, `gas/split/`):**
  1. **Panel `Hari Ini di Sekolah` (`#todaySummaryStrip`):** 4 kartu KPI live klik-langsung (*Jadwal Hari Ini*, *Presensi Hari Ini*, *Perlu Tindak Lanjut*, *Cloud & Periode Aktif*) tepat di atas Ruang Kerja.
  2. **Form Agenda Lipat/Buka (`#btnToggleAgendaForm`):** ruang Kalender Akademik lebih lapang untuk pembaca.
  3. **Scroll Tab Horizontal Halus (`#wsTabPrev` / `#wsTabNext`):** panah kiri-kanan + *custom slim scrollbar* di `#wsNavStrip`.
  4. **Pecah `gas/code.gs` → 4 File Ringan Anti-Terpotong (`gas/split/`):** `1_KodeInti.gs` (123 KB), `2_UjianDanLjk.gs` (165 KB), `3_SuratDanSync.gs` (51 KB), `4_Setup.gs` (18 KB) + `PANDUAN-DEPLOY-SPLIT.md`.
  5. **Mode Display TV Informasi Sekolah (`#btnOpenTvDisplay`):** overlay layar penuh dengan jam digital real-time (`HH:MM:SS WIB`), agenda hari ini & mendatang.
  6. **Tombol `Urungkan` (Undo 10 detik):** `SimUI.toastUndo()` aktif pada hapus **Perangkat Ajar** (termasuk pemulihan file asli IndexedDB via `restoreDoc`), **Poin TATIB**, dan **Agenda**.

## v3.36.2 • Build 89
- **Penataan Posisi Kalender Agenda & Pengumuman (`index.html`):**
  - Memindahkan seksi **`#agenda` (Kalender Akademik, Agenda & Pengumuman)** tepat **di atas `#workspace-aktif` (Ruang Kerja Aplikasi Web SIM Sekolah)** sehingga agenda harian, pengumuman, dan informasi PIP langsung tampil lebih dulu saat membuka beranda.

## v3.36.1 • Build 88
- **Format Tanda Tangan DOCX Rapi, Kotak Editable Tinggi & Pembaruan Otoritas + Peringatan (`src/modules/perangkat-importer.js`, `src/modules/bin-deeplearning.js`, `assets/omr-bindl.css`, `assets/store.js`, `assets/unified-bridge.js`):**
  - **Tabel Tanda Tangan Impor DOCX (Foto 1):** membaca `w:tblBorders` (`none`/`nil`) langsung dari XML DOM + auto-deteksi blok tanda tangan (`Mengetahui` / `Kepala` / `Guru` / `NIP.`) → **tanpa border kotak & garis tengah**, menyisipkan **ruang tanda tangan `54px`**, menebalkan + menggarisbawahi nama penandatangan, serta membungkus `Kota, Tanggal` dalam `.ub-sig-date` agar sinkron dengan bar sticky `Tempat` & `Tanggal`.
  - **Kotak Editable Tabel Tinggi (Foto 2):** mengganti `<input type="text">` 1-baris pada editor tabel menjadi **`<textarea class="inp sm bindl-cell-inp">`** multi-baris (`resize: vertical`, `min-height: 46px` normal, **`132px` / `rows="6"`** untuk **Blok Tanda Tangan** + badge label).
  - **Akses Admin Penuh & Akses Hapus Semua Guru:** `ADMIN` kini memiliki akses penuh ke **seluruh data & aksi** aplikasi (edit, hapus, impor, kelola, pengesahan). Seluruh **`GURU`** kini dapat **menghapus perangkat ajar** (`deletePerangkat`), sementara `Reset Bawaan` tetap dijaga khusus `ADMIN` / `KEPALA_SEKOLAH` / `WAKA_AKADEMIK`.
  - **Konfirmasi Peringatan (`Pastikan Anda yakin...`):** aktif pada aksi **Hapus Dokumen**, **Reset Bawaan**, **Hapus Baris Tabel**, **Impor Dokumen**, serta banner peringatan di atas modal **Edit Dokumen**.

## v3.36.0 • Build 87
- **Preservasi Format & File Asli Impor DOCX/PDF (`src/core/storage-idb.js`, `src/modules/perangkat-importer.js`, `src/modules/bin-deeplearning.js`):**
  - Menambahkan **Brankas File Asli di IndexedDB (`SmartEdu26DB`)** via `saveDocAsset` / `getDocAsset` / `delDocAsset` (maks. `12 MB`/file, tidak membebani `localStorage`).
  - Meng-upgrade parser `.docx` ke **Rich OOXML Renderer** (`buildDocxRichResult`): mempertahankan **bold, italic, underline, strike, warna teks, highlight/shading, ukuran & font, rata tengah/kanan/justify, tabel merge (`colspan`/`rowspan`), gambar tertanam (`word/media/*`), perataan titik dua (`Label : Nilai` → tabel 3 kolom rapi), dan bingkai tipis profesional (Opsi A)**.
  - Sanitasi XSS ketat (`sanitizeRichHtml`) menghapus `<script>`, `<iframe>`, `on*`, dan `javascript:`.
  - Menambahkan **3 mode di modal `Pratinjau & Cetak`**: **`Dokumen Asli`** (DOCX *rich* atau **PDF Blob Viewer asli**), **`Tampilan Rapi`** (auto-halus warna neon ke palet sekolah + Kop & TTD), dan **`Standar SIM`**, lengkap dengan tombol **`Unduh File Asli`** serta lencana **`Asli DOCX` / `Asli PDF`** pada kartu dokumen.

## v3.35.6 • Build 86
- **Sticky Top Bar `Tempat & Tanggal Dokumen` (`src/modules/bin-deeplearning.js`, `assets/unified-bridge.js`, `assets/store.js`, `src/modules/surat-resmi.js`):**
  - Menambahkan bilah **`Tempat` + `Tanggal` + tombol cepat `Hari Ini`** di **bagian atas panel `RPP+ & Perangkat`** (`#bindl_sign_bar`: `#bindl_sig_city`, `#bindl_sig_date`, `#bindl_sig_today`) dan **sticky top bar** pada modal **`Pratinjau & Cetak`** Perangkat Ajar (`#bm_pr_city`, `#bm_pr_date`, `#bm_pr_today`).
  - Menjadikan toolbar pratinjau cetak pada **`assets/unified-bridge.js`**, **`assets/store.js`**, dan **`src/modules/surat-resmi.js`** sebagai **`position: sticky; top: 0`** lengkap dengan tombol **`Hari Ini`** (`#ub_pg_today`, `#simPrintTodayBtn`, `#srPrintTodayBtn`) agar tetap terlihat saat menggulir ke blok tanda tangan.
  - Menyimpan pilihan terakhir di `localStorage` (`sim_doc_sign_prefs_v1`) sehingga otomatis dipakai lintas dokumen (termasuk ekspor **Word `.doc`**), sementara **footer kanan `Diunduh/Dicetak: ... WIB` tetap terkunci**.

## v3.35.5 • Build 85
- **Tempat & Tanggal Editable pada Semua Dokumen (`assets/store.js`, `assets/unified-bridge.js`, `src/modules/surat-resmi.js`, `src/modules/analisis-km.js`):**
  - Menambahkan input **`Tempat`** & **`Tanggal`** langsung pada toolbar pratinjau cetak di seluruh jalur dokumen (Jurnal, Rapor, Nilai, Presensi, Alumni/SKL, Transkrip, TATIB, Perangkat Ajar Deep Learning, LJK/OMR, Analisis KM, 10 Template Surat Resmi Nasional, Template Kustom `.docx/.pdf`, & SK Kepala Sekolah):
    - `assets/store.js`: `#simPrintCityInp` + `#simPrintDateInp` → memperbarui `#simSigDateText, .sim-sig-date` secara live.
    - `assets/unified-bridge.js`: `#ub_pg_city` + `#ub_pg_date` → memperbarui `.ub-sig-date` (termasuk tanda tangan `Guru Mata Pelajaran ...`) berulang kali dengan akurat.
    - `src/modules/surat-resmi.js`: `#srPrintCityInp` + `#srPrintDateInp` → memperbarui `.sr-sig-city` (untuk *Ditetapkan di ...* pada SK Kepsek) & seluruh `.sr-sig-date`.
    - `src/modules/analisis-km.js`: membungkus baris tanggal TTD dengan `.ub-sig-date`.
  - Footer kanan **`Diunduh/Dicetak: ... WIB`** tetap terkunci sesuai waktu unduh/cetak asli.

## v3.35.4 • Build 84
- **Surat Pernyataan Siswa Terpadu di `E-Poin TATIB & Surat Ortu` (`src/modules/tatib-data.js`, `assets/modules_ops.js`, `assets/store.js`):**
  - Menambahkan panel khusus **`Surat Pernyataan Siswa (Format Resmi Disiplin Positif)`** langsung di dalam menu **`7 Kebiasaan, TATIB & Wali` → `E-Poin TATIB & Surat Ortu`** dengan editor kiri + pratinjau kertas putih langsung di kanan (`#spLivePreview`).
  - Menyediakan kontrol **editable `Tempat Surat` (`#spSignPlace`)** dan **`Tanggal Surat` (`#spSignDate`, default hari ini)**, nama/kelas/alamat siswa, uraian perbuatan, kode disiplin positif, tanggal kejadian, konsekuensi, serta nama Orangtua, Wali Kelas, dan Guru BK/Koordinator TATIB.
  - Tombol cepat **`Tarik dari Siswa & Form E-Poin`**, **`Blanko Kosong (Siap Tulis)`** (garis titik-titik sesuai foto resmi sekolah), **`Cetak / Simpan PDF`**, dan **`Unduh Word (.doc)`**.
  - Menambahkan opsi `hideSignatures`, `hideDocTitle`, `cityPrefix`, dan `defaultDateIso` pada `SimStore.openPrintReport()` / `exportWordDoc()` sehingga *Surat Pernyataan* dan *Laporan Akhir TATIB* tampil bersih tanpa duplikasi blok tanda tangan/judul.

## v3.35.3 • Build 83
- **Footer Tetap Sesuai Draf Awal & Tanggal Tanda Tangan Editable (`assets/store.js`, `assets/unified-bridge.js`, `src/modules/surat-resmi.js`, `src/modules/tatib-data.js`):**
  - Mengembalikan **footer kanan `Diunduh/Dicetak: ... WIB`** agar **tetap terkunci** sesuai waktu unduh/cetak asli pada seluruh dokumen cetak PDF.
  - Pemilih **`Tanggal Cetak`** (default hari ini) kini **hanya mengubah baris tanggal pada blok tanda tangan** (`Kota, DD Bulan YYYY` / `Pada tanggal DD Bulan YYYY` di atas jabatan penandatangan) melalui `#simSigDateText`, `.sim-sig-date` (termasuk TATIB Surat Pernyataan & Laporan Akhir), `.sr-sig-date` (Studio Persuratan Resmi: `berita_acara`, `dual_stempel`, `single_kepsek`, `sk_kepsek`), dan `applyCustomPrintDate()` pada `UnifiedBridge.printHtml`.

## v3.35.2 • Build 82
- **Edit Tanggal Cetak Dokumen (`assets/store.js`, `assets/unified-bridge.js`, `src/modules/surat-resmi.js`):**
  - Menambahkan input pemilih **`Tanggal Cetak`** langsung pada toolbar non-cetak (`.no-print` / modal pratinjau) di seluruh jalur cetak PDF: `#simPrintDateInp` (`openPrintReport`), `#ub_pg_date` (`UnifiedBridge.printHtml` — Perangkat Ajar/LJK/Rapor), dan `#srPrintDateInp` (`SimSuratResmi` — Surat Resmi).
  - Mengubah tanggal otomatis memperbarui **tanggal tanda tangan** (`#simSigDateText` / regex tanggal tanda tangan `printHtml`) dan **footer kanan `Diunduh/Dicetak: ... WIB`** secara live sebelum mencetak atau menyimpan PDF.

## v3.35.1 • Build 81
- **Standarisasi Nama File Unduh/Cetak (`DOC/PDF/XLSX`) & Footer Rata Kiri + Tanggal/Waktu Rata Kanan (`assets/store.js`, `assets/unified-bridge.js`, `src/modules/surat-resmi.js`, `src/modules/bin-deeplearning.js`, `src/modules/prota-promes-engine.js`):**
  - Menambahkan helper `sanitizeDocFilename()`, `formatDownloadTimestamp()` (`DD Bulan YYYY, HH.mm WIB`), dan `buildDocFooterHtml()`.
  - Seluruh jalur **PDF/Cetak (`<title>` dokumen & `document.title` sementara)**, **Word (`.doc`)**, dan **Excel (`.xlsx`)** (termasuk Jadwal Waka, Prota/Promes ber-rumus `=SUM`, Bank Perangkat Deep Learning, Laporan TATIB, Surat Pernyataan, & Studio Persuratan Resmi) kini memakai **nama sesuai judul dokumen** (bersih dari karakter ilegal).
  - Setiap dokumen cetak & Word kini menyertakan footer 2 kolom: **rata kiri** (`SIM [Nama Sekolah] Pro • [Judul Dokumen]`) dan **rata kanan** (`Diunduh/Dicetak: [Tanggal], [HH.mm] WIB`).

## v3.35.0 • Build 80
- **Transformasi Penuh Menu `BK` → `TATIB` & Disiplin Positif (`src/modules/tatib-data.js`, `assets/modules_ops.js`, `assets/store.js`, `assets/app.js`, `assets/unified-bridge.js`, `index.html`, `sw.js`):**
  - Mengubah label tab menjadi **`7 Kebiasaan, TATIB & Wali`** → **`E-Poin TATIB & Surat Ortu`** (tetap memakai kunci internal `bkPoints` agar 100% kompatibel dengan data lama, Cloud GAS & Brankas Periode).
  - Memasukkan seluruh isi resmi PDF sekolah **`TATA TERTIB DISIPLIN POSITIF SISWA + KONSEKUENSI + SURAT PERNYATAAN`**: **Kategori A (`A1–A13`, `-10` s.d. `-90`)**, **Kategori B (`B1–B12`, `-5` s.d. `-10`)**, **Prestasi (`P1–P7`, `+10` s.d. `+60`)**, serta **Tabel Konsekuensi `10/20/25/30/50/75/85/>=90` + aturan khusus #9 & #10**.
  - **Pencarian Nama Siswa Cepat** (`#bkStuSearch` + tombol `Cari` & `Reset` + badge hasil) yang menyaring dropdown `#bkStu`, **Mode Input Massal (Razia)**, **Tanggal Kejadian** (`#bkDate`), **Dropdown Item Disiplin Positif** auto-isi kode/poin/kategori/keterangan, serta **Master Item Kustom Sekolah** (`tatibConfig.customItems`, tersinkron Cloud GAS).
  - **Grafik & Diagram Pelanggaran Kelas (SVG Offline):** mode **Harian / Bulanan / Semester** (diagram batang poin per kelas, donut kategori terbesar, dan 4 kartu KPI).
  - **Pejabat Laporan Akhir & Surat Pernyataan:** dropdown **Koordinator TATIB** dari Data GTK + auto-fill **Kepala Sekolah & NIP**, cetak **Laporan Akhir TATIB (PDF)** ber-TTD 2 kolom (offset stempel `30mm`), cetak **Surat Pernyataan** sesuai halaman 3 PDF (4 penandatangan: Orangtua, Siswa, Wali Kelas, Koordinator TATIB/Guru BK), tombol **WA Ortu (`+628...`)**, dan **Ekspor CSV**.

## v3.34.1 • Build 79
- **Perangkat Ajar Tetap Terbuka Lintas Semester & Tahun Pelajaran (`assets/store.js`, `index.html`):**
  - Menghapus `"documents"` dari **`PERIOD_SCOPED_KEYS`** dan menonaktifkan pengosongan **`applyDlBackup(null)`** saat `switchPeriodView()` berjalan, sehingga **RPP+, LKPD, Modul Ajar, serta seluruh 267+ dokumen Bank Perangkat Deep Learning & hasil impor guru** tetap terbuka, utuh, dan siap dipakai di semua semester (`Ganjil`/`Genap`) maupun tahun pelajaran.
  - Opsi `#pmCopyDocs` pada modal **Brankas Periode** diperbarui menjadi centang permanen **`Perangkat Ajar selalu terbuka lintas semester & TP`**.

## v3.34.0 • Build 78
- **Isolasi Penuh Lintas Semester & Tahun Pelajaran (`assets/store.js`, `assets/app.js`, `src/modules/bin-deeplearning.js`):**
  - Menambahkan **`agendas`** ke dalam **`PERIOD_SCOPED_KEYS`** sehingga agenda kalender & notifikasi gelembung WA ikut **disembunyikan** saat pindah ke Semester Genap / Tahun Pelajaran baru, lalu **muncul kembali utuh** saat semester/TP sebelumnya dipanggil.
  - Memperbaiki fallback pembacaan `AGENDA_KEY` di `app.js` & `store.js` (`getActiveNotifications`) agar array `agendas: []` pada semester baru tidak menarik ulang agenda semester sebelumnya.
  - Menghubungkan perubahan **Tahun Pelajaran / Semester** pada modal **Identitas Sekolah Perangkat Ajar** (`bin-deeplearning.js`) langsung ke **`SimStore.switchPeriodView()`**.
  - Menampilkan ringkasan jumlah **Agenda** & **Surat Keluar** per arsip di modal **Brankas Periode** beserta pesan konfirmasi penyimpanan aman.

## v3.33.3 • Build 77
- **Fix Letupan Api & Bintang Tak Muncul di Edge & Chrome Laptop (`assets/app.css`, `assets/app.js`, `pip/src/styles.css`):**
  - Memperbaiki akar masalah **`@media (prefers-reduced-motion: reduce)`** (aktif otomatis pada laptop Windows yang mematikan *Animation Effects*): sebelumnya `animation: none` membekukan `.fw-burst`, `.fw-star`, dan `.fw-ember` pada `opacity: 0` (hilang total!). Kini tetap tampil jelas dengan kilau statis lembut (`opacity: 0.82 / 0.96 / 0.88`) dan marquee santai `90s`.
  - Menambah ruang atas/bawah desktop (`padding: 36px 0 28px`) dan menggeser posisi `.fw-b1..b5` ke `24%–76%` agar letupan tidak terpotong di layar lebar.
  - Menambahkan **`ensureMitraFxLayer()`** di `assets/app.js` agar `.mitra-fx-layer` selalu tersedia meski browser sempat memuat cache HTML lama.
  - Menyelaraskan fallback `opacity` `.burst-node` / `.burst-spark` di `pip/src/styles.css`.

## v3.33.2 • Build 76
- **Optimalisasi Efek Letupan Api & Bintang Meledak untuk Semua Perangkat (`assets/app.css`, `pip/src/styles.css`):**
  - Menaikkan `.mitra-fx-layer` ke **`z-index: 3` (`pointer-events: none`)** dan menggeser posisi **5 `.fw-burst`** ke bingkai atas & bawah sehingga warna letupan api & bintang meledak **selalu terlihat jelas** tanpa tertutup lencana mitra putih maupun menghalangi klik/tap.
  - Breakpoint responsif penuh: **Desktop (`64s`, `118px`)**, **Tablet `<=1024px` (`56s`, `96px`)**, dan **HP/Mobile `<=640px` (`52s`, `74px`, `overflow-x: clip`, badge kompak)**.
  - Menyelaraskan laju slider **`SIM-PIP (/pip/)`** (`36s` → **`64s`** desktop / **`52s`** HP).

## v3.33.1 • Build 75
- **Animasi Marquee Mitra Lebih Santai + Letupan Api & Bintang Meledak Warna Cantik (`index.html`, `assets/app.css`):**
  - Memperlambat laju slider mitra dari **`24s`** → **`64s linear infinite`** agar jauh lebih santai, nyaman dibaca, dan mudah diklik (tetap berhenti saat hover).
  - Menambahkan lapisan efek **`.mitra-fx-layer`** murni CSS GPU-accelerated (60fps, nol beban JS) berisi **5 letupan kembang api warna-warni (`.fw-burst`)**, **8 bintang meledak 4-ujung (`.fw-star`)**, dan **6 percikan bara api (`.fw-ember`)** dengan dukungan mode terang/gelap serta `prefers-reduced-motion`.

## v3.33.0 • Build 74
- **#1 HTTP Security Headers (`vercel.json`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`, dan `Content-Security-Policy-Report-Only` (aman untuk GAS/CDN/kamera lokal).
- **#2 PBKDF2-SHA256 PIN, Anti Brute-Force Lockout & Auto-Lock Idle (`assets/store.js`, `assets/app.js`):** upgrade otomatis hash PIN ke **PBKDF2 100.000 iterasi + salt acak**, penguncian portal 5 menit setelah 5× salah + log audit, serta **Auto-Lock layar idle** (bawaan 15 menit untuk `ADMIN`/`KEPALA_SEKOLAH`/`TAS`, plus tombol `Kunci Layar`).
- **#3 & #4 GAS Rate-Limiting & Tanda Tangan QR `HMAC-SHA256` (`gas/code.gs`, `cek.html`):** throttle percobaan `syncKey` salah via `CacheService`, endpoint **`simSignDocumentQr`** & **`simVerifyDocumentQr`** berbasis `QR_HMAC_SECRET`, dan dukungan verifikasi `|SIG:` online di `cek.html`.
- **#5 Backup Terenkripsi `.simbak` (`AES-256-GCM`) (`assets/store.js`, `assets/modules_ops.js`):** ekspor/pulih seluruh data + template surat kustom menggunakan passphrase via Web Crypto `AES-256-GCM`.
- **#6 Validasi Berkas & Sinkron Cloud Template Surat Kustom (`src/modules/surat-resmi.js`, `assets/unified-bridge.js`):** batas ukuran **8 MB**, blokir 0-byte & ekstensi di luar `.docx/.doc/.pdf/.txt`, serta sinkronisasi **`customLetterTemplates`** lewat snapshot Cloud GAS.
- **#7, #8 & #9 Skor Kesehatan Keamanan, Privasi UU PDP, Sync Diff, Watermark & Shimmer:** kartu skor 0–100 di `governance/otoritas`, modal kepatuhan **UU No. 27/2022 (UU PDP)**, ringkasan **Sync Diff** otomatis, **Watermark Cetak** opsional (`ASLI`/`SALINAN`/`ARSIP SEKOLAH`/`DRAFT`), dan utilitas CSS `.sim-skeleton`.
- *Catatan #10:* Pembaruan `actions/checkout@v4` → `@v5` pada `.github/workflows/sync-ecosystem.yml` dilakukan langsung melalui editor web GitHub karena batasan scope token OAuth `workflow`.

## v3.32.0 • Build 73
- **Insert Template Surat Kustom (`.docx`, `.doc`, `.pdf`, `.txt`) pada `1. Buat Surat Resmi` (`src/modules/surat-resmi.js`):**
  - Menambahkan tombol **`+ Insert Template (.docx / .pdf)`** (`#btnSrImportTpl`) dan panel editor interaktif `#srImportTplPanel` untuk TU/TAS/Admin menambahkan template surat sesuai kebijakan sekolah.
  - Mengekstrak isi & tabel secara **offline di browser** (`SimPerangkatImporter.parseArrayBuffer()` dengan fallback `JSZip` / `pdfjsLib` / `FileReader` untuk `.txt`), otomatis mendeteksi mode header (`meta`/`titled`), klasifikasi & sifat surat.
  - **100% Editable**: nama template, perihal default, mode header (`meta`/`titled`/`none`), ukuran kertas (`A4`/`F4`), mode TTD (`single_kepsek`/`dual_stempel`/`berita_acara`), isi surat, tabel kolom `|`, serta tombol sisip **16 token placeholder otomatis** (`{NOMOR}`, `{TANGGAL}`, `{SEKOLAH}`, `{NAMA_SISWA}`, `{NIS}`, `{KELAS}`, `{NAMA_PEGAWAI}`, `{NIP_PEGAWAI}`, dll.).
  - Template kustom tersimpan persisten di `localStorage` (`simsekolah_custom_letter_templates_v1`), tampil di grup terpisah dropdown `#srTplSelect`, mendukung **`Simpan Template`** (update) & **`Hapus Template`**.
  - Menambahkan **`customTplSnapshot`** pada setiap arsip surat keluar di `Buku Agenda Surat Keluar` agar cetak ulang PDF / ekspor Word `.doc` / edit tetap aman walau template kustom dihapus kemudian.
  - Berfungsi otomatis di **`index.html`** dan **`cloud.html`** (`smartedu-views.js` memuat `SimSuratResmi.mount`).

## v3.31.1 • Build 72
- **Kunci Ketat Otoritas `Reset Bawaan` & `Hapus` Perangkat Ajar (`assets/store.js`, `assets/unified-bridge.js`, `src/modules/bin-deeplearning.js`, `26.SmartEdu/index.html`):**
  - Menambahkan izin resmi **`resetOrDeletePerangkat`** di `SimStore.canRole()` (selalu aktif walau mode strict dimatikan) yang **hanya mengizinkan `ADMIN`, `KEPALA_SEKOLAH`/`KEPSEK`, dan `WAKA_AKADEMIK`/`Waka Kurikulum`** (baik dari peran aktif maupun jabatan guru di Data Guru).
  - Menyembunyikan tombol **`Reset Bawaan`** (`#bindl_reset`) dan **`Hapus`** (`[data-bact="del"]`) bagi Guru biasa, TAS/TU, dan Siswa/Ortu (menampilkan lencana info `Reset/Hapus: Admin · Kepsek · Waka`), serta memblokir langsung pada handler klik (*defense in depth*).
  - Disinkronkan ke **`26.SmartEdu-Claude-Antigravity-Pak-Ilyas`** (`smartedu26-v50`).

## v3.31.0 • Build 71
- **Dropdown Daftar Nama Guru + Auto-Fill NIP & Mapel di Modal `Identitas Sekolah & Logo Kop Surat (Offline)` (`src/modules/bin-deeplearning.js`):**
  - Menambahkan dropdown **`#oid_guru_pick`** yang otomatis menarik seluruh guru dari **Data Guru Sekolah** (`SimStore` / `localStorage simsekolah_unified_v2` / Cloud GAS) dan langsung mengisi **Nama Guru (`#oid_guru`)**, **NIP (`#oid_gnip`)**, serta **Mata Pelajaran (`#oid_mapel`)**.
  - Menambahkan pilihan lengkap **25+ Mapel Kemendikdasmen 2025** (dikelompokkan dengan `<optgroup>`) + opsi **`➕ Mapel Lainnya (Ketik Sendiri)`** (`#oid_mapel_custom`), disimpan sebagai `teacher_mapel` dan tampil di kartu spesifikasi & pengesahan cetak.
- **Bank Perangkat Ajar Lengkap SELURUH 14 Mapel SMP Kelas VII, VIII & IX (`src/modules/kurikulum-semua-mapel-dl.js`):**
  - Melengkapi **CP (BSKAP 046/2025), ATP, Prota, Promes (30 mgg Ganjil/Genap), KKTP (4 interval) & Modul Ajar Deep Learning** untuk **14 mapel** (BIN, Matematika, IPA, IPS, Bahasa Inggris, Pendidikan Pancasila, KKA, PAIBP, PJOK, Informatika, Seni Budaya, Prakarya, Bahasa Daerah & BK) across **Kelas VII, VIII & IX** tanpa menduplikasi dokumen yang sudah ada.
  - Seluruh Prota & Promes siap langsung diatur JP otomatis dan diekspor ke **Excel (`.xlsx`) ber-rumus `=SUM(...)`**.

## v3.30.0 • Build 70
- **#1 Auto-Notify Banner "Versi Baru Tersedia" (`assets/app.js`, `index.html`, `26.SmartEdu/index.html`):** cek otomatis `version.json` saat buka/kembali ke tab/tiap 10 menit, menampilkan tombol **Muat Ulang ke Versi Baru** yang membersihkan cache Service Worker (plus fix sinkron `APP_BUILD = 70`).
- **#2 Paritas Dark Mode `SIM-PIP Terpadu (/pip/)` & Badge Versi Footer `26. SmartEdu One`:** menambahkan tombol `#btn-theme-toggle` + CSS `body.theme-dark` di `sim-sekolah-pro/pip/`, serta badge `#se26FooterVer` live di footer `26. SmartEdu One`.
- **#3 Ekspor Prota & Promes ke Excel (`.xlsx`) Ber-Rumus `=SUM(...)` Aktif (`prota-promes-engine.js v1.1.0`, `bin-deeplearning.js`):** tombol **`Unduh Excel (.xlsx)`** di pratinjau Prota/Promes menghasilkan sheet `Prota` / `Promes Ganjil` / `Promes Genap` ber-rumus `=SUM(...)` aktif & lebar kolom rapi (tersinkron ke `26.SmartEdu/lib/`).
- **#4 Rapikan Workflow GitHub Actions:** menghapus duplikat `scripts/github-workflow-sync-ecosystem.yml` dan menaikkan `actions/checkout@v4` → **`actions/checkout@v5`**.
- **#5 Pengingat Mingguan Otomatis Admin (`gas/weekly-digest.gs` & `gas/PANDUAN-PENGINGAT-OTOMATIS.md`):** *Time-driven Trigger* Senin 07:00 WIB untuk rekap siswa PIP belum lapor, guru belum isi jurnal 7 hari, agenda `H-3` s.d. Hari Ini, log ke `AuditLog`, serta kirim via Telegram Bot dan/atau Email (`ScriptProperties`).

## v3.29.0 • Build 69
- **Opsi C — Pusat Update & Sinkronisasi Ekosistem (3 Aplikasi Terpadu):**
  - Menambahkan manifest **`ecosystem.json`** + header CORS `Access-Control-Allow-Origin: *` pada `version.json` di **`sim-sekolah-pro`**, **`26.SmartEdu`**, dan **`28. LAPORAN PIP`**.
  - Menambahkan **Panel `Status Versi Ekosistem`** di menu Admin **`Cloud & Sinkron`** (`assets/modules_ops.js`) untuk memantau versi live **SIM Sekolah Pro**, **SIM-PIP `/pip/`**, **26. SmartEdu One**, dan **SIM-PIP Mandiri** (`Tersinkron ✓` / `Perlu Update` / `Offline`).
  - Menambahkan skrip 1-klik lokal **`scripts/sync-ecosystem.ps1`** (mendukung `-DryRun`, `-SkipPush`, `-SkipDeploy`, `-IncludePipUi`, validasi sintaks JS, guard timestamp, & *Privacy Guard* pemblokir `seed-data.js`).
  - Menambahkan workflow otomatis **GitHub Actions** (`.github/workflows/sync-ecosystem.yml`) berbasis secret **`ECOSYSTEM_SYNC_TOKEN`** (aman tanpa token di browser; default hanya menyinkronkan file identik `prota-promes-engine.js` & `gas-receiver/Code.gs`, opsi `sync_pip_ui` manual) beserta panduan **`scripts/README-SYNC-EKOSISTEM.md`**.
  - Menambahkan `version.json` & `vercel.json` pada **`26.SmartEdu-Claude-Antigravity-Pak-Ilyas`**.

## v3.28.2 • Build 68
- **Upgrade `Infinite Logo Slider` Mitra PIP (`SIM-PIP v1.12.4`: `pip/index.html`, `pip/src/app.js`, `pip/src/widgets.js`, `pip/src/styles.css`, sinkron ke `28. LAPORAN PIP/` & `FOLDER-KHUSUS-GITHUB/`):**
  - Memindahkan slider logo mitra tepat di **bawah 4 kartu statistik Dashboard** (menghapus posisi lama di footer).
  - Animasi **CSS marquee horizontal tanpa putus** dengan **efek pudar lembut (*gradient mask*)** di tepi kiri/kanan dan **berhenti otomatis saat kursor diarahkan** (*hover* / *focus-within*).
  - Setiap lencana mitra kini memiliki **link resmi langsung** dengan ikon panah `↗`: Profil Sekolah Kemendikdasmen (NPSN), Dispendik Kab. Mojokerto, Tabungan BRI SimPel, Puslapdik Kemendikdasmen, SIPINTAR PIP, dan Panduan Verifikasi Tim PIP (`#petunjuk`).
  - Menambahkan efek **sinar meledak-ledak cantik** (*starburst rays* 12-sinar + 6 kilau bintang 4-sudut GPU-accelerated), tepian cahaya memutar, dan ekor warna meruncing (mendukung *light/dark mode*, *hover pause*, `prefers-reduced-motion`, dan tersembunyi saat cetak).

## v3.28.1 • Build 67
- **Perbaikan Kritis Distribusi `Prota ↔ Promes` (`src/modules/prota-promes-engine.js`, `src/modules/bin-deeplearning.js`, `26.SmartEdu/index.html`):**
  - Memperbaiki *typo* **`getMergedDocuments` → `getMergedDocs`** yang sebelumnya memicu `ReferenceError` saat mengklik **`Distribusi ke Promes →`**, **`← Tarik & Distribusi dari Prota`**, maupun generator **`+ Prota/Promes Otomatis`**.
  - Menambahkan **`isProtaGroupRow()`** agar baris pemisah **`SEMESTER I (GANJIL)`** dan **`SEMESTER II (GENAP)`** tidak ikut terhitung sebagai baris TP — kini **BIN Kelas VII (`62/62`), VIII (`37/37`), dan IX (`46/46`)** cocok **100%** dengan total tepat **`216/216 JP`** tanpa selisih.
  - Menambahkan pembaruan *real-time* `Target/Selisih` saat mengubah input `JP/Minggu`, `Mgg Ganjil/Genap`, `Cadangan JP`, pengisian otomatis field **Alokasi Waktu**, guard jika JP Prota masih `0`, serta rincian hasil distribusi **`Ganjil X JP, Genap Y JP`** langsung pada notifikasi & status bar.
  - Menyinkronkan identik **`prota-promes-engine.js v1.0.1`** ke **`26.SmartEdu-Claude-Antigravity-Pak-Ilyas/lib/`** dan menaikkan `sw.js` ke **`smartedu26-v48`**.

## v3.28.0 • Build 66
- **Pengaturan JP Otomatis Program Tahunan (`Prota`) ↔ Program Semester (`Promes`) Lintas Semua Mapel Kelas VII, VIII & IX (`src/modules/prota-promes-engine.js`, `src/modules/bin-deeplearning.js`):**
  - Menambahkan modul *zero-dependency* **`SimProtaPromesEngine`** dengan preset JP/minggu standar Kemendikdasmen (BIN 6, MTK/IPA 5, IPS/ING 4, PPN/PAIBP/PJOK 3, Informatika/KKA/Seni/Prakarya/B. Daerah 2, BK 1).
  - **Editor Prota:** panel pengaturan `JP/Minggu`, `Mgg Ganjil/Genap`, `Cadangan JP`, `Seragam JP`, tombol **`Bagi Rata JP`**, **`Isi Seragam`**, **`Hitung TOTAL`**, **`Distribusi ke Promes →`**, dan penjumlahan `TOTAL` *real-time* saat mengetik.
  - **Editor Promes:** tombol **`← Tarik & Distribusi dari Prota`**, **`Distribusi Ulang Minggu`**, **`Hitung Jumlah Jam`**, dukungan blokir minggu libur/asesmen (`L`/`STS`/`SAS`/`ASAT`), serta penjumlahan otomatis **`JUMLAH JAM PELAJARAN`** (total semester & per 30 kolom minggu *Juli–Desember* / *Januari–Juni*).
  - **Generator `+ Prota/Promes Otomatis`:** membentuk pasangan Prota + Promes untuk **semua mapel & kelas VII–IX** (otomatis menarik Bab & TP dari ATP bila tersedia).
- **Sinkronisasi Zero-Overlap ke `26.SmartEdu-Claude-Antigravity-Pak-Ilyas` (`smartedu-one`):**
  - Menyalin identik `prota-promes-engine.js` ke `lib/prota-promes-engine.js`, menambahkan hook tipis di `index.html` (`#bindl_gen_pp`, `#bf_mapel`, `#bf_jp_panel`), dan menaikkan `sw.js` ke `smartedu26-v47` tanpa menimpa struktur asli repo tersebut.
- **Pembaruan Petunjuk (`assets/modules_ops.js`):** memperbarui langkah **Guru & Wali Kelas** dengan panduan Prota/Promes JP Otomatis.

## v3.27.0 • Build 65
- **Bar Navigasi Bawah 5 Slot Modern di `SIM-PIP v1.11.0` (`pip/src/widgets.js`, `pip/src/styles.css`, `pip/src/app.js`):**
  - Menambahkan `.pip-dock-fixed` (gaya kapsul aktif teal bercahaya seperti SIM Sekolah Pro) & Bottom Sheet Drawer **`Lainnya`** yang otomatis menyesuaikan mode **Operator** (`Beranda | Data & Foto | Cetak | Nominasi | Lainnya`) dan **Siswa/Ortu** (`Beranda | Lapor PIP | Kalender | Petunjuk | Lainnya`), mengangkat gelembung WA agar tidak tertutup, tersembunyi saat cetak, dan disinkronkan identik ke **`28. LAPORAN PIP/`** & **`FOLDER-KHUSUS-GITHUB/`**.
- **Penyelarasan Model Kalender & +Agenda di `SIM Sekolah Pro` (`index.html`, `assets/app.css`, `assets/app.js`):**
  - Mengubah `#agenda` ke bingkai **warna mengalir** (`.cal-flowing-frame`), grid 2 kolom kompak, tombol **`Hari Ini`**, **legenda titik warna** (`Agenda`, `Pengumuman`, `PIP`), **filter kategori cepat**, **hitung mundur otomatis** (`HARI INI`/`BESOK`/`H-x`), tombol **Bagikan WA**, dan menampilkan **agenda PIP publik** langsung di dalam kalender utama (plus tautan *Buka PIP*).
- **Termasuk perbaikan `v1.10.2`–`v1.10.3`:** suppression flag palsu *Menunggu Push*, tombol `Aktifkan PIN Sync`, dan perlindungan anti-timpa snapshot kosong (`blockedEmptyLocal` / `blockedEmptyRemote`).

## v3.26.1 • Build 64
- **Pembaruan Menyeluruh Menu Petunjuk (`assets/modules_ops.js`, `pip/src/app.js`):**
  - **Petunjuk SIM-PIP (`v1.10.1`, ikut disinkronkan ke `28. LAPORAN PIP/` & `FOLDER-KHUSUS-GITHUB/`):** memperbarui tab **Siswa & Orang Tua** (verifikasi Cloud `verifyStudent`, `+628...`, kalender 2 kolom & legenda warna, gelembung WA titik merah + angka & mute, tombol `← SIM Utama`), tab **Operator / Tim PIP** (sinkron 2 arah `MasterPIP`, `Cloud Rev #X`, `Salin Link Setup #setup=...`, jembatan notif WA ke SIM Utama), dan tab **Cloud GAS** (panduan deploy ulang *New version* & aturan privasi repo publik).
  - **Petunjuk 5 Peran SIM Sekolah Pro (`OpsModules.guide`):** memperbarui panduan `ADMIN`, `TAS`, `GURU`, `SISWA_ORTU` (Mitra Pendidikan, SIPINTAR PIP, Laporan PIP, SimPel, Salin NISN, iPusnas, belajar.id, Kartu KTP GTK, Notif WA `+628...`, Auto-Draft) dan menaikkan tabel **`Panduan 8 Link Resmi`** menjadi **`Panduan 9 Link Resmi Sekolah`** (termasuk `siswa_pip_lapor`).

## v3.26.0 • Build 63
- **Sinkronisasi 2 Arah Master PIP (`SIM-PIP v1.10.0`: `pip/gas-receiver/Code.gs`, `pip/src/db.js`, `pip/src/app.js`):**
  - Menambahkan sheet `MasterPIP` (chunk `30.000` karakter) di `gas-receiver/Code.gs` beserta endpoint `masterMeta`, `getMasterSnapshot` (wajib Token + PIN Tim PIP), `saveMasterSnapshot` (monoton `rev + 1`), dan `verifyStudent` (verifikasi NISN + Tanggal Lahir sisi server tanpa mengunduh seluruh 55 siswa ke browser publik).
  - Menghapus duplikasi deklarasi fungsi `setupPublicSheetIfNeeded()`.
  - Menambahkan *auto-push* debounced (`1.8s`), *auto-pull* saat login PIN / buka aplikasi / `visibilitychange`, strip **`Cloud Rev #X`** + tombol **`Sinkron 2 Arah`** di Dashboard, Kartu `0` di tab Sync (`Tarik`, `Dorong`, `Sinkron 2 Arah`, **`Salin Link Setup Tim PIP`** `#setup=...`), serta fallback `verifyStudentViaGasCloud` di Portal Siswa.
  - Menyinkronkan identik ke proyek asli **`28. LAPORAN PIP/`** dan **`FOLDER-KHUSUS-GITHUB/`** tanpa menimpa `src/seed-data.js` di masing-masing proyek.

## v3.25.0 • Build 62
- **Kalender Compact 2 Kolom & Bingkai Warna Mengalir pada `SIM-PIP v1.9.0` (`pip/src/widgets.js`, `pip/src/styles.css`, `pip/src/app.js`):**
  - Mengubah kartu `.agenda-red-frame` menjadi bingkai **warna mengalir modern** (`@property --pip-beam-angle` + `conic-gradient` + outer soft glow, ramah `prefers-reduced-motion`).
  - Memadatkan layout menjadi **2 kolom responsif** (`cal-left-col` grid tanggal kompak + **Legenda Titik Warna Mini**; `cal-right-col` Tanggal Terpilih + **Filter Cepat Kategori** `Semua`/`Agenda`/`Aktivasi`/`Pencairan` + **Hitung Mundur Otomatis** `HARI INI`/`BESOK`/`H-x` + CRUD Agenda).
  - Menambahkan **multi-dot warna per kategori event** (`Agenda`, `Pencairan`, `Batas Aktivasi`, `SK / Laporan`).
- **Notifikasi Agenda/Pengumuman di Gelembung WA PIP + Jembatan ke SIM Utama (`pip/src/widgets.js`, `assets/store.js`, `assets/app.js`):**
  - Mengganti titik merah polos dengan **badge titik merah berdenyut + angka jumlah belum dibaca** (`#wa-notif-badge`, `1`–`9+`), daftar notif maks. 4 item di dalam gelembung WA, suara chime Web Audio + mute toggle, `Tandai Dibaca`, klik item lompat ke tanggal kalender, penyaringan peran (`team` tersembunyi di mode siswa), dan format nomor **`+628...`**.
  - Menambahkan **jembatan lintas aplikasi (`sim_pip_public_notifs_v1`)** agar agenda PIP publik ikut muncul di gelembung WA utama **SIM Sekolah Pro** (`target: 'pip'`).
- **Sinkronisasi Identik ke Proyek Asli (`28. LAPORAN PIP` & `FOLDER-KHUSUS-GITHUB`):**
  - Menyalin `src/widgets.js`, `src/styles.css`, `src/app.js`, `version.json`, `sw.js`, dan memperbarui label versi `index.html` ke `v1.9.0` tanpa menimpa `src/seed-data.js` di masing-masing proyek.

## v3.24.0 • Build 61
- **Integrasi Penuh Proyek `28. LAPORAN PIP` ke `sim-sekolah-pro/pip/` (`pip/`, `modules_ops.js`, `unified-bridge.js`):**
  - Menyalin sub-aplikasi PWA `SIM-PIP` lengkap (pembukuan dana Anti-Monev, 4 foto pencairan/nota/barang, KTP Ayah & Ibu atas-bawah, KK, Akta Lahir, SK Aktivasi SimPel, ekspor PDF/ZIP, Word `.docx`, Excel `.xlsx`, dan `gas-receiver/Code.gs`) ke folder `pip/` dengan tombol kembali `← SIM Utama`.
  - Menggunakan `pip/src/seed-data.js` bersih (tanpa data pribadi 55 siswa) karena repo GitHub `ilyas6908/sim-sekolah-pro` bersifat publik — operator mengimpor Excel/CSV/JSON secara lokal atau lewat Google Drive sekolah sendiri.
  - Menambahkan sub-tab **`tu_ops → Laporan PIP & Berkas`** (dengan opsi iframe preview), item Katalog/`Ctrl+K`, serta link undangan ke-9 **`Link Siswa: Lapor Dana & Unggah Foto PIP`**.
- **Layanan Pendidikan Siswa/Ortu & Analitik Mitra (`store.js`, `app.js`, `modules_ops.js`):**
  - Menambahkan mitra **Laporan PIP & Berkas**, **iPusnas (Perpusnas)**, dan **Akun belajar.id** (total 19 mitra resmi; siswa/ortu otomatis masuk ke `pip/index.html?mode=lapor`).
  - Menambahkan tombol **Salin NISN Saya**, kartu **Layanan PIP**, & **Panduan Aktivasi Rekening SimPel** di `governance/ortu`, serta penghitung klik populer mitra (`recordPartnerClick` / `getPartnerClickCount`).

## v3.23.0 • Build 60
- **Mitra Interaktif Sekali Klik + SIPINTAR PIP (`store.js`, `unified-bridge.js`, `index.html`, `app.js`, `app.css`, `modules_ops.js`):**
  - Seluruh pill pada marquee `#mitra` (di bawah Hero dengan sinar melingkar bergerak) kini dapat diklik langsung ke situs resmi Kemendikdasmen/BKN atau modul internal aplikasi, ditambah tombol **Lihat Semua Mitra & Tautan Pendidikan** (modal grid kartu ramah HP).
  - Menambahkan **SIPINTAR PIP (`https://pip.kemendikdasmen.go.id/`)**, **Rumah Pendidikan**, **Cek NISN Resmi**, **Buku Digital SIBI**, **ULT Pengaduan (177)**, **Dapodik Terpadu**, **Info GTK**, **Rapor Pendidikan**, **ASN Digital (BKN)**, dan menyelaraskan `Firebase Cloud` → **`Google Workspace / GAS`**.
  - **Pembatasan peran cerdas:** `SISWA_ORTU` hanya melihat tautan belajar, PIP, NISN, SIBI, ULT, sekolah & cek QR (tautan internal GTK/Admin disembunyikan).
  - **Panel Kelola Mitra (Admin Only)** di `Tata Kelola → Mitra & Tautan Pendidikan` (`Tambah / Edit / Aktif-Nonaktif / Hapus / Reset Default`) + sinkron Cloud GAS (`partnerLinks`) + kolom **Website Resmi Sekolah** di modal *Atur Sekolah*.

## v3.22.0 • Build 59
- **Posisi Mitra di Bawah Hero & Sinar Melingkar Bergerak (`index.html`, `app.css`):**
  - Memindahkan `<section id="mitra">` (strip marquee berjalan) tepat di bawah blok Hero (`#beranda`).
  - Menambahkan animasi sinar melingkar bergerak (`@property --sim-beam-angle` + `conic-gradient` mask) pada setiap `.partner-pill`, badge `.hero-kicker`, dan `.section-kicker` (ramah mode gelap/terang & menghormati `prefers-reduced-motion`).
- **Sinkron Agenda Lintas Perangkat & Notifikasi Cerdas (`store.js`, `unified-bridge.js`, `app.js`, `modules_ops.js`):**
  - Menyimpan `agendas` di `SimStore` & `MASTER_FIELDS` Cloud GAS (migrasi otomatis dari `AGENDA_KEY`).
  - Menambahkan prioritas (`Info`, `Penting`, `Darurat`), target audiens (`Semua`, `GURU`, `SISWA_ORTU`, `TAS`), masa berlaku (`expiresAt`), hitung mundur (`HARI INI`, `BESOK`, `H-2..H-7`), bunyi *chime* Web Audio + tombol mute (🔇/🔔) di gelembung WA, serta tombol **Salin WA Massal (`+628...`)**.

## v3.21.0 • Build 58
- **Notifikasi Agenda & Pengumuman di Gelembung WA (`store.js`, `index.html`, `app.js`, `app.css`, `modules_ops.js`):**
  - Menambahkan lencana angka merah berdenyut (`#waNotifBadge`) di sudut tombol WA mengambang dan panel `#waNotifSection` di dalam gelembung WA berisi agenda hari ini/mendatang (7 hari) & pengumuman terbaru lengkap dengan tombol **Tandai Dibaca**, **Lihat Semua**, dan **Bagikan ke WA**.
  - Otomatis memicu toast deduped saat ada Agenda baru, Pengumuman baru, atau hasil sinkronisasi Cloud Admin.
- **Standarisasi Format Nomor HP/WA `+628XXXXXX` (`store.js`, `gas/code.gs`, `index.html`, `app.js`, `modules_ops.js`, `modules_core.js`):**
  - Menyatukan `normalizeWaNumber()` & `normSimPhoneWa_()` ke format seragam **`+628XXXXXX`** (otomatis mengonversi `08...`, `628...`, `6208...`, `00628...`, `8...`), auto-migrasi data lama (`school`, `staff`, `students`, `alumni`) saat memuat state, sementara URL `wa.me/` tetap memakai digit `628XXXXXX`.
  - Memperbarui tampilan WA Admin (`+628315882350`), template CSV, dan placeholder form.

## v3.20.0 • Build 57
- **Kartu Pegawai / GTK Ukuran KTP Berkop Sekolah (`store.js`, `modules_ops.js`):**
  - Mengganti layout lama `#btnPrintGtkCards` menjadi engine cetak khusus `resolveStaffSubjects`, `computeKtpCardLayout`, `buildGtkKtpCardsPrintHtml`, dan `openGtkCardsPrint`.
  - Setiap kartu berukuran presisi **KTP (85,6 × 53,98 mm)** dengan **Kop Sekolah lengkap** (Logo Kab + Instansi/Dinas/Nama Sekolah/NPSN + Logo Sekolah), **Mapel yang Diampu** otomatis (dari GTK + jadwal/beban Waka), Jabatan & Wali Kelas, NIP bersih (hapus titik nyasar di awal), No. WA, QR Verifikasi, serta nama Kepala Sekolah.
  - Pilihan cetak **Portrait / Landscape** & **A4 / F4** + filter pegawai + toggle **Garis Potong** dengan pembagian halaman presisi **2 kolom**: A4 Portrait (`8 kartu/hal`), A4 Landscape (`6 kartu/hal`), F4 Portrait (`10 kartu/hal`), dan F4 Landscape (`6 kartu/hal`), serta tombol ganti orientasi langsung di jendela pratinjau cetak.

## v3.19.0 • Build 56
- **Modal Pratinjau Impor & Pemetaan Kolom (`app.js`, `app.css`, `modules_ops.js`, `modules_core.js`):** Menambahkan `SimUI.openImportPreviewModal` yang menampilkan pratinjau 8 baris, ringkasan status (Valid, Duplikat, WA Belum Valid, Dilewati), dropdown pemetaan kolom interaktif (re-parse langsung), dan tombol **Unduh Log CSV Baris Bermasalah**.
- **Deteksi & Penggabungan Duplikat Otomatis (`store.js`):** Menambahkan `detectStaffDuplicates`, `mergeImportedStaff`, `detectStudentDuplicates`, `mergeImportedStudents` (kebijakan `skip`, `update` ber-cascade, `add`) serta `buildImportIssueCsv`.
- **Hardening `parseStudentRows()` & Pemisahan Toolbar Impor (`store.js`, `modules_ops.js`, `modules_core.js`):** Menyetarakan `parseStudentRows` (deteksi header baris 1–10, normalisasi kelas `IX A` → `IX-A`, WA `+62` → `08` + `parentPhoneUpdatedAt`, dukungan `customMap`) dan memisahkan toolbar impor CSV/XLSX keluar dari `<form id="gtkForm">` & `<form id="stuForm">` ke `.import-toolbar-card`.

## v3.18.0 • Build 55
- **Perbaikan "Impor Sukses, Tetapi Data Belum Masuk" pada GTK & Siswa (`app.js`, `modules_ops.js`, `modules_core.js`):**
  - Input file `#gtkCsvInput`/`#stuCsvInput` dan dropdown `#gtkImportMode`/`#stuImportMode` berada di dalam `<form>` sehingga memicu `_wsFormDirty = true` saat memilih file; akibatnya `S.subscribe()` menunda `renderWorkspace()` dan tabel tetap tampil `0/0` walau toast `"Impor Berhasil"` muncul.
  - Kini `S.subscribe()` hanya menunda render saat **pull cloud eksternal** (`global._simApplyingCloudPull`), kontrol impor dikecualikan dari dirty-form guard, filter otomatis direset ke `ALL`, `input.value` dikosongkan agar file yang sama bisa diimpor ulang, dan `SimClearWsFormDirty({ afterSave: true, render: true })` langsung me-render tabel sekaligus mengirim update ke Cloud GAS.
- **Penguatan Parser Impor GTK & CSV/XLSX (`store.js`):** Strip UTF-8 BOM, deteksi pemisah dari 6 baris pertama, cari baris header hingga baris ke-10 (file Excel dengan judul), fallback kolom `No;Nama;NIP`, normalisasi No. WA & set `phoneUpdatedAt` otomatis, serta dekode `&apos;`/`&#39;` pada pembaca `.xlsx`.

## v3.17.0 • Build 54
- **Auto-Save Draft Lokal per Form (`app.js`, `app.css`):** Menyimpan ketikan sementara (termasuk absensi `H/S/I/A` Jurnal) ke `localStorage` (`sim_form_draft_v1:`) dengan debounce 800ms, memulihkannya otomatis saat form dibuka kembali lengkap dengan bar `.ws-draft-restore-bar` & tombol *Buang Draft* (dikecualikan pada form login/password), serta membersihkannya otomatis saat simpan berhasil atau dibatalkan.
- **Sinkron Ketat Setelah Simpan Data (`unified-bridge.js`, `app.js`, `modules_ops.js`):** Menambahkan `UnifiedBridge.flushAfterUserSave()` yang mendorong perubahan lokal guru terlebih dahulu sebelum menggabungkan pembaruan Admin yang tertunda, dipicu otomatis setelah simpan/update berhasil (termasuk `#jurnalForm` dan deteksi `_lastLocalMutateMs` pada submit).
- **Chip Tunda, Indikator Draft & Tombol Sinkron Sekarang (`index.html`, `app.js`, `unified-bridge.js`, `app.css`):** Menambahkan `#wsDraftStatusBadge` (*Draft belum disimpan*), `#wsSyncNowBtn` (*Sinkron Sekarang* dengan konfirmasi bila ada draft aktif), banner `#wsSyncDeferredBanner` (*Ada Update Admin (Rev #X)* + *Terapkan Sekarang*), serta callback langsung `SimAppOnCloudSyncDeferred` agar toast `"SINKRON DITUNDA"` muncul sekali per revisi baru.
- **Polling Adaptif Hemat Data (`unified-bridge.js`):** Mengganti `setInterval` tetap 25 detik dengan loop `setTimeout` adaptif (`getAdaptivePullIntervalMs()`): 90 detik saat `navigator.connection.saveData` atau `effectiveType` 2G/3G, dan 25 detik pada jaringan normal.

## v3.16.0 • Build 53
- **Perbaikan Auto-Sync Mereset Entri Guru (`app.js`, `unified-bridge.js`):** Menambahkan pelindung `SimIsUserEditingForm` + antrean `UnifiedBridge.hasPendingCloudPull()` / `flushPendingCloudPull()` sehingga polling Cloud GAS 25 detik & `focus`/`visibilitychange` **tidak lagi** menimpa atau mereset input guru saat sedang mengisi form Jurnal, Presensi, Nilai, RPP+, maupun data lainnya. Update Admin baru diterapkan setelah guru selesai menyimpan atau membatalkan edit.
- **Deduplikasi Revisi & Toast + Perapihan CSS (`app.js`, `unified-bridge.js`, `app.css`):** Mencegah pull ulang & toast berulang pada `remoteRev` yang sama, menghapus listener ganda `wsKioskBtn`, serta menambahkan styling `.toast-head`, `.toast-close`, dan `.toast-msg`.

## v3.15.0 • Build 52
- **Dropdown 24 Kelas Lengkap (`VII-A` – `IX-H`) & Mapel Resmi Kemendikdasmen (`store.js`, `modules_ops.js`):**
  - Mengubah input teks `#jCls` dan `#jSubj` (serta filter & cetak jurnal) menjadi dropdown native terkelompok (`<optgroup>`) mencakup `VII-A` s.d. `VII-H`, `VIII-A` s.d. `VIII-H`, `IX-A` s.d. `IX-H`, dan 25 mapel/layanan sesuai **Permendikdasmen No. 10 & 13/2025, BSKAP 046/H/KR/2025 & KKA 127/P/2025**.
  - Menambahkan `normalizeClassKey` & `matchSubjectToOfficial` agar penulisan lama `"IX A"` / `"9A"` / `"IPA"` langsung cocok ke opsi resmi & daftar siswa Buku Induk.

## v3.14.0 • Build 51
- **Upload Foto Jurnal ke Google Drive (`unified-bridge.js`, `modules_ops.js`):** Menambahkan `UnifiedBridge.uploadJournalPhotoToDrive()` memanggil action `uploadFile` GAS saat login aktif agar URL Drive disimpan ringan dan tampil lintas HP (fallback base64 lokal bila offline).
- **Pemilih Cepat TP / Materi dari Bank Perangkat (`modules_ops.js`):** Tombol `#btnPickJrnTp` menampilkan panel `#jrnTpPickerBox` yang menarik materi/TP dari `st.documents` (RPP+) dan `BinDeepLearningModule` (57+ modul DL & hasil impor) sesuai mapel.
- **Pengesahan Digital Kepala Sekolah untuk Jurnal (`modules_ops.js`):** Menambahkan item `jurnal` di Meja Pengesahan Kepala Sekolah (`governance/otoritas`), badge status pengesahan di form Jurnal, dan penyematan kode `|SAH:` pada QR cetak PDF Jurnal.
- **Sinkronisasi Layar Jurnal Android Compose (`DailyAdminModels.kt`, `DailyAdminStore.kt`, `DailyAdminScreen.kt`):** Menyimpan `teacherName`, `teacherNip`, `attH/attS/attI/attA`, menambahkan input `H/S/I/A` + tombol *Semua Hadir* di dialog catat/edit jurnal, dan total kehadiran di PDF SKP.

## v3.13.0 • Build 50
- **Penyatuan Model Jurnal Mengajar ke Standar `26. SmartEdu One` (`store.js`, `modules_ops.js`, `app.js`, `unified-bridge.js`, `DailyAdminModels.kt`):**
  - Menambahkan helper kanonis `normalizeJournalRecord`, `computeJournalAttSummary`, `buildJournalAttendanceSeed`, `saveJournalWithAttendance`, dan `buildJournalTablePrintHtml` di `store.js` (otomatis memecah format lama `"VII-A (Jam 1-2)"` dan memetakan alias snake_case GAS).
  - Mengupgrade tab *7 Kebiasaan, BK & Wali → Jurnal Mengajar* di `modules_ops.js` menjadi 1-form terpadu: `Jam Ke-` terpisah, peringatan hari Minggu/libur, upload/kompresi foto kegiatan, kolom terpisah Refleksi & Catatan Kejadian, panel presensi `H/S/I/A` siswa kelas (tersinkron otomatis ke menu Presensi), filter Bulan/Kelas/Mapel/Guru, modal cetak resmi (Per Pekan / Per Bulan / Semua + centang Catatan Kejadian & Foto), dan Ekspor Excel (`.xls`).
  - Memisahkan `className` dan `lessonHour` pada prefill jadwal Waka (`app.js`), menambahkan sinkronisasi 2 arah `UnifiedBridge.pullJournalsFromGas` & `pushJournalToGas` ke tabel `teaching_journals` (`26. SmartEdu One`), serta menyelaraskan field `teacherName`, `teacherNip`, `attH/attS/attI/attA` pada `TeachingJournalItem` Android Compose.

## v3.12.0 • Build 49
- **Tombol `Tes Kirim WA Saya` (`index.html`, `app.js`, `modules_core.js`, `modules_ops.js`, `QrFaceCameraComponents.kt`, `PortalAccessHubScreen.kt`):** Membuka `https://wa.me/62...` untuk memastikan nomor aktif langsung dari modal Portal Siswa/Ortu, Gerbang WA Guru, kartu `governance/ortu`, baris Daftar Siswa/GTK, dan Android Compose.
- **Filter & Statistik Kelengkapan WA/Wajah (`modules_core.js`, `modules_ops.js`):** Menambahkan strip persentase kesiapan, filter cepat klik & dropdown (`NO_WA`, `STALE_WA`, `NO_FACE`, `FACE_OK`, `COMPLETE` / `FRESH_WA`), serta tombol ekspor CSV siswa/GTK yang belum lengkap.
- **Pengingat Konfirmasi Ulang Semester > 180 Hari (`store.js`, `app.js`, `PortalAccessModels.kt`, `PortalAccessHubScreen.kt`):** Helper `getWaFreshnessInfo()` dan `WaPhoneValidator.isStaleOver180Days()` menandai nomor WA berusia > 6 bulan dengan lencana peringatan agar dikonfirmasi ulang saat pergantian semester.
- **Panduan Re-Deploy GAS (`gas/PANDUAN-DEPLOY-GAS.md`):** Pembaruan langkah `Manage deployments → Edit → New version` agar endpoint `simUpdateContactProfile` aktif di server Apps Script sekolah.

## v3.11.0 • Build 48
- **Portal Siswa & Orang Tua — Status Wajah, Akses Alternatif & Wajib No. WA Aktif (`index.html`, `store.js`, `app.js`, `modules_core.js`, `modules_ops.js`, `QrFaceCameraComponents.kt`, `PortalAccessHubScreen.kt`, `ParentStudentPortalScreen.kt`):**
  - Menambahkan alur 2 langkah di modal login `SISWA_ORTU` Web & `FaceVerificationDialog` Android yang menampilkan status *"Wajah Anda sudah tersimpan ✓"* atau *"Belum pernah melakukan verifikasi wajah"*, mendukung perekaman wajah langsung (WebRTC/file & ML Kit) sekaligus jalur **Akses Alternatif (Selain Verifikasi Wajah)**, serta konfirmasi **No. WA Aktif** (**Simpan yang Sudah Ada** / **Update No. WA Baru**) dan memblokir tombol Lanjut jika data belum lengkap.
  - Menampilkan badge WA aktif & status wajah pada tabel **Daftar Siswa**, sub-tab **Portal Siswa & Orang Tua** (`governance/ortu`), serta profil header Android.
- **Gerbang Wajib No. WA Aktif Guru & Direktori GTK (`index.html`, `store.js`, `app.js`, `modules_ops.js`, `PortalAccessModels.kt`, `PortalAccessStore.kt`, `CurriculumModels.kt`, `PortalAccessHubScreen.kt`, `MainActivity.kt`):**
  - Menambahkan gerbang `#portalTeacherGate` (Web) dan `TeacherWaGateDialog` (Android) sebelum memasuki workspace `GURU`, wajib No. WA Aktif di `#gtkForm` / edit modal GTK, panel aktivasi jadwal terdistribusi `#guruDistPickWrap`, serta dialog Identitas Guru (`#inputTeacherPhone`).
- **Sinkron Kontak Aman & Pembaruan Petunjuk (`unified-bridge.js`, `gas/code.gs`, `modules_ops.js`, `PortalAccessHubScreen.kt`):**
  - Menambahkan endpoint `simUpdateContactProfile` (`simUpdateContactProfile_`) untuk memperbarui nomor WA & flag wajah siswa/guru ke `SimProSnapshots` dan native `students` tanpa melonggarkan kunci Master Data inti Admin, serta memperbarui Menu Petunjuk Peran & Panduan PDF 5 Peran.

## v3.10.0 • Build 47
- **Bel Sekolah Otomatis & Pengingat Pergantian Jam (`store.js`, `pro-addons.js`):** Generator nada bel offline (Web Audio Chime + `SpeechSynthesis` Bahasa Indonesia + notifikasi in-app/browser), dukungan preset Senin–Kamis / Jumat / Sabtu / Ramadan, pengingat guru 5 menit sebelum mengajar, serta tombol Uji Bel di *Waka Akademik → Preset Bel*.
- **Rekap Kehadiran Mengajar Guru Otomatis (`store.js`, `pro-addons.js`):** Tab *Waka Akademik → 6. Rekap Mengajar Guru* yang membandingkan beban JTM terjadwal dengan `journals` + tugas `substitutes` per guru secara otomatis lengkap persentase kepatuhan, ekspor CSV, & Laporan Supervisi PDF ber-QR.
- **Buku Induk Alumni & Cetak SKL Lintas Tahun (`store.js`, `pro-addons.js`, `unified-bridge.js`, `gas/code.gs`):** Koleksi global `alumni` (Lapis 1) dengan penyerapan otomatis siswa kelas akhir saat kenaikan tahun pelajaran, pengelolaan alumni & mutasi keluar, serta cetak SKL dan Buku Induk Alumni PDF.
- **Transkrip Nilai Gabungan Lintas Semester 1–6 (`store.js`, `pro-addons.js`):** Tab *Buku Nilai → 6. Transkrip Lintas Semester* yang menyatukan capaian nilai siswa/alumni di seluruh `periodVault` menjadi matriks lintas semester & rata-rata gabungan (Nilai Ijazah) siap cetak PDF & CSV.
- **Mode Kiosk Piket Ruang Guru Fullscreen (`store.js`, `pro-addons.js`, `app.css`, `index.html`, `app.js`):** Wallboard real-time layar penuh (`#wsKioskBtn` / `Ctrl+K`) menampilkan jam hidup, status bel & hitung mundur, kartu KBM aktif per rombel, penandaan guru pengganti, timeline bel, simulasi jam, dan ticker pengumuman.

## v3.9.0 • Build 46
- **Time-Travel Period Vault (Lintas Semester Ganjil/Genap & Lintas Tahun Pelajaran):** Pemisahan 3 lapis data (`Global`, `yearVault[TP]`, `periodVault["TP|Semester"]`) di `store.js` + cadangan IndexedDB (`SEStorage`), pemilih cepat periode di header workspace & identitas sekolah, modal **Buka Semester / TP Baru** dengan opsi Kenaikan Kelas Otomatis & salin jadwal/bel/soal, kunci arsip non-admin/admin, serta penyegelan Berita Acara Tutup Tahun + filter/cakupan dokumen kustom `BinDeepLearningModule` per periode.
- **Distribusi Otomatis Jadwal Waka ke Guru & SmartEdu One:** Penautan `teacherStaffId`/`teacherNip` di form Waka, Auto-Solver, Impor aSc, dan Guru Pengganti; widget **"Jadwal Mengajar Saya & Tugas Pengganti"** pada workspace guru dengan preset bel harian aktif, tombol pintas 1-klik (`Isi Jurnal`, `Absen Kelas`, `Buku Nilai`), cetak jadwal pribadi PDF & kirim WA; link undangan spesifik per guru (`?tid=<staffId>`); sinkronisasi 2 arah `wakaSchedule`/`wakaBell` & `periodVault` ke `academic_periods`, `schedule_slots`, dan `schedule_entries` di `gas/code.gs` serta widget jadwal hari ini di Dashboard `cloud.html`.

## v3.8.0 • Build 45
**Persuratan Resmi Nasional TU/TAS (Tata Naskah Dinas) & Integrasi Penuh 26. SmartEdu One (`src/modules/surat-resmi.js`, `store.js`, `unified-bridge.js`, `modules_core.js`, `modules_ops.js`, `cloud.html`, `src/main.js`, `smartedu-views.js`, `gas/setup.gs`, `gas/code.gs`)**
- Membangun modul universal `SimSuratResmi` ([src/modules/surat-resmi.js](src/modules/surat-resmi.js)) berstandar **Tata Naskah Dinas Nasional** (*Permendikbudristek 23/2024*, *Perka ANRI 5/2021*, *Permendagri 1/2023 & 83/2022*) dengan **10 template resmi**, pratinjau langsung, **Cetak PDF A4/F4 + QR + stempel `30mm`**, serta **Ekspor Word (`.doc`)**.
- Menyediakan dukungan ganda klasifikasi **`400.3.*` (Nasional)** & **`421.3` (Daerah)**, kustomisasi Kop Instansi/Dinas, serta **kode klasifikasi & nomor surat/agenda yang bebas diisi/diubah sendiri** sesuai kebijakan sekolah di samping tombol `MAX+1`.
- Menambahkan **Buku Agenda Surat Keluar**, **E-Disposisi Surat Masuk Lengkap** (instruksi ceklis Kepala Sekolah + cetak Lembar Disposisi fisik PDF), serta menyelaraskan Kop & Tata Naskah Dinas di modul **Surat Panggilan BK**, **Surat Mutasi Siswa**, dan **SK JTM Waka**.
- Menerapkan perubahan penuh ke **26. SmartEdu One** ([cloud.html](cloud.html), [src/main.js](src/main.js), [src/modules/smartedu-views.js](src/modules/smartedu-views.js), [gas/setup.gs](gas/setup.gs), [gas/code.gs](gas/code.gs)) termasuk menu **Persuratan Resmi & Disposisi (`surat`)**, dukungan peran **`TAS`**, serta 2 tabel Google Sheets aman tanpa underscore (`SuratDinas` & `DisposisiSurat`) dengan `LockService`, `getDisplayValues()`, & `SpreadsheetApp.flush()`.
- Optimasi [gas/setup.gs](gas/setup.gs) **v2.2.1** untuk mencegah *Spreadsheet service timeout* saat `setupDatabase()` dijalankan pada dokumen berisi 38 sheet: menambahkan cache peta sheet sekali baca (`sheetMap`), fast-path `if (!created && !changed) return sh;` pada `ensureSheet_()` agar sheet eksisting tidak diformat ulang berulang-ulang, batas awal format `@` kolom kosong (`<= 100` baris), serta fungsi migrasi ringan 1 detik `setupSuratOnly()` khusus inisialisasi `SuratDinas` dan `DisposisiSurat`.
- Memperketat **Penguncian Data Inti Multi-Guru (`Admin-Only Core Data`)** di **SIM Sekolah Pro** ([store.js](assets/store.js), [modules_core.js](assets/modules_core.js), [unified-bridge.js](assets/unified-bridge.js), [modules_ops.js](assets/modules_ops.js)) maupun **26. SmartEdu One** ([gas/code.gs](gas/code.gs), [src/modules/smartedu-views.js](src/modules/smartedu-views.js)): `GURU` tetap leluasa mengakses modul mengajar (RPP+, Jurnal, Presensi, Nilai, LJK OMR, Bank Soal, Wali Kelas & cetak PDF/kartu), namun terkunci *Read-Only* (tinggal pakai) pada data **Siswa, GTK/Guru, TAS, Identitas Sekolah, dan Jadwal Induk**; ditambah *server-side merge* pada `simSnapshotSave_` agar push operasional Guru tidak menimpa data inti Admin maupun data Guru lain.
- Menambahkan **Pusat Distribusi Link Resmi Sekolah (`#inviteHubPanel`)** di **Tata Kelola → Cloud GAS** serta *deep-link* otomatis (`role`, `ws`, `sub`, `mode`) di [unified-bridge.js](assets/unified-bridge.js), [app.js](assets/app.js), [modules_ops.js](assets/modules_ops.js), dan [ujian.html](ujian.html): Admin cukup salin/kirim WA untuk **Kepala Sekolah**, **Guru**, **TU/TAS**, **SmartEdu Cloud Staf**, **Siswa CBT Online (`cloud.html?mode=siswa`)**, **Siswa CBT Paket (`ujian.html`)**, **Portal Siswa & Orang Tua (`SISWA_ORTU` Nilai/Izin/Pengumuman)**, dan **Cek QR (`cek.html`)**.
- Menyeragamkan **Ukuran Logo Kabupaten & Logo Sekolah serta Tampilan Kop Surat** di [app.js](assets/app.js), [index.html](index.html), [store.js](assets/store.js), [unified-bridge.js](assets/unified-bridge.js), [smartedu-views.js](src/modules/smartedu-views.js), [surat-resmi.js](src/modules/surat-resmi.js), dan [bin-deeplearning.js](src/modules/bin-deeplearning.js): menghapus pemotongan (*center-crop*) saat upload logo, menambahkan *trim* margin transparan proporsional, menyamakan slot kiri/kanan kop (`64x64px` / `62x62px`), serta menormalisasi label `PEMERINTAH KABUPATEN/KOTA`.

## v3.7.0 • Build 44
**Modernisasi SaaS UI: Enterprise Sidebar Desktop, Command Palette `Ctrl+K`, Login Cloud Portal, Filter Kelas Ampu & Grafik Analitik (`store.js`, `index.html`, `app.css`, `app.js`, `modules_core.js`, `modules_ops.js`)**
- Menambahkan **Enterprise App Shell (`#appSidebar`)** pada Desktop (`>= 1080px`) yang dapat diciutkan (`#sidebarCollapseBtn`), otomatis menyesuaikan offset bilah dock bawah (`.ph-dock-fixed { left: 248px }`), serta menjaga tata letak dock bawah ponsel/tablet tetap utuh.
- Menambahkan **Command Palette (`Ctrl+K` / `#cmdPaletteBackdrop`)** dan **Stacked Multi-Toast (`#toastStack`)** di [index.html](index.html), [assets/app.css](assets/app.css), dan [assets/app.js](assets/app.js) untuk mencari 50 menu, workspace, siswa, GTK, dan aksi cepat secara instan lewat keyboard maupun klik.
- Menambahkan form **Login Cloud GAS langsung di dalam modal Portal (`#portalGasForm`)** menggunakan `UnifiedBridge.loginCloudGas` (Staff/Admin/Kepsek/TU) dan `SEApi.call(null, "studentLogin", ...)` (Siswa) dengan pemetaan peran otomatis.
- Menambahkan helper `getTeacherScope()` di [assets/store.js](assets/store.js) serta filter cepat **Kelas Ampu Saya (`__SCOPE__`)** di **Daftar Siswa**, **Presensi**, **Nilai**, **Wali Kelas**, dan tombol **Jadwal Saya (`#btnWkMyTeacher`)** di **Waka Akademik**.
- Menambahkan **Grafik Analitik Eksekutif (`#execAnalyticsCharts`)** & **Dasbor Wali Kelas (`#waliChartsHost`)** di [assets/modules_ops.js](assets/modules_ops.js) dengan rendering vektor **SVG** instan yang otomatis ditingkatkan oleh `Chart.js` (`lib/chart.umd.min.js`) bila tersedia.

## v3.6.0 • Build 43
**Isolasi Penuh 5 Peran + Verifikasi Portal Siswa + Menu Petunjuk Interaktif (`store.js`, `app.js`, `index.html`, `app.css`, `modules_core.js`, `modules_ops.js`, `phosphor-gallery.js`)**
- Menambahkan penyaringan tab workspace (`getAllowedWorkspaces()`, `canAccessWorkspace()`), penyaringan Drawer & bilah bawah adaptif di [src/modules/phosphor-gallery.js](src/modules/phosphor-gallery.js), serta pengalihan otomatis bila peran membuka tab di luar wewenangnya di [assets/app.js](assets/app.js).
- Menutup celah hak akses pada 6 area tersisa: **Bank Soal/Kunci CBT** (`manageQuestionBank`, tertutup untuk Siswa/TAS/Kepsek), **Presensi & Persetujuan Izin** (`manageAttendance`), **Studio RPP+** (`manageRpp`), **7 Kebiasaan/BK/Jurnal** (`manageHabitsWali`), **Minggu Efektif** (`manageToolkit`), serta **Pengumuman & Kalender Agenda** (`manageAnnouncements`).
- Menambahkan autentikasi `NIS/NISN + Tanggal Lahir` di `#portalStudentForm` ([index.html](index.html)) via `verifyStudentCredentials()` sehingga akun `SISWA_ORTU` hanya menampilkan laporan & izin siswa yang login, ditambah opsi `requirePinForGuru` untuk Portal Guru.
- Menambahkan **Menu Petunjuk Interaktif 5 Peran** (`OpsModules.guide` / `#wsGuideBtn`) berisi panduan langkah demi langkah, tombol pintas 1-klik ke modul kerja, dan ringkasan hak kelola vs pembatasan tiap peran.

## v3.5.0 • Build 42
**Tata Kelola Otoritas Lembaga (`Admin` & `Kepala Sekolah`) Lintas Perangkat (`store.js`, `app.js`, `modules_core.js`, `modules_ops.js`, `unified-bridge.js`)**
- Menambahkan mesin hak akses berbasis peran (`authorityPolicy`, `kepsekApprovals`, `canRole()`, `isAuthorityEnforced()`, `getApprovalStatus()`) di [assets/store.js](assets/store.js) serta menyinkronkannya otomatis lewat [assets/unified-bridge.js](assets/unified-bridge.js).
- Mengamankan `#portalPinResetBtn` pada modal **5 Portal PIN** ([assets/app.js](assets/app.js), [index.html](index.html)) agar reset PIN Admin/Kepsek/TU wajib memverifikasi PIN Admin aktif, Recovery PUK darurat, atau sesi Admin GAS aktif.
- Menambahkan sub-tab **Otoritas & Approval Kepsek** (`ws: "governance", sub: "otoritas"`) dengan panel pengaturan izin TAS/Guru oleh Admin, generator & penyimpan hash **PUK Darurat** (SHA-256), serta **Meja Pengesahan Digital Kepala Sekolah** untuk 5 dokumen utama (`SK JTM`, `Supervisi`, `Leger Nilai`, `8 SNP`, `Kas BOS`) yang menyematkan kode `|SAH:` di QR verifikasi cetak PDF.
- Menegakkan kontrol baca/edit di UI & handler untuk **Identitas Sekolah**, **Siswa & Buku Induk**, **Nilai & Bobot KKTP**, **Waka Akademik**, **TU & Direktori GTK**, **Cloud GAS**, dan **Restore / Tutup Tahun**.

## v3.4.2 • Build 41
**Perbaikan Sinkronisasi Nama Siswa Lintas Perangkat (`index.html` ↔ `cloud.html` ↔ HP Guru/TU)**
- Menyatukan sesi login GAS `se26_token_staff` (`cloud.html`) ke `se26_pro_cloud_session_v1` (`index.html`) agar Admin yang sudah login di `cloud.html` langsung otomatis mengirim update siswa saat mengedit di `index.html`.
- Mengaktifkan sinkronisasi 2-arah siswa & kelas di [gas/code.gs](gas/code.gs): `syncNative` otomatis aktif untuk push Admin (dengan pelestarian ID siswa saat rename) dan overlay `nativeMaster` (`students`, `classes`, `school_profiles`) otomatis ditarik dari `cloud.html` ke `SimStore` saat ada pembaruan di Google Sheets.
- Memastikan seluruh nama siswa tersinkron penuh ke Buku Nilai, Presensi, 7 Kebiasaan, BK, dan Scanner LJK OMR (`cascadeStudentsEverywhere` + `syncRosterToLjk`), serta menambahkan banner status & tombol cepat sinkron siswa di modul **Siswa & Buku Induk**.

## v3.4.1 • Build 40
**Indikator Peran Portal Aktif di Bilah Navigasi Atas (`Guru / TAS / Siswa / Admin / Kepsek`)**
- Menambahkan lencana interaktif `#topbarRoleBadge` (`#topbarRoleLabel`) tepat di sebelah kiri tombol **Lainnya** (`☰` garis 3) pada bilah navigasi atas [index.html](index.html), responsif dari layar Desktop hingga ponsel sempit.
- Lencana langsung menyelaraskan label & warnanya saat portal diganti melalui kartu portal maupun lewat Tautan Undangan / sinkronisasi Cloud.

## v3.4.0 • Build 39
**Sinkronisasi Real-Time Multi-Device (`Admin → Guru & TU`) Tanpa Isi Ulang Data (`gas/code.gs`, `unified-bridge.js`, `modules_ops.js`, `app.js`, `main.js`, `bin-deeplearning.js`)**
- Menambahkan **Link & QR Undangan Guru / TU 1-Klik** (`?gas=...&sync=...&role=GURU|TAS`) berbasis Kunci Sinkron Sekolah (`sync_key` + tombol Putar Ulang Kunci oleh Admin). Guru/TU cukup membuka tautan atau scan QR sekali saja, semua Identitas Sekolah, Logo Kop & Daerah, GTK, Siswa, Kelas, Jadwal Waka, Kalender, Pengumuman, Hash PIN Portal, dan Perangkat Ajar langsung tersinkron otomatis.
- Mengaktifkan **Auto-Push Admin** secara otomatis setelah login GAS (termasuk saat ubah Logo, PIN Portal, Agenda Kalender, dan Impor Perangkat Ajar PDF/DOCX/Excel) serta **Auto-Pull Real-Time** di perangkat Guru/TU saat aplikasi dibuka, kembali ke tab (`visibilitychange`/`focus`), online kembali, maupun polling ringan tiap `25 detik` via `simSyncStatus_`.
- Menambahkan **Smart Merge Anti-Kehilangan Data Guru** (Master Data ikut 100% Admin, sementara entri lokal Guru seperti Jurnal/Nilai/LJK digabung aman), **Kunci Master Read-Only**, pemilih **Identitas Saya dari Daftar GTK Admin**, sinkronisasi tabel Google Sheets `simSyncMasterSheets_`, serta auto-refresh live di `cloud.html`.

## v3.3.5 • Build 38
**Aktivasi Bilah Navigasi Bawah `#bnav` di `26. SmartEdu One` (`cloud.html`) pada Semua Device**
- Menampilkan bilah navigasi bawah `#bnav` di Desktop (`>= 960px`, mulai `left: 266px` sejajar kanan sidebar `#sb`), Tablet, dan HP (`left: 0`) dengan tata letak `.bnav-inner` terpusat (`max-width: 720px`) agar selaras di layar lebar.
- Menyinkronkan sorotan aktif tombol **Lainnya** (`#bnav-more.on`) saat pengguna membuka menu di luar 4 pintasan utama melalui Sidebar atau Drawer, serta menaikkan posisi tombol WA (`.wa-cta`) dan `padding-bottom` footer (`.app-ftr`) agar bebas tumpang tindih dengan `#bnav`.

## v3.3.4 • Build 37
**Penyempurnaan Navigasi Bawah Bergaya 26. SmartEdu One & Sinkronisasi Sub-Tab**
- Menghapus duplikasi bilah dock di bagian tengah/bawah halaman sehingga tampilan tetap bersih dan navigasi bawah (`Beranda • Jurnal • Nilai • Scan LJK • Lainnya`) tampil tunggal di bagian paling bawah layar pada semua perangkat.
- Memperbaiki sinkronisasi perpindahan sub-tab workspace (`wsCtx.setSubTab`) agar status aktif bilah bawah langsung menyesuaikan (termasuk sub-tab `omr`, `impor`, `jurnal`, `rekap`, dll.) dan melengkapi 26 pintasan modul pada Drawer **Lainnya**.

## v3.3.3 • Build 36
**Navigasi Dock Bar 5 Tombol & Drawer Menu "Lainnya" di Semua Perangkat (`phosphor-gallery.js`, `app.css`, `app.js`, `index.html`)**
- Mengganti navigasi panel 4x4 kartu ikon menjadi bilah navigasi dock kompak **5 tombol** (**Beranda**, **Jurnal**, **Nilai**, **Scan LJK**, **Lainnya**) yang tampil persisten di bagian bawah layar pada Desktop, Tablet, dan HP.
- Menambahkan Bottom Sheet Drawer **Semua Menu Aplikasi** saat tombol **Lainnya** diketuk untuk mengakses seluruh 19 pintasan menu sinkron (Perangkat Ajar, Impor PDF/DOCX/Excel, Siswa & GTK, Waka Akademik, Kas BOS, E-Disposisi, Cloud GAS, Ujian CBT, Cek QR, Portal PIN, Pengaturan).

## v3.3.2 • Build 35
**Penyederhanaan Panel Koleksi Ikon Phosphor (`phosphor-gallery.js`, `app.css`)**
- Menghapus kartu status atas (`.ph-status-card` / banner `MENU SINKRON AKTIF`) dari panel Navigasi & Koleksi Ikon Phosphor sehingga grid 4 kolom tampil ringkas di semua perangkat, tetap mempertahankan sorotan status aktif, lencana kelas monospace pada setiap tombol, dan klik langsung ke menu tujuan.

## v3.3.1 • Build 34
**Perbaikan Tata Letak Responsif Layar HP (`assets/app.css`, `assets/omr-bindl.css`, `src/modules/phosphor-gallery.js`, `index.html`)**

### Ringkasan Perbaikan Mobile
- **Panel Status Ikon Phosphor (`.ph-status-card`)**: Mengganti flex tanpa basis (`flex: 1`) + `overflow-wrap: anywhere` dengan struktur `.ph-status-info` & `.ph-status-actions` sehingga lencana `ph-*` dan `<i class="ph ...">` tidak lagi terlipat huruf-per-huruf secara vertikal dan tombol `Salin Kelas` / `Buka Menu →` tersusun sejajar 2 kolom rapi di bawah status pada layar HP (`<= 640px`).
- **Header & Topbar Mobile**: Menambahkan `white-space: nowrap` pada tombol tema dan menu `Lainnya` agar tidak turun menjadi 2 baris pada layar sempit.
- **Tata Letak Hero, Workspace Tab, & Bank Modul Mobile**: Tombol Hero CTA dan tombol aksi Bank Modul disusun dalam grid 2 kolom rapi, tab navigasi digulir horizontal mulus, serta cache Service Worker diperbarui ke `v3.3.1`.

## v3.3.0 • Build 33
**Navigasi Sinkron Menu-Ikon 2 Arah & Impor Perangkat Ajar Multi-Format (`PDF / DOCX / Excel`) Semua Mapel Kemendikdasmen**

### Ringkasan Perubahan
- **Navigasi Sinkron Lintas Menu (`src/modules/phosphor-gallery.js`, `assets/app.js`, `assets/app.css`, `index.html`)**:
  - Setiap ikon pada panel 4 kolom Phosphor kini terhubung ke rute menu spesifik (`Beranda`, `Statistik`, `Waka Akademik`, `Siswa & GTK`, `Studio RPP+`, `Asesmen & LJK`, `Presensi & Jadwal`, `Cetak & Rapor`, `cek.html`, `Scanner OMR`, `Cloud GAS`, `Portal PIN`, `E-Disposisi`, `Kas BOS`, `Bank & Impor Deep Learning`, `Pengaturan`). Klik ikon langsung menyorot badge monospace AND membuka menu/workspace yang berkesesuaian.
  - Perpindahan menu via Topbar, Overflow Menu, Workspace Tab, Portal Peran, maupun Katalog `50` Menu otomatis menyinkronkan status `.is-active` pada Topbar, Overflow Menu, dan panel Phosphor tanpa mereset pilihan saat state tersimpan.
- **Importer Perangkat Ajar PDF, DOCX & Excel Semua Mapel (`src/modules/perangkat-importer.js`, `src/modules/bin-deeplearning.js`, `assets/modules_core.js`)**:
  - Menambahkan modul `SimPerangkatImporter` serta pustaka offline `lib/pdf.min.js` & `lib/pdf.worker.min.js` bersama `JSZip` (`.docx`) dan `XLSX` (`.xlsx/.xls/.csv`) yang sudah tersedia.
  - Mendukung unggah satuan maupun multi-berkas (ATP, CP, KKTP, Prota, Promes, Modul Ajar, LKPD, Asesmen, Kokurikuler, Jurnal & Refleksi) untuk 16 kelompok mapel Kemendikdasmen (PAIBP, Pancasila, B. Indonesia, MTK, IPA, IPS, B. Inggris, KKA, PJOK, Seni Budaya, Prakarya, Informatika, B. Daerah, BK, Kokurikuler, Lintas Mapel) lintas Fase A–F.
  - Semua dokumen terimpor langsung masuk ke Gudang Bank Perangkat Terpadu, ikut tercetak di Bundel Supervisi PDF, dan ikut tersinkron pada Cloud GAS `SimProSnapshots`.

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
