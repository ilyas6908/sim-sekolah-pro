// Clean privacy-safe seed configuration for SIM-PIP inside SIM Sekolah Pro (Public Repo Safe)
// Real recipient lists (SK Pemberian / SK Nominasi / Alih Wali) are imported locally or via Cloud GAS.
export const DEFAULT_ADMIN_PIN = 'PIP2026';

export const DEFAULT_SK_TIM_CONFIG = {
  tentang: 'Tentang Penetapan TIM Pengelola Program GNOTA Mandiri dan PIP',
  menimbang: 'Bahwa dalam rangka memperlancar pelaksanaan proses belajar mengajar di satuan pendidikan perlu menetapkan pembagian tugas guru dan TAS dalam pengelolaan PIP.',
  mengingat: '1. UU No. 20/2003 Sisdiknas; 2. PP 47/2008 Wajib Belajar; 3. PP 48/2008 Pendanaan Pendidikan; 4. Inpres No. 7/2014; 5. Permendikbud No. 12/2015 tentang PIP; 6. Persesjen No. 10/2025.',
  memperhatikan: 'Hasil Rapat Pembagian Tugas Satuan Pendidikan.',
  diktumPertama: 'Menetapkan Susunan Panitia Pengelola GNOTA Mandiri, BSM dan PIP Tahun Pelajaran {TAHUN} sebagaimana terlampir.',
  diktumKedua: 'Panitia berfungsi sebagai pelaksana teknis program GNOTA Mandiri, BSM dan PIP.',
  diktumKetiga: 'Segala biaya yang timbul dibebankan pada anggaran yang sesuai.',
  diktumKeempat: 'Apabila terdapat kekeliruan akan dibetulkan sebagaimana mestinya.',
  diktumKelima: 'Keputusan ini mulai berlaku sejak tanggal ditetapkan.',
  tugasTim: [
    'Memberikan informasi kepada peserta didik/orang tua/wali terkait kelengkapan persyaratan dan prosedur pengusulan penerima PIP.',
    'Menilai dan mengidentifikasi Peserta Didik layak penerima PIP sesuai persyaratan.',
    'Melakukan sosialisasi dan pemantauan pelaksanaan PIP pada satuan pendidikan.',
    'Membantu kelancaran proses aktivasi rekening PIP Peserta Didik penerima.',
    'Memastikan dana PIP diterima oleh penerima sesuai besaran dana.',
    'Menyampaikan informasi SK Pemberian, SK Nominasi, dan KIP Digital kepada peserta didik/wali.',
    'Melakukan pemantauan rutin dan konfirmasi aktivasi/pencairan melalui aplikasi SIPINTAR.'
  ]
};

export const DEFAULT_PROFIL_SEKOLAH = {
  id: 'default',
  namaSekolah: 'SMP NEGERI 1 GONDANG',
  nomenklatur: 'SMPN 1 GONDANG',
  pemerintahKab: 'PEMERINTAH KABUPATEN MOJOKERTO',
  dinas: 'DINAS PENDIDIKAN',
  npsn: '20502646',
  nss: '',
  nis: '',
  sekolahId: '',
  alamat: 'Jalan Raya Karangkuten, Kec. Gondang, Kab. Mojokerto',
  telepon: '',
  email: '',
  facebook: '',
  website: '',
  kotaSurat: 'Mojokerto',
  tahunPelajaran: '2026/2027',
  kepalaSekolah: "SUBA'I, S.Pd.",
  nipKepalaSekolah: 'NIP.19681207 199703 1 003',
  jabatanKepala: 'Plt. Kepala SMPN 1 Gondang Kabupaten Mojokerto',
  jabatanSingkat: 'Plt. Kepala SMPN 1 Gondang',
  pangkatKepala: 'Pembina Utama Muda / IV c',
  noKtpKepala: '-',
  kepalaDefinitif: '',
  nipDefinitif: '',
  noSuratKet: 'Nomor : 420/___/416-101.47/2026',
  tglSuratKet: 'Mojokerto, ____ ______ 2026',
  noSuratPemberitahuan: 'Nomor : 420/___/416-101.47/2026',
  tglSuratPemberitahuan: 'Mojokerto, ____ ______ 2026',
  noSuratNom: 'NOMOR : 420/___/416-101.47/2026',
  tglSuratNom: 'Mojokerto, ____ ______ 2026',
  noSuratTimPip: 'Nomor : 800/___/416-101.47/2026',
  tglSuratTimPip: '',
  namaBankUker: 'BRI UNIT GONDANG',
  petugasPenyerahan: 'Tim Pengelola PIP Sekolah',
  waPetugasIlyas: '628315882350',
  waPetugasAuliya: '',
  waPetugasRika: '',
  gasWebhookUrl: '',
  gasToken: 'PIP-SMPN1-2026',
  operatorPin: DEFAULT_ADMIN_PIN,
  logoKabDataUrl: '',
  logoSekolahDataUrl: '',
  stempelTtdDataUrl: '',
  waTimList: [
    { id: 'wa-admin', nama: 'Admin PIP', jabatan: 'Ketua Tim PIP', wa: '628315882350' }
  ],
  skTimConfig: { ...DEFAULT_SK_TIM_CONFIG },
  catatanTambahan: 'Laporan dibuat rangkap 2 lengkap foto pencairan, nota pembelian, foto barang, fotokopi KTP Ayah & Ibu (atas-bawah), KK, dan Akta Lahir.',
  stempelAktifDefault: true,
  timPengelola: [
    { no: 1, nama: "SUBA'I, S.Pd.", jabatanDinas: 'Kepala Sekolah', jabatanTim: 'Penanggung Jawab' },
    { no: 2, nama: 'Ilyas, S.Pd.', jabatanDinas: 'Guru', jabatanTim: 'Ketua' }
  ]
};

export const RAW_SEED_DATA = {
  nominasi_46_49: [],
  data_wali: [],
  penerima_2026_55: []
};

export const DEFAULT_AGENDA_PIP = [];
