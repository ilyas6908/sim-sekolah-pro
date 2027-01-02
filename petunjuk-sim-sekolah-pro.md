# Petunjuk Penggunaan Lengkap — SIM Sekolah Pro

> **Versi Dokumen:** `v3.61.0` • **Build:** `133` • **Diperbarui:** `2027-01-02`  
> **URL Aplikasi Live:** <https://sim-sekolah-pro.vercel.app>  
> **Repositori GitHub:** <https://github.com/ilyas6908/sim-sekolah-pro>  
> **Aplikasi Terafiliasi:**
> - `26. SmartEdu One`: <https://smartedu-one-three.vercel.app>
> - `28. LAPORAN PIP`: <https://sim-pip-smpn1-gondang.vercel.app>
>
> *Dokumen ini **WAJIB diperbarui otomatis** setiap kali ada penambahan atau perubahan fitur pada aplikasi SIM Sekolah Pro, selaras dengan menu **Petunjuk Peran** (`guide`) dan `version.json`.*

---

## 1. Memulai Cepat (Semua Perangkat)

SIM Sekolah Pro mendukung **HP Android, iPhone/iPad (iOS), Tablet, Laptop, PC, dan Mac** (termasuk instalasi sebagai aplikasi/PWA):

1. Buka **<https://sim-sekolah-pro.vercel.app>** melalui browser modern (**Chrome, Edge, atau Safari**).
   - *Penting untuk fitur kamera (Absensi Wajah / QR / LJK):* jangan buka dari browser internal WhatsApp — pilih **Buka di Chrome / Safari**.
2. **Instal ke Layar Utama (PWA):**
   - **Android (Chrome):** menu `⋮` → **Tambahkan ke layar utama / Instal aplikasi**.
   - **iPhone/iPad (Safari):** ikon **Bagikan** → **Tambah ke Layar Utama**.
   - **PC/Laptop (Chrome/Edge):** ikon **Instal** di bilah alamat.
3. **Refresh Versi Terbaru:** setelah ada pembaruan, tekan **`Ctrl + Shift + R`** di PC/laptop (atau tutup & buka ulang tab di HP) agar cache langsung berpindah ke versi terbaru.
4. **Pintasan Keyboard Cepat:**
   - **`Ctrl + K`**: membuka *Command Palette* (cari menu/fitur instan).
   - **`Alt + H`**: menyalakan/mematikan *Smart Hover Tooltip* (kartu petunjuk melayang saat kursor diarahkan ke menu).
   - **`Esc`**: menutup modal / *Display TV Informasi Sekolah*.

---

## 2. Navigasi & Antarmuka Modern

| Komponen | Fungsi Utama |
| :--- | :--- |
| **Sidebar / Rail Tab Workspace** | Akses 11 modul utama dengan tombol panah scroll halus (`←` / `→`) di layar sedang/kecil. |
| **Bottom Navigation Bar (5 Slot)** | `Home`, 3 menu utama, dan **`Lainnya`** (laci semua menu tersisa) — responsif dengan *safe-area* iOS/Android. |
| **Dark / Light Mode** | Tombol pengubah tema malam/siang (ikon matahari/bulan), tersimpan otomatis di `localStorage`. |
| **Kalender 1 Bulan Interaktif** | Terletak tepat di atas Ruang Kerja Aplikasi; klik tanggal untuk menambah/melihat Agenda & Pengumuman (pengguna biasa hanya melihat isi). |
| **Gelembung WA & Lonceng Notif** | Notifikasi agenda/pengumuman aktif tampil sebagai lingkaran merah berkedip berisi angka jumlah (`1`, `2`, dst.) pada **lonceng bar atas** (sebelah kiri `Lainnya`) dan **gelembung WA** (`+628XXXXXX`). |
| **Panel Hari Ini di Sekolah** | Ringkasan KPI live klik-langsung pada halaman utama + tombol **Display TV Informasi Sekolah**. |
| **Marquee Mitra & 10 Alat AI 2026** | Pita logo mitra berjalan santai (berhenti saat hover) lengkap dengan link resmi, kategori, dan **Petunjuk Fitur** (Dapodik, Info GTK, Rapor Pendidikan, ASN Digital, iPusnas, belajar.id, SIPINTAR PIP + Arena.ai, NotebookLM, Ollama, ImageFree, JellyKit, FramePack, Chotu-TTS, AutoClip, ClaudeSkills, OpenVibes). |
| **Draft Belum Disimpan & Undo 10 dtk** | Indikator klik-langsung ke form yang belum disimpan + toast **Urungkan (10 detik)** saat menghapus Perangkat Ajar, Poin TATIB, atau Agenda. |
| **Smart Floating Tooltip** | Kartu petunjuk melayang otomatis saat kursor diarahkan ke tombol/menu (desktop). |

---

## 3. Panduan Singkat per Peran (5 Portal)

### 3.1 Admin Lembaga / Operator Sekolah
- **Fokus:** pengendali pusat Identitas Sekolah, Logo Kop, Siswa, GTK (Guru/TAS), Jadwal Induk, Otoritas, Cloud GAS & 9 Link Resmi.
- **Langkah Utama:**
  1. Lengkapi **Identitas, Logo Kop & Daerah** (Nama Sekolah, NPSN, Kota, Kepsek).
  2. Isi **Direktori GTK** & impor CSV/Excel **Buku Induk Siswa** (Admin memiliki tombol **Reset Wajah** per siswa bila ada salah rekam foto).
  3. Atur **Jadwal Waka**, **Bel Sekolah Trilingual**, jalankan *Auto-Solver* bebas bentrok, dan cetak SK JTM.
  4. Kunci **Otoritas, PIN 5 Portal & PUK Darurat** (termasuk izin hapus perangkat ajar bagi guru & kebijakan pengesahan Kepsek).
  5. Hubungkan **Cloud GAS**, tekan **Kirim Update ke Semua Device**, dan bagikan **9 Link Resmi** via WhatsApp.
  6. Kelola **Mitra Pendidikan, SIPINTAR PIP & 10 Alat AI Gratis 2026**.
- **Catatan:** *Reset Bawaan* dikunci khusus **Admin, Kepala Sekolah, dan Waka Akademik**; pengesahan dokumen resmi (`|SAH:`) tetap dipegang Kepala Sekolah bila aturan Wajib Sah aktif.

### 3.2 Kepala Sekolah / Pimpinan
- **Fokus:** pengawasan mutu 8 SNP, pemegang Kode Pemulihan (PUK), dan pengesahan digital QR.
- **Langkah Utama:** pantau Dasbor Eksekutif & 8 SNP → siapkan **PUK Darurat** → tinjau Supervisi Perangkat, Leger & SK JTM → klik **Sahkan PDF & QR (`|SAH:`)** pada 5 dokumen utama (SK JTM, Supervisi, Leger Nilai, 8 SNP, Kas BOS) → validasi QR via `cek.html`.
- **Batasan:** tidak mengubah/menghapus data mentah transaksi, nilai, atau pengaturan Cloud demi objektivitas audit.

### 3.3 TAS / Tata Usaha Sekolah
- **Fokus:** Buku Induk Siswa, Persuratan Resmi, E-Disposisi, Kas BOS/BKU, Sarpras & Laporan PIP.
- **Langkah Utama:** kelola data siswa & cetak Kartu QR → terbitkan nomor surat otomatis & pakai **10 Template Surat Resmi** (+ sisip template `.docx`/`.pdf` kustom editable) → catat BKU BOS & kuitansi terbilang QR → perbarui Sarpras → terbitkan Pengumuman/Agenda (otomatis ke gelembung WA) → kelola **Hub Laporan PIP 2 Arah**.
- **Batasan:** tidak mengubah Identitas Sekolah, GTK, Kebijakan Otoritas, Cloud GAS, Bank Soal CBT, Nilai, maupun Tutup Tahun.

### 3.4 Guru & Wali Kelas
- **Fokus:** fokus pada pembelajaran — memakai data Siswa, GTK & Jadwal dari Admin (*Read-Only*).
- **Langkah Utama:**
  1. Buka Link Guru, pilih nama dari dropdown (auto-isi NIP & Mapel), dan wajib isi/konfirmasi **No. WA Aktif**.
  2. Susun / impor **Perangkat Ajar**, pakai **Prota–Promes JP Otomatis** (Kelas VII–IX, semua 14 mapel) & **Cetak Sampul 6 Template**.
  3. Jalankan **Presensi Gerbang Pagi (Auto-ON Wajah & QR Paralel)** tanpa klik ambil foto, cetak rekap PDF/CSV, pantau Top 5 Disiplin, & salin WA Belum Hadir.
  4. Input **Nilai**, **Katrol**, **Scan LJK OMR**, & rilis **Bank Soal/CBT**.
  5. Isi **Jurnal Mengajar Harian (SKP)**, **7 Kebiasaan**, **E-Poin TATIB & Surat Ortu**, serta cetak **Label & Tanda Terima Rapor**.
- **Batasan:** tidak dapat masuk sebelum Nama & No. WA aktif lengkap; tidak mengubah data inti sekolah (Siswa/GTK lain/Identitas/Jadwal Induk/KKTP/Cloud).

### 3.5 Siswa & Orang Tua / Wali
- **Langkah Utama:**
  1. Masuk Portal Siswa/Ortu dengan **NIS/NISN + Tanggal Lahir** sesuai Buku Induk.
  2. Cek status **Rekam Wajah** (*"Wajah Anda sudah tersimpan ✓"* + pratinjau foto 1–2 pose). Jika sudah ada, bebas **Edit / Rekam Ulang** atau langsung **Lanjut Langkah Berikutnya** (tersedia jalur tanpa kamera).
  3. Wajib **Simpan No. WA yang Sudah Ada** atau **Update No. WA Baru** (`+628...`).
  4. Tampilkan **Kartu Pelajar QR Digital Asli** (memuat `Nama, NIS, NISN, Kelas`) untuk cadangan scan absensi gerbang pagi, cek nilai & kehadiran, ajukan Izin/Sakit online, atau masuk Ujian CBT (`ujian.html` / `cloud.html?mode=siswa`).
  5. Akses **Lapor Dana & Foto PIP** (`pip/index.html?mode=lapor`), salin NISN 1-klik, panduan SimPel, serta iPusnas/belajar.id.
  6. Pantau pengumuman di gelembung WA atau cek keaslian dokumen di `cek.html`.
- **Batasan:** dilarang membuka Bank Soal/kunci, data siswa lain, input nilai/absen, GTK, Kas BOS, Jadwal Waka, maupun pengaturan Admin.

---

## 4. Panduan Lengkap 11 Modul Workspace

### 4.1 RPP+ & Perangkat Ajar (`rpp`)
- **Sub-tab:** `editor`, `koleksi`, `cpbank`, `impor`, `sampul`.
- **Bank Lengkap 267+ Dokumen:** 14 mata pelajaran Fase D (Kelas VII, VIII, IX) lengkap CP, ATP, Prota, Promes, KKTP, Modul Ajar.
- **Prota–Promes JP Otomatis & Minggu Efektif (`v3.38.4`):** atur alokasi JP di Prota → otomatis terdistribusi ke minggu efektif Promes lengkap dengan **TOTAL otomatis**. Jika header minggu dikosongkan/ditandai (`L`, `MPLS`, `STS`, `SAS`, `ASAT`, `RPT`) — misalnya **Juli minggu ke-1 & ke-2** — kolom otomatis berwarna **merah samar** (di Pratinjau, PDF, Word `.doc`, & Excel `.xlsx`) dan **jam otomatis bergeser ke Juli minggu ke-3**. Tersedia **Grid Toggle minggu per bulan**, **Preset Jul 1–2 Libur**, **Sinkron Kalender Sekolah**, dan indikator kecukupan JP vs kebutuhan Prota.
- **Impor PDF & Excel Fidelity Vault (`v3.38.6`):** fokus pada **PDF (`.pdf`)**, **Excel (`.xlsx`/`.xls`/`.csv`)**, & JSON. Impor `.doc`/`.docx` pada Bank Modul telah dinonaktifkan agar tata letak selalu 100% rapi (simpan file Word sebagai PDF terlebih dahulu). File asli tersimpan di IndexedDB (maks. 12 MB/file) dengan mode **Dokumen Asli | Tampilan Rapi | Standar SIM** & tombol **Unduh File Asli**. *(Fitur Ekspor Word `.doc` & template Surat Resmi `.docx` tetap aktif normal.)*
- **Cetak Sampul (6 Template) & `Sampul Hal. 1` Non-Destruktif (`v3.38.5`):** pilih tema visual sesuai mapel (ilustrasi siswa SMP per mapel). Di toolbar **Pratinjau & Cetak**, centang **`Sampul Hal. 1`** dan pilih **`Sampul #1`–`#6`** untuk langsung menampilkan sampul di **Pratinjau**, **Cetak PDF**, & **Unduh Word `.doc`** (*page-break* otomatis) **tanpa mengubah isi/file asli dokumen**.
- **Tempat & Tanggal Dokumen Editable (Sticky Top Bar):** ubah kota & tanggal tanda tangan langsung dari bagian atas dokumen (default kota sekolah & hari ini, tersimpan di `localStorage`). Footer kanan *Diunduh/Dicetak* tetap mengikuti waktu asli.
- **Akses Lintas Semester/Tahun:** Perangkat Ajar sengaja dibiarkan **terbuka lintas semester & tahun pelajaran** agar tidak hilang saat pergantian semester.
- **Akses Hapus & Konfirmasi:** Admin berakses penuh; Guru dapat menghapus perangkat ajar sesuai izin di panel Otoritas dengan dialog konfirmasi peringatan *"Pastikan Anda yakin..."*.
- **Anti-Duplikat & Perapian Dokumen (`v3.38.2`):**
  - **Smart Upsert (`Mapel + Kelas + Jenis`):** generator **`Prota/Promes Otomatis`**, **`Tambah Modul`**, dan **`Impor PDF/DOCX/Excel`** otomatis mendeteksi dokumen sejenis / file sama yang sudah ada dan menawarkan **Perbarui yang Ada (cegah file dobel)** dibanding membuat kartu ganda.
  - **Filter Tampilan Default `Terbaru (Anti-Dobel)`:** otomatis menyembunyikan arsip versi lama (`Digantikan (v1)`) tanpa menghapus dokumen `🔒 Resmi` asli; tersedia pula pill **`Semua Versi`**, **`Resmi`**, **`Kustom / Disunting`**, serta toggle **`Kelompok per Kelas`**.
  - **Badge Versi (`v2 • Aktif`):** klik untuk melihat seluruh versi pada slot Mapel+Kelas+Jenis tersebut.
  - **Tombol `Rapikan Duplikat` (Admin / Kepsek / Waka):** memindai semua slot dobel dan memindahkan salinan *Kustom* ganda ke **Kotak Sampah 30 Hari** dalam 1 klik (dokumen `🔒 Resmi` tetap aman untuk *Reset Bawaan*).

### 4.2 Siswa & Buku Induk (`students`)
- Impor CSV/Excel dilengkapi **Preview Modal, Remap Kolom, Deteksi & Merge Duplikat, serta Ekspor CSV Masalah**.
- **Kartu Pelajar QR Asli:** memuat payload terstandar `SIMSEKOLAH|NIS:...|NISN:...|NAMA:...|KELAS:...|NPSN:...` (dapat dipindai semua HP), lengkap dengan foto `faceThumb` (atau avatar inisial otomatis).
- Tombol **Reset Wajah** (Admin) pada baris siswa untuk mengulang perekaman wajah bila diperlukan.
- Dukungan **Alumni & Transkrip Nilai** semester 1–6.

### 4.3 Presensi & QR Gerbang Pagi (`attendance`)
**100% Real-Time Tanpa Klik "Ambil Foto"** — tombol *Ambil Foto / Upload* & input *USB/Manual* hanya sebagai cadangan.

- **3 Mode Pemindaian:**
  - **`Wajah + QR Paralel` (Disarankan / Default Auto-ON):** satu kamera langsung memindai QR Kartu Pelajar dan wajah secara paralel tanpa klik pindah tab.
  - **`Deteksi Wajah`:** khusus biometrik wajah.
  - **`Scan QR Kartu`:** khusus QR Code (`BarcodeDetector` → fallback offline `jsQR` untuk iOS Safari/Firefox/Mac).
- **Kotak Pelacak Wajah Hidup & Label Identitas QR (`v3.38.1`):**
  - **Tahap Mengenali (`1/2` — Kuning):** kotak mengikuti wajah + kartu label berisi **Nama, NIS, NISN, Kelas, % kecocokan & foto mini**.
  - **Otomatis Berhasil (`2/2` — Hijau + Animasi *Check-Pulse*):** overlay **`ABSENSI FACE BERHASIL ✓`** lengkap **Nama, NIS, NISN, Kelas, Jam, Status (Tepat Waktu / Terlambat)**, bunyi chime + sapaan suara bilingual ID/EN, dan jeda antrean **1,6 detik** (*progress bar* "Siap siswa berikutnya...").
  - **Sudah Tercatat (*Cooldown* 30 dtk — Biru):** menampilkan **Nama, NIS, NISN, Kelas** + jam masuk sebelumnya (`SUDAH TERCATAT ✓`).
  - **Belum Dikenali (>3 dtk):** muncul kartu peringatan oranye agar siswa langsung mengarahkan QR Kartu Pelajar.
  - **Mirror-Aware Kamera Depan:** video depan di-*mirror* nyaman seperti cermin sementara **teks identitas tetap normal (tidak terbalik)** dan responsif di layar HP 5–6 inci (`clamp()`).
- **Jadwal Kamera Auto-ON & Auto-OFF (`v3.38.0`):**
  1. Buka **Presensi & QR → Absensi Harian**.
  2. Centang **`Aktifkan Jadwal Auto-ON`**, atur **Jam Mulai** (mis. `06:15`), **Jam Tutup** (`07:30`), hari aktif (**Sen–Sab** / **Sen–Jum**), **Auto-OFF saat selesai**, dan **Lewati Minggu & Libur** (membaca Agenda bertipe/berjudul libur di `st.agendas`, bukan pengumuman teks bebas).
  3. **Privasi Per-Perangkat:** centang **`Jadikan Perangkat Ini Kiosk Auto-ON Gerbang`** *khusus* pada HP/tablet/laptop piket gerbang, lalu klik **`Izinkan` kamera 1×**. Perangkat guru/orang tua lain **tidak** akan menyalakan kameranya sendiri.
- **Fitur Pendukung Lapangan:**
  - **Screen Wake Lock:** menjaga layar perangkat piket tetap menyala selama kamera aktif.
  - **Auto-Retry Kamera 5 dtk** (maks. 12× bila kamera sibuk/bangun dari *sleep*).
  - **Lampu Layar Fill-Light** (layar depan putih terang) & tombol **`Senter: ON/OFF`** otomatis pada kamera belakang Android yang mendukung `torch`.
  - **Optimasi Canvas `{ willReadFrequently: true }`** agar scan ringan di HP spek rendah.
  - **Pilihan Engine Wajah:** `Local 96-D (100% Offline, Cepat)` atau `Hybrid Neural 128-D + Fallback 96-D` (pemuatan *lazy* opsional; otomatis jatuh kembali ke `local96d` saat offline/timeout).
  - **Offline-First Queue:** jika internet mati, absensi masuk antrean lokal dan otomatis terkirim ke Cloud GAS saat sinyal pulih.
  - **Kiosk Controls & Rekap:** Filter kelas pos kamera, **Kunci PIN** (4–6 digit), Layar Penuh, **Simpan Wajah Siswa Ini** pasca-QR, **Rekap Pagi PDF & CSV**, **Top 5 Siswa Paling Disiplin (30 hari)**, **WA Belum Hadir (Per Kelas)**, dan opsi **Auto-Catat Poin TATIB** saat telat ≥ X menit.

### 4.4 Nilai, Katrol & LJK OMR (`gradebook`)
- Atur bobot penilaian (Formatif, Tugas, Praktik, STS, SAS, Proyek) & ambang **KKTP**.
- Fitur **Katrol Nilai** otomatis, **Scanner LJK OMR** berbasis kamera (Otsu/Warp/KR-20), serta ekspor Excel/PDF.

### 4.5 Bank Soal & CBT (`questionbank`)
- Susun soal, ekspor paket **`.cbt.json`** untuk `ujian.html` (dengan Token Guru), atau jalankan **Ujian CBT Online** terhubung Cloud GAS (`cloud.html?mode=siswa`).

### 4.6 7 Kebiasaan, TATIB & Wali Kelas (`habits_wali`)
- **Menu TATIB (sebelumnya BK):**
  - Item resmi sekolah dari PDF: **Kategori A (A1–A13)**, **Kategori B (B1–B12)**, **Prestasi (P1–P7)**, serta item kustom.
  - Tabel konsekuensi poin (`10` s.d. `≥ 90`), **pencarian nama siswa cepat**, dan **mode input massal (razia)**.
  - **4 Grafik Dashboard:** Tren per Bulan, Siswa Melanggar per Kelas, Total Poin Minus per Kelas, dan Distribusi Kode Pelanggaran (dukungan filter harian/bulanan/semester).
  - Pengaturan **Kepala Sekolah & Koordinator TATIB** (sinkron Data GTK) untuk **Laporan Akhir PDF**.
  - **Surat Pernyataan Siswa** terpadu langsung di tab **E-Poin TATIB & Surat Ortu** (editor live, tarik otomatis data siswa/poin, mode blanko kosong titik-titik, Tempat & Tanggal editable, cetak PDF & Word `.doc`), plus **Surat Panggilan Wali Murid**.
- **Jurnal Mengajar Harian (SKP):** form terpadu kehadiran H/S/I/A, **auto-draft lokal**, **TP Picker** dari RPP+/DL, lampiran Drive, dan tanda tangan Kepala Sekolah (`|SAH:`).
- **Wali Kelas & Rapor:** Narasi e-Rapor otomatis, *Early Warning* kehadiran/nilai, **Label Rapor (18/halaman)**, dan **Tanda Terima Rapor**.

### 4.7 Waka Akademik & Bel Sekolah Otomatis (`waka`)
- **Jadwal Induk & Auto-Solver** bebas bentrok, distribusi ke guru, dan cetak **SK JTM PDF**.
- **Bel Sekolah Otomatis Trilingual (`ID + EN + Jawa Halus`):**
  - Pilihan suara **Wanita / Pria merdu**, 3 nada chime harmonik (`westminster`, `modern_harp`, `soft_piano`), kontrol tempo & volume chime/suara terpisah, serta pratinjau langsung.
  - Editor naskah salam/penutup kustom & 5 pengumuman khusus (Upacara, Tadarus, Jumat, Ramadan, Ujian).
  - Form khusus **`Jumat Bersih`**, **`Jumat Beribadah`**, dan builder **`+ Tambah Pengumuman (Isi Sendiri)`** (pilih suara, chime, jadwal hari + jam, edit/hapus).
  - **Upload MP3/WAV/OGG (`BellAudioVault`, 4 slot IndexedDB)**, **Siaran Cepat (*Quick Broadcast*)** ulang 1–3×, banner **`SEDANG DISIARKAN`** di Kiosk/TV, **Log Siaran**, dan ekspor/impor paket bel JSON.

### 4.8 GTK, Surat Resmi, Kas BOS, Sarpras & Hub PIP (`tu_ops`)
- **Direktori GTK:** kelola Guru/Wali/TAS + cetak **Kartu Pegawai ukuran KTP** (2 kolom berkop sekolah, auto Mapel, Pagination Portrait/Landscape).
- **Surat Resmi Nasional (`surat`):** **10 Template Resmi** + **Sisip Template Kustom (`.docx`/`.pdf`/`.txt`)** yang editable, penomoran otomatis, **E-Disposisi PDF**, Word `.doc`, dan Tempat & Tanggal editable di atas dokumen.
- **Kas BOS / BKU & Sarpras:** catat pemasukan/pengeluaran, cetak kuitansi terbilang QR, dan inventaris aset.
- **Hub Laporan PIP (`pip`):** integrasi 2 arah *MasterPIP* dengan `28. LAPORAN PIP` (`pip/index.html`) — privasi terjaga tanpa commit `seed-data.js` asli ke repo publik.

### 4.9 Alat Kelas (`toolkit`)
- **Timer Pembelajaran**, **Roda Acak Nama Siswa**, dan **Pembagi Kelompok Otomatis**.

### 4.10 Tata Kelola, Keamanan, Time-Travel & Backup (`governance`)
- **Lintas Semester & Tahun Pelajaran (*Time-Travel Vault*):** saat pindah ke Semester Genap / Tahun Pelajaran baru, data periode lama (agenda, surat, jurnal, nilai, kas, notifikasi WA) tersembunyi rapi dan muncul kembali utuh saat dipanggil. **Perangkat Ajar tetap terbuka lintas periode.**
- **Keamanan & Otoritas:** PIN portal **PBKDF2** + lockout percobaan salah, PUK Darurat, Audit Log, UU PDP notice, header keamanan Vercel, batas unggahan, dan backup/restore terenkripsi **`.simbak` (AES-256-GCM)**.
- **Meja Pengesahan Kepala Sekolah:** QR verifikasi **`|SAH:`** (HMAC) untuk 5 dokumen utama.
- **Cloud GAS & Pusat 9 Link Resmi:** login Cloud GAS, *Smart Merge* multi-perangkat (data guru tidak tertimpa update admin), polling hemat kuota, & putar kunci undangan (`syncKey`).

### 4.11 Petunjuk Peran (`guide`)
- Panduan interaktif langsung di dalam aplikasi per peran (ADMIN, KEPALA_SEKOLAH, TAS, GURU, SISWA_ORTU) dengan tombol pintas ke setiap modul dan tabel 9 Link Resmi.

### 4.12 Urutan Langkah Efektif Pengaturan Minggu Efektif & JP (Anti-Bolak-Balik)
Ikuti urutan **7 langkah** ini sekali di awal semester agar tidak perlu mengedit berulang kali per file:
1. **Pastikan Periode Aktif Benar** — di bilah atas ruang kerja, pilih **Tahun Pelajaran & Semester** aktif (mis. `TP 2026/2027 • Ganjil [Aktif]`).
2. **Muat Preset Resmi Kaldik Jatim 2026/2027 (Sekali Klik)** — buka **RPP+ & Perangkat → Promes → Edit** lalu klik **`Kaldik Jatim 2026/2027`** (atau dari **Beranda → Agenda → `Impor Kaldik Jatim`**). Ini langsung mengisi minggu efektif (**Ganjil `23 mgg` / Genap `25 mgg`**) + **25 tanggal libur resmi** anti-duplikat yang otomatis dilewati **Absensi Gerbang Pagi**.
3. **Sesuaikan Agenda Khas Sekolah** — klik chip minggu hijau/merah di panel Promes untuk menambahkan kegiatan lokal (mis. *Classmeeting*, *LDKS*, *Pondok Ramadan*) dan pilih **Label Saat Non-Aktif** (`MPLS`, `STS`, `SAS`, `ASAT`, `RPT`, atau `Kosong`).
4. **Tetapkan `JP/Minggu` Sesuai Mapel & Cek Kapasitas** — ubah angka **`JP/Minggu`** (mis. `6 → 5`) langsung di kotak **`JP/Minggu`**. Sistem otomatis menyimpan angka tersebut untuk dokumen ini **dan** seluruh dokumen mapel yang sama, serta menghitung ulang kapasitas JP secara langsung (`Ganjil: 23 mgg × 5 JP = 115 JP`).
5. **Tarik / Distribusi Ulang JP** — klik **`← Tarik & Distribusi dari Prota`** (jika target TP berasal dari Prota) atau **`Distribusi Ulang Minggu`** agar seluruh jam otomatis melompati kolom merah non-aktif. Pastikan indikator kapasitas tidak menunjukkan peringatan **`kurang JP`**.
6. **Klik `Terapkan ke Sekolah` (Cascade Sekaligus)** — pilih cakupan (**`Semua Tingkat (VII–IX)`** atau khusus kelas `VII`/`VIII`/`IX`) lalu klik **`Terapkan ke Sekolah`**. Semua dokumen Promes sejenis, Kalkulator Minggu Efektif, dan Rekap Jurnal otomatis mengikuti. *(Bila salah klik, tekan **`Urungkan`** 1-klik.)*
7. **Simpan & Kunci Master (Opsional untuk Admin/Kepsek/Waka)** — klik tombol cepat **`Simpan`** di bagian atas tabel (sebelah kiri **`+ Tambah Baris`**), lalu bila sudah final klik **`Kunci Master`** agar guru lain tidak menimpa pengaturan sekolah secara tidak sengaja.

> **Tips Hemat Waktu:** Lakukan langkah 2–6 hanya **1 kali setiap awal semester** pada satu dokumen Promes per mapel; untuk semester/kelas lain tinggal klik **`Tarik Master`** dan **`Distribusi Ulang Minggu`**!

---

## 5. Daftar 9 Link Resmi Sekolah

| No | Penerima / Tujuan | Format Link | Fungsi |
| :---: | :--- | :--- | :--- |
| 1 | **Kepala Sekolah** | `?gas=<URL>&sync=<KEY>&role=KEPALA_SEKOLAH&ws=governance&sub=otoritas` | 8 SNP, Pengesahan QR `|SAH:`, Supervisi & PUK |
| 2 | **Guru & Wali Kelas** | `?gas=<URL>&sync=<KEY>&role=GURU&ws=rpp&sub=editor` | RPP+, Presensi, Nilai, LJK, CBT (data inti Read-Only) |
| 3 | **TU / TAS** | `?gas=<URL>&sync=<KEY>&role=TAS&ws=tu_ops&sub=surat` | 10 Template Surat, Disposisi, Kas BOS, Sarpras & PIP |
| 4 | **Staf Cloud (26. SmartEdu One)** | `cloud.html?gas=<URL>&sync=<KEY>` | Login Username & Password ke Google Sheets |
| 5 | **Siswa — Ujian CBT Online** | `cloud.html?gas=<URL>&mode=siswa` | Ujian CBT Online via server GAS |
| 6 | **Siswa — Ujian CBT Paket** | `ujian.html?gas=<URL>` | Ujian cepat file `.cbt.json` + Token Guru |
| 7 | **Siswa & Ortu — Nilai, Izin & Info** | `?gas=<URL>&sync=<KEY>&role=SISWA_ORTU&ws=governance&sub=ortu` | Cek wajah, No. WA, Kartu QR, Nilai, Izin & Pengumuman |
| 8 | **Siswa & Ortu — Lapor Dana PIP** | `pip/index.html?mode=lapor` | Lapor dana & unggah 6 berkas PIP wajib |
| 9 | **Publik — Cek Keaslian QR** | `cek.html` | Validasi Surat Dinas, Rapor QR, SK JTM & Berita Acara |

---

## 6. Panduan Deploy Google Apps Script (Versi Pecah 4 File Ringan)

Untuk menghindari copy-paste terpotong di Apps Script, gunakan 4 file ringan di folder `gas/split/`:

| Urutan | File di Repo | Nama File di Apps Script |
| :---: | :--- | :--- |
| 1 | `gas/split/1_KodeInti.gs` | `Kode.gs` (timpa isi lama) |
| 2 | `gas/split/2_UjianDanLjk.gs` | `UjianDanLjk.gs` (*File → + → Skrip*) |
| 3 | `gas/split/3_SuratDanSync.gs` | `SuratDanSync.gs` (*File → + → Skrip*) |
| 4 | `gas/split/4_Setup.gs` | `Setup.gs` (timpa isi lama) |

**Langkah Deploy:**
1. Buka Google Spreadsheet sekolah → **Ekstensi → Apps Script**.
2. Timpa/buat keempat file di atas sesuai tabel, pastikan **tidak ada duplikat `code.gs` lama**.
3. Tekan **`Ctrl + S`** (pastikan bebas error merah).
4. Deploy pertama: jalankan **`setupDatabase`** sekali → izinkan akses akun Google sekolah.
5. **Deploy → Kelola deployment → ikon Pensil (Edit)** → **Versi: *Versi baru*** → **Deploy**. *(Baru pertama kali: Deployment baru → Aplikasi web → Jalankan sebagai: Saya → Akses: Siapa saja.)*
6. Tempel URL Web App (`/exec`) di **Tata Kelola & Backup → Cloud GAS**.

---

## 7. Pemecahan Masalah (Troubleshooting)

| Kendala | Solusi |
| :--- | :--- |
| **Versi lama masih muncul / cache** | Tekan **`Ctrl + Shift + R`** di PC/laptop, atau tutup semua tab & buka ulang di HP. |
| **Notifikasi *"Versi Baru Tersedia!"* berulang** | Pastikan semua titik versi (`sw.js`, `version.json`, `app.js`, `store.js`, `index.html`, `cloud.html`, `src/main.js`) sinkron identik; aplikasi juga sudah dilengkapi pengaman *anti-loop*. |
| **Kamera tidak mau menyala** | Pastikan dibuka di **Chrome/Safari/Edge** via HTTPS (bukan browser internal WA), klik **Izinkan** izin kamera, atau pakai cadangan **Ambil Foto / Upload** & **Scanner USB**. |
| **Kamera Auto-ON tidak menyala sendiri** | Pastikan **keduanya** dicentang: `Aktifkan Jadwal Auto-ON` **dan** `Jadikan Perangkat Ini Kiosk Auto-ON Gerbang`, hari ini bukan Minggu/Agenda libur, dan jam berada dalam rentang Mulai–Tutup. |
| **Wajah siswa sulit cocok di gerbang** | Aktifkan **Lampu Layar** / **Senter Android** saat cahaya redup, gunakan mode **`Wajah + QR Paralel`**, atau tekan **`Simpan Wajah Siswa Ini`** setelah scan QR untuk memperbarui foto wajah siswa. Jika salah rekam, Admin dapat klik **Reset Wajah**. |
| **Internet mati saat absen pagi** | Tetap lanjut scan! Data otomatis masuk **antrean offline lokal** dan langsung tersinkron ke Cloud GAS begitu internet kembali. |
| **Error sintaksis saat paste `code.gs`** | Gunakan 4 file ringan di folder `gas/split/` (Bagian 6). |

---

## 8. Ringkasan Riwayat Versi Terbaru

| Versi | Build | Tanggal | Pembaruan Utama |
| :--- | :---: | :---: | :--- |
| **`v3.61.0`** | `133` | 2027-01-02 | **Kontrol Gaya `Glow Rail`, QR Undangan Asli, Panduan Split GAS (`PresensiGTK`) & Validasi `cek/ujian.html`:** tambah opsi **`Tenang / Sedang / Menyala`** di *Tata Kelola → Tema*, perbaiki QR undangan Cloud ke **`buildRealQrSvg`**, tambah tombol **`Salin Panduan Split GAS`**, & validasi `cek.html`/`ujian.html` di `smoke-check.mjs`. |
| **`v3.57.0`** | `132` | 2027-01-02 | **Navbar Glow 4 Warna di Halaman Pendamping, Slip Massal GTK & Nol `alert()`:** `cloud.html`, `cek.html`, & `ujian.html` memakai navbar 2 baris bergaris menyala 4 warna (`Hijau • Merah • Biru • Kuning`); dicatat sebagai **Pilar 11b `PAKETAPLIKASI.MD`**; tambah **`Slip Massal`** PDF multi-halaman GTK & bersihkan sisa `alert()` ke **`SimUI.toast()`**. |
| **`v3.56.0`** | `131` | 2027-01-02 | **Navbar Atas 2 Baris + Garis Menyala 4 Warna, Slip GTK, Sheet `PresensiGTK` & Toast Modern:** Baris 1 = Brand & Tombol Aksi (anti-tabrakan logo & anti-terpotong kanan), Baris 2 = Menu Utama dalam **kotak menyala garis berjalan (`Hijau • Merah • Biru • Kuning`)**; tambah tombol **`Slip`** PDF bulanan individual per guru, tab Google Sheets **`PresensiGTK`**, pengingat **`Backup >7 hari`**, & ganti `alert()` cetak kartu ke `SimUI.toast()`. |
| **`v3.55.0`** | `130` | 2027-01-02 | **Modal Edit GTK Elegan, Stiker GTK 3×8, WA Belum Scan & KPI Eksekutif:** ganti `prompt()` koreksi GTK ke modal form HTML (`HADIR/DL/IZIN/SAKIT` + `time`), tambah **`Stiker GTK (3×8)`**, tombol **`WA Belum Scan`** 1-klik, & kartu KPI **Presensi QR GTK Bulan Ini** di *Dasbor Eksekutif*. |
| **`v3.54.0`** | `129` | 2027-01-02 | **Jam Pulang GTK Sen–Kam/Jumat, Grafik Tren 6 Bulan, Koreksi Manual `DL` & Stiker QR 3×8:** tambah input **`Jam Masuk`**, **`Jam Pulang Sen–Kam`**, & **`Jam Pulang Jumat`** di *Identitas Sekolah*, **grafik SVG tren 6 bulan** & tombol **`Edit`** (Datang/Pulang/`DL`) di *Presensi QR Guru*, serta **`Stiker QR (3×8)`** (`24 stiker/A4`) di *Siswa & Buku Induk*. |
| **`v3.53.0`** | `128` | 2027-01-02 | **Poster QR Pos Gerbang, Excel Bulanan GTK, Cetak 1 Kartu & Strip GTK Hadir:** tambah **`Poster Gerbang`** (A4/A3 siap tempel), **`Excel Bulanan`** (`.xlsx` ber-rumus `SUM`/`AVERAGE`, kolom **Telat** & **Pulang Cepat**), tombol cepat **`Kartu`** per baris *Siswa & Buku Induk* serta *Data GTK*, & kartu KPI **`GTK Hadir Hari Ini`** di strip `#todaySummaryStrip`. |
| **`v3.52.0`** | `127` | 2027-01-02 | **ZIP QR Massal, Rekap Bulanan PDF GTK, Kamera Universal `cek.html` & Sync Cloud:** tambah **`Unduh ZIP QR Kelas`** & **`ZIP QR GTK`** (PNG HD via `JSZip`), **`Cetak Rekap Bulanan PDF`** presensi Guru/GTK (Hadir, Lengkap D+P, Durasi & %), fallback kamera **`lib/jsqr.min.js`** di **`cek.html`** (Safari iOS/Firefox), & sinkron `staffAttendance` di `UnifiedBridge` Cloud GAS. |
| **`v3.51.0`** | `126` | 2027-01-02 | **Suite QR Guru/Siswa Lengkap (`qr-addons.js`):** (1) **Absensi QR Guru/GTK (Datang/Pulang)** di kamera gerbang + modal **`Presensi QR Guru`** & CSV; (2) **Deteksi Nama Kembar dalam 1 Kelas** (`Cek Nama Kembar` di Buku Induk & Validasi Pra-Cetak); (3) **`Unduh QR PNG HD` (`600×680 px`)** & **`Kirim QR ke WA`** di Portal Siswa & baris GTK; (4) Dukungan QR ringkas (`Nama \| Kelas`, `Nama \| NIP/Jabatan`) di **`cek.html`** + tes otomatis **`jsQR`** di `smoke-check.mjs`. |
| **`v3.50.0`** | `125` | 2027-01-02 | **QR Code Asli Bersih & Sederhana Semua Kamera:** perbaiki Kartu GTK & seluruh laporan cetak PDF ke QR Code asli ISO/IEC 18004 (`cellSize:4, margin:16` = *quiet zone* 4 modul sejati, `#000/#fff`, `crispEdges`, `17mm`). Isi QR Siswa disederhanakan menjadi **`Nama Lengkap \| Kelas`** (tetap dukung kartu lama) & tampil menonjol saat **Absen Deteksi Wajah**; isi QR Guru **`Nama Lengkap \| NIP/Jabatan`**. |
| **`v3.49.0`** | `124` | 2027-01-02 | **Paket Kualitas Teknis, 3 Fitur UX Baru (`ux-addons.js`) & Sinkron `/pip/` `v1.16.0`:** (1) Hapus duplikat `qrcode.min.js` di `sw.js` & `index.html`, perbarui `ecosystem.json` + `sync-ecosystem.ps1` dinamis, tambah `scripts/split-gas.ps1` & `scripts/smoke-check.mjs`, aktifkan `watch-kemendikdasmen.yml`; (2) Tambah **Mode Ringkas Harian**, **Checklist Siap Semester Baru** (5 langkah otomatis), & **Validasi Data Pra-Cetak** (audit No. WA, nilai KKTP, perangkat & `|SAH:`); (3) Sinkron `/pip/` terpadu ke `v1.16.0 Build 17` (Pilar 26 Parade Foto Sinar Mitra). |
| **`v3.48.0`** | `123` | 2027-01-02 | **Dikte Suara Universal Bahasa Indonesia (`id-ID`):** tombol Dikte Suara di form Jurnal Mengajar (`#jTopic`, `#jRef`, `#jInc`) + auto-enhancer `SimVoiceDictation` di seluruh menu teks & pencarian. |
| **`v3.47.0`** | `122` | 2027-01-02 | **PWA Multi-Device Penuh, Lencana GAS Topbar & Bridge Presensi `SiAdmin BI`:** `sw.js` `Promise.allSettled`, `beforeinstallprompt` awal, `#topbarGasPill`, dan sync `attendance` SiAdmin BI SMP. |
| **`v3.46.0`** | `121` | 2027-01-02 | **Auto-Connect & Bridge `SiAdmin BI SMP`:** `getSiAdminAutoConnectUrl()`, `?gas=&sync=`, serta ekspor/impor JSON bridge nilai/jadwal. |
| **`v3.45.0`** | `120` | 2027-01-02 | **Akses Bolak-Balik `SiAdmin BI SMP`:** tautan di topbar, overflow menu, sidebar, Hero CTA, `cloud.html`, `ALL_MENUS`, & `ecosystem.json`. |
| **`v3.44.0`** | `119` | 2027-01-02 | **Perbaikan `JP/Minggu` Reset (`6 → 5`), Tombol Atas `Simpan` / `Tutup` & Panduan Langkah Efektif (`SE26 v63`):** `JP/Minggu` kini tersimpan permanen per dokumen & per mapel (tidak kembali ke `6` saat simpan/cascade **`Terapkan ke Sekolah`**), tombol **`Simpan`** & **`Tutup`** tersedia di kiri **`+ Tambah Baris`**, serta ditambah **Bagian 4.12 Urutan Langkah Efektif Minggu Efektif & JP**. |
| **`v3.43.1`** | `118` | 2027-01-01 | **Perbaikan Kotak `Lainnya` (`Semua Menu Aplikasi`) Terbuka Penuh:** tampilan 4 kolom `1020px` terpusat di laptop/PC (`92dvh`), header *sticky*, scroll mulus *safe-area* di HP, lencana jumlah menu, tutup via `Esc`, & label **`7 Kebiasaan & TATIB`**. |
| **`v3.43.0`** | `117` | 2027-01-01 | **Paket Lengkap Sinar Mitra Guru:** (1) **Pita Nama Kecil** di bawah foto terbang, (2) **3 Tema Bingkai** (**Emas**, **Cyan**, **Pelangi Merdeka**), (3) **Galeri Banyak Guru** hingga 6 foto GTK tambahan (parade dinamis `N×8s`, ubah nama & hapus), dan (4) **Sinkron Cloud GAS** otomatis lintas perangkat (`mitraShowcase`). |
| **`v3.42.0`** | `116` | 2027-01-01 | **Foto Guru Terbang di Sinar Memancar Mitra:** foto profil guru (`#avatarPhotoInput`) kini otomatis ikut meluncur bergantian bersama logo **Kab. Mojokerto**, **Dies Natalis 44**, & **SMPN 1 Gondang** (siklus dinamis `32s`, bingkai lingkaran emas + aura bintang, & sakelar **`Terbang di Sinar Mitra`**). |
| **`v3.41.1`** | `115` | 2027-01-01 | **Perbaikan Aksi Cepat `Belum disimpan: … ↗`:** klik indikator draft kini selalu langsung melompat & memfokuskan formulir/kolom yang belum disimpan (termasuk draft terpulihkan dari `localStorage` lintas tab), menampilkan nama formulir asli, membersihkan status usang dengan toast umpan balik, serta meningkatkan kontras mode gelap & membersihkan listener ganda tombol `Kiosk Piket`. |
| **`v3.41.0`** | `114` | 2027-01-01 | **Preset Resmi Kaldik Jawa Timur TP 2026/2027 + SKB 3 Menteri (`SE26 v61`):** file `kaldik-jatim.json` terhubung saling melengkapi di **Panel Promes**, **Kalkulator Minggu Efektif**, & **Kalender Akademik** (`Impor Kaldik Jatim`). 1 klik mengisi **Master Minggu Efektif** (Ganjil `23 mgg` / Genap `25 mgg`) + **25 tanggal resmi** anti-duplikat yang otomatis dilewati **Absensi Gerbang Pagi**. |
| **`v3.40.0`** | `113` | 2027-01-01 | **Master Minggu Efektif Sekolah Terpadu & Cascade Otomatis (`SE26 v60`):** pengaturan minggu efektif/non-aktif (`L/MPLS/STS/SAS/ASAT/RPT`) oleh Waka/Admin/Kepsek/Guru tersimpan di **Master `st.effectiveWeeks`** dan langsung berimbas ke **seluruh Promes (14 Mapel)**, **Kalkulator Minggu Efektif**, & **`26. SmartEdu One`**, lengkap dengan override per tingkat (`VII/VIII/IX`), **Kunci Master (`🔒`)**, konfirmasi dampak, & **`Urungkan (Undo)` 1-klik**. |
| **`v3.39.2`** | `112` | 2027-01-01 | **Notifikasi Pembaruan Aplikasi Seragam (`update-notifier.js`):** kartu modern dengan ikon sparkle, judul **`Pembaruan Aplikasi — Versi X.Y.Z (Build N)`**, catatan rilis, tombol **`Riwayat Versi`** (modal changelog) & **`Mengerti`** (anti-loop), serta **`Muat Ulang`** otomatis saat rilis baru terdeteksi — aktif seragam di **SIM Sekolah Pro**, **Cloud**, **SIM-PIP Terpadu (`v1.13.0`)**, **`26. SmartEdu One (v59)`**, dan **`28. LAPORAN PIP (`v1.13.0`)`**. |
| **`v3.39.1`** | `111` | 2026-12-31 | **Pemantau Regulasi Kurikulum Kemendikdasmen (A+B) & Sinkron `26. SmartEdu One (v58)`:** tambah `curriculum-manifest.json` terpusat (`BSKAP No. 046/H/KR/2025`), badge status + tombol **`Cek Update Kurikulum`** & modal paket `.json` non-destruktif di Bank Modul, serta **GitHub Actions mingguan** (`watch-kemendikdasmen.yml`, setiap Senin 08.30 WIB, *read-only* — membuka Issue bila ada SK BSKAP lebih baru tanpa menimpa modul guru). |
| **`v3.39.0`** | `110` | 2026-12-31 | **Spin Wheel Modern Anti-Putih & Kartu Pelajar QR Ukuran KTP Presisi A4 Portrait:** perbaikan Spin Wheel (`753+` siswa tidak lagi putih, maks. 24 juring tajam HiDPI, filter kelas, lampu LED 24 titik, tombol `PUTAR` tengah, jarum berdetak, suara ON/OFF, konfeti, riwayat terpilih) + Kartu Pelajar QR ukuran KTP asli **`85,6 × 53,98 mm`** (`2×5 = 10 kartu/hal` A4 Portrait, opsi `2×4` aman / `F4` / `Landscape 3×3`, garis potong, QR scan asli, `print-color-adjust:exact` identik tampilan layar, & cetak mandiri dari Portal Siswa). |
| **`v3.38.9`** | `109` | 2026-12-31 | **Parade 3 Logo Resmi + Cahaya Memancar & Bintang Meletus (`#mitra`):** 2 sinar aurora memancar, 7 kembang api, 12 bintang 4/8 sudut, 8 ember, dan panggung khusus di atas marquee tempat 3 logo PNG transparan (**Kab. Mojokerto**, **Dies Natalis ke-44 SMPN 1 Gondang**, **SMPN 1 Gondang**) meluncur halus bergantian tiap 8 dtk diselingi letupan bintang transisi (`prefers-reduced-motion` aman, responsif semua perangkat). |
| **`v3.38.8`** | `108` | 2026-12-31 | **Cetak / Unduh PDF Asli Utuh + Sampul Hal. 1 Tanpa Halaman Kosong & Tanpa Border Merah:** perbaiki tinggi sampul (`0.87×`–`0.90×` tinggi kertas + `print-color-adjust:exact`), render langsung halaman PDF asli **2× DPI** (`lib/pdf.min.js`) di belakang Sampul `#1–#6` (`fullBleedPdf` margin `4mm`, nol Kop/TTD ganda, nol OCR acak, nol border merah), ekspor Word `.doc` jaga `richHtml`, & sinkron penuh ke **`26. SmartEdu One (v57 + bundling pdf.js)`**. |
| **`v3.38.7`** | `107` | 2026-12-31 | Jaminan non-destruktif **`Sampul Hal. 1`** saat pratinjau PDF asli (file PDF/iframe tidak disentuh + catatan jelas) dan sinkronisasi penuh `bin-deeplearning.js`, `perangkat-importer.js` (fokus PDF/Excel), & `omr-bindl.css` ke **`26. SmartEdu One (v56, ?v=56)`**. |
| **`v3.38.6`** | `106` | 2026-12-31 | Fokus impor Bank Modul Ajar ke **PDF & Excel (`.xlsx/.xls/.csv`)**: hapus `.doc/.docx` dari UI & filter unggahan + tolak dengan pesan edukasi simpan sebagai PDF. Ekspor Word `.doc` & template Surat Resmi tetap utuh. |
| **`v3.38.5`** | `105` | 2026-12-31 | **Promes Kunci Sel Merah + Auto-Shift Pratinjau & Sampul Hal. 1 Live (`prota-promes-engine.js v1.3.0`):** otomatis menggeser angka JP lama keluar dari kolom merah (Juli 1–2 → mulai Juli 3) saat Pratinjau/Cetak/Word/Excel, mengunci input angka di sel merah namun tetap membolehkan keterangan teks (`Libur Semester 1/2`, `MPLS`, `STS`, `SAS`, `ASAT`, dll.), plus **`Sampul Hal. 1` + pilihan `Sampul #1–#6`** tampil live di Pratinjau/PDF/Word tanpa mengubah dokumen asli (file asli tetap murni). |
| **`v3.38.4`** | `104` | 2026-12-31 | **Promes Minggu Efektif & Warna Merah Samar (`prota-promes-engine.js v1.2.0`):** deteksi header minggu kosong/libur (`L/MPLS/STS/SAS/ASAT/RPT`), geser JP otomatis (mis. Juli 1–2 kosong → mulai Juli 3), shading merah samar di Pratinjau/PDF/Word/Excel, **Grid Toggle minggu per bulan**, Preset Jul 1–2, Sinkron Kalender Sekolah, indikator kecukupan JP, serta sinkron ke `26. SmartEdu One (v54)`. |
| **`v3.38.3`** | `103` | 2026-12-31 | Selaraskan label tab `4. Bank Modul DL (57+)` (ikon sparkle, 1 baris rapi) di mode Cloud SmartEdu One (`cloud.html` / `smartedu-views.js`) serta sinkron pembersih latar hitam/putih logo sekolah. |
| **`v3.38.2`** | `102` | 2026-12-31 | Sistem **Anti-Duplikat Perangkat Ajar**: Smart Upsert (`Mapel+Kelas+Jenis`) di Prota/Promes Otomatis, Tambah Modul & Impor (deteksi file sama), filter default **`Terbaru (Anti-Dobel)`**, `Kelompok per Kelas`, badge versi (`v2 • Aktif` / `Digantikan`), dan tombol **`Rapikan Duplikat`** 1-klik ke Kotak Sampah 30 hari (arsip `🔒 Resmi` tetap utuh). |
| **`v3.38.1`** | `101` | 2026-12-31 | Kotak pelacak wajah hidup + Kartu Label Identitas sesuai QR (`Nama, NIS, NISN, Kelas` + foto mini) di tahap `1/2`, *cooldown*, & `ABSENSI BERHASIL ✓`; animasi *check-pulse*; *mirror-aware* kamera depan (teks normal); font `clamp()` responsif HP kecil; hint QR >3 dtk; pembuatan `petunjuk-sim-sekolah-pro.md`. |
| **`v3.38.0`** | `100` | 2026-12-30 | Jadwal Auto-ON/OFF kamera gerbang, Mode **`Wajah + QR Paralel`**, Screen Wake Lock, bingkai oval hidup, jeda antrean 1,6 dtk, Auto-Retry 5 dtk, lewati Minggu & Libur kalender, opsi Engine Neural 128-D + Fallback 96-D, dan opt-in Kiosk per perangkat. |
| **`v3.37.9`** | `99` | 2026-12-30 | Optimasi canvas `{ willReadFrequently: true }` & tombol **`Senter: ON/OFF`** (`torch`) otomatis untuk kamera belakang Android. |
| **`v3.37.8`** | `98` | 2026-12-30 | Rekap Pagi PDF & CSV, Top 5 Siswa Paling Disiplin (30 hari), Reset Wajah Admin, dan filter kelas pos kamera. |
| **`v3.37.7`** | `97` | 2026-12-30 | Overlay **`ABSENSI BERHASIL ✓`** dengan detail QR lengkap, 3 KPI pagi live, Simpan Wajah Cepat pasca-QR, WA Belum Hadir per kelas, Kunci PIN & Layar Penuh. |
| **`v3.37.6`** | `96` | 2026-12-30 | Suite Absensi Gerbang Pagi Wajah (96-D offline + native crop) & QR Code asli (`lib/jsqr.min.js` + `lib/qrcode.min.js`), antrean offline auto-sync, Portal Siswa pratinjau wajah. |
| **`v3.37.5`** | `95` | 2026-12-30 | Siaran Cepat Bel Sekolah, Banner *SEDANG DISIARKAN*, Log Siaran, ekspor/impor paket bel JSON & pengaman anti-loop versi. |
| **`v3.37.4`** | `94` | 2026-12-30 | Form khusus `Jumat Bersih`, `Jumat Beribadah`, & builder `+ Tambah Pengumuman (Isi Sendiri)`. |
| **`v3.37.3`** | `93` | 2026-12-30 | Bel Trilingual (`ID + EN + Jawa Halus`), editor naskah kustom, & 4 slot Upload MP3 (`BellAudioVault`). |
| **`v3.37.2`** | `92` | 2026-12-30 | Bel Bilingual (`ID + EN`), pilihan suara Wanita/Pria merdu, 3 nada chime harmonik & kontrol tempo. |

---

> **Catatan Pemeliharaan Otomatis:** Setiap kali aplikasi diperbarui (fitur baru, perubahan UI, alur, atau keamanan), **selalu perbarui 3 titik dokumentasi sekaligus**:  
> 1. **`petunjuk-sim-sekolah-pro.md`** (root workspace & `sim-sekolah-pro/petunjuk-sim-sekolah-pro.md`)  
> 2. **`ROLE_GUIDES`** di `sim-sekolah-pro/assets/modules_ops.js`  
> 3. **`highlights` & `history`** di `sim-sekolah-pro/version.json` (beserta sinkronisasi penuh seluruh nomor versi).

## Bank Modul & Asisten AI Gratis (v3.61.0 • Build 136)
- Di **Studio RPP+ / LKPD / KKA**, tersedia 3 tombol baru:
  1. **Prompt AI Gratis (0 Token)**: salin Prompt Super bebas data pribadi siswa untuk Gemini/ChatGPT/Claude Free Web, lalu tempel hasil JSON ke form (atau gunakan tombol **Generate via Cloud GAS** bila endpoint GAS aktif).
  2. **Pustaka Template JSON**: 6 preset Deep Learning SMP siap pakai, simpan draf sebagai template lokal, ekspor/impor `.json`, serta **Tarik/Bagikan BankModul GAS** agar guru lain menghemat token AI.
  3. **Audit Kualitas Modul**: cek otomatis skor `0–100` (Identitas, JP vs Kaldik Jatim, KKO Bloom, 3 prinsip Deep Learning, Asesmen, Rubrik KKTP 4 Level, Konteks Lokal/Diferensiasi) + salin checklist ke WA.
- Di **Cloud GAS (`gas/code.gs` & `gas/split/`)**: fallback otomatis **Gemini Free → OpenRouter (`:free`) → Groq** memakai Script Properties `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY` (opsional `GEMINI_MODEL`, `OPENROUTER_FREE_MODEL`, `GROQ_MODEL`) serta tab sheet `BankModul`.
