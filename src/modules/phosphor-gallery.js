/**
 * SIM Sekolah Pro — Navigasi Bawah Multi-Device & Drawer "Lainnya" (gaya 26. SmartEdu One)
 * Tampil rapi di Desktop, Tablet, dan HP serta sinkron 2 arah dengan seluruh menu & sub-tab workspace.
 */
(function (global) {
  'use strict';

  var ALL_DRAWER_MENUS = [
    // Pembelajaran & Perangkat
    { cls: 'ph-book-open-text', label: 'Studio RPP+ / LKPD', cat: 'Pembelajaran & Perangkat', navType: 'ws', ws: 'rpp', sub: 'editor', menuLabel: 'Studio RPP+ & Perangkat Ajar', svg: '<path d="M128,88a32,32,0,0,1,32-32h64a8,8,0,0,1,8,8V192a8,8,0,0,1-8,8H160a32,32,0,0,0-32,32"/><path d="M24,192V64a8,8,0,0,1,8-8H96a32,32,0,0,1,32,32V232a32,32,0,0,0-32-32H32A8,8,0,0,1,24,192Z"/><line x1="160" y1="96" x2="200" y2="96"/><line x1="160" y1="128" x2="200" y2="128"/>' },
    { cls: 'ph-sparkle', label: 'Bank Modul DL (57+)', cat: 'Pembelajaran & Perangkat', navType: 'ws', ws: 'rpp', sub: 'bin', menuLabel: 'Bank Perangkat Semua Mapel', svg: '<path d="M84.27,171.73l-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3a7.92,7.92,0,0,1,0,14.86l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0Z"/>' },
    { cls: 'impor-perangkat', label: 'Impor PDF / Excel', cat: 'Pembelajaran & Perangkat', navType: 'ws', ws: 'rpp', sub: 'impor', menuLabel: 'Impor Perangkat Semua Mapel', svg: '<path d="M128,152V40"/><polyline points="88 80 128 40 168 80"/><path d="M216,152v56a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V152"/>' },
    { cls: 'rpp-cpbank', label: 'Bank CP BSKAP 046', cat: 'Pembelajaran & Perangkat', navType: 'ws', ws: 'rpp', sub: 'cpbank', menuLabel: 'Bank CP BSKAP 046/2025', svg: '<path d="M48,208V48a8,8,0,0,1,8-8H192l24,24V208a8,8,0,0,1-8,8H56A8,8,0,0,1,48,208Z"/><line x1="96" y1="112" x2="160" y2="112"/><line x1="96" y1="152" x2="160" y2="152"/>' },
    { cls: 'ph-jurnal', label: 'Jurnal Mengajar', cat: 'Pembelajaran & Perangkat', navType: 'ws', ws: 'habits_wali', sub: 'jurnal', menuLabel: 'Jurnal Mengajar & Kasus Wali', svg: '<path d="M128,88a32,32,0,0,1,32-32h64a8,8,0,0,1,8,8V192a8,8,0,0,1-8,8H160a32,32,0,0,0-32,32"/><path d="M24,192V64a8,8,0,0,1,8-8H96a32,32,0,0,1,32,32V232a32,32,0,0,0-32-32H32A8,8,0,0,1,24,192Z"/>' },
    { cls: 'ph-graduation-cap', label: 'Waka & Jadwal', cat: 'Pembelajaran & Perangkat', navType: 'ws', ws: 'waka', sub: 'jadwal', menuLabel: 'Waka Akademik & Jadwal', svg: '<polygon points="8 96 128 32 248 96 128 160 8 96"/><polyline points="188 128 188 184 128 216 68 184 68 128"/>' },

    // Asesmen, Nilai & Rapor
    { cls: 'ph-exam', label: 'Buku Nilai KKTP', cat: 'Asesmen, Nilai & Rapor', navType: 'ws', ws: 'gradebook', sub: 'rekap', menuLabel: 'Rekap Nilai KKTP & Katrol', svg: '<path d="M200,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Z"/><line x1="88" y1="96" x2="168" y2="96"/><line x1="88" y1="136" x2="168" y2="136"/><polyline points="88 176 104 192 136 160"/>' },
    { cls: 'grade-katrol', label: 'Katrol & Nilai Harian', cat: 'Asesmen, Nilai & Rapor', navType: 'ws', ws: 'gradebook', sub: 'katrol', menuLabel: 'Katrol Nilai 5 Metode', svg: '<line x1="40" y1="128" x2="216" y2="128"/><line x1="40" y1="64" x2="216" y2="64"/><line x1="40" y1="192" x2="216" y2="192"/><circle cx="104" cy="64" r="16"/><circle cx="168" cy="128" r="16"/><circle cx="88" cy="192" r="16"/>' },
    { cls: 'ph-camera', label: 'Scanner LJK OMR', cat: 'Asesmen, Nilai & Rapor', navType: 'ws', ws: 'gradebook', sub: 'omr', menuLabel: 'Scanner LJK OMR Kamera & KR-20', svg: '<path d="M208,208H48a16,16,0,0,1-16-16V80A16,16,0,0,1,48,64H80L96,40h64l16,24h32a16,16,0,0,1,16,16V192A16,16,0,0,1,208,208Z"/><circle cx="128" cy="132" r="36"/>' },
    { cls: 'bank-soal', label: 'Bank Soal HOTS', cat: 'Asesmen, Nilai & Rapor', navType: 'ws', ws: 'questionbank', sub: 'main', menuLabel: 'Bank Soal HOTS & CBT', svg: '<circle cx="128" cy="128" r="96"/><path d="M96,96a32,32,0,0,1,64,0c0,24-32,32-32,48"/><circle cx="128" cy="180" r="8" fill="currentColor" stroke="none"/>' },
    { cls: 'ujian-cbt', label: 'Portal Ujian CBT', cat: 'Asesmen, Nilai & Rapor', navType: 'page', href: 'ujian.html', menuLabel: 'Portal Ujian Online CBT', svg: '<rect x="32" y="48" width="192" height="144" rx="16"/><line x1="160" y1="224" x2="96" y2="224"/><line x1="128" y1="192" x2="128" y2="224"/>' },
    { cls: 'ph-printer', label: 'Label & Rapor Wali', cat: 'Asesmen, Nilai & Rapor', navType: 'ws', ws: 'habits_wali', sub: 'labelrapor', menuLabel: 'Label & Tanda Terima Rapor', svg: '<polyline points="64 80 64 40 192 40 192 80"/><rect x="64" y="152" width="128" height="64"/><path d="M64,176H24V96a16,16,0,0,1,16-16H216a16,16,0,0,1,16,16v80H192"/>' },

    // Kesiswaan, GTK & Operasional
    { cls: 'ph-users-three', label: 'Siswa & Buku Induk', cat: 'Kesiswaan, GTK & TU', navType: 'ws', ws: 'students', sub: 'main', menuLabel: 'Daftar Siswa & Buku Induk', svg: '<circle cx="128" cy="140" r="36"/><path d="M72,216a64,64,0,0,1,112,0"/><circle cx="64" cy="96" r="24"/><circle cx="192" cy="96" r="24"/>' },
    { cls: 'ph-calendar-check', label: 'Presensi QR & Kiosk', cat: 'Kesiswaan, GTK & TU', navType: 'ws', ws: 'attendance', sub: 'daily', menuLabel: 'Presensi QR & Matriks 1-31', svg: '<rect x="40" y="40" width="176" height="176" rx="8"/><line x1="176" y1="24" x2="176" y2="56"/><line x1="80" y1="24" x2="80" y2="56"/><line x1="40" y1="88" x2="216" y2="88"/><polyline points="92 152 116 176 164 128"/>' },
    { cls: 'habits-7', label: '7 Kebiasaan & TATIB', cat: 'Kesiswaan, GTK & TU', navType: 'ws', ws: 'habits_wali', sub: 'habits', menuLabel: '7 Kebiasaan & E-Poin TATIB', svg: '<path d="M128,216V120"/><path d="M128,120C128,72,176,48,216,56,216,104,176,128,128,120Z"/><path d="M128,152C128,104,80,80,40,88,40,136,80,160,128,152Z"/>' },
    { cls: 'tu-gtk', label: 'GTK & Sarpras', cat: 'Kesiswaan, GTK & TU', navType: 'ws', ws: 'tu_ops', sub: 'gtk', menuLabel: 'Data GTK, Wali & Sarpras', svg: '<rect x="32" y="72" width="192" height="144" rx="8"/><path d="M168,72V56a16,16,0,0,0-16-16H104A16,16,0,0,0,88,56V72"/>' },
    { cls: 'ph-envelope-open', label: 'E-Disposisi & Surat', cat: 'Kesiswaan, GTK & TU', navType: 'ws', ws: 'tu_ops', sub: 'surat', menuLabel: 'Surat Resmi & E-Disposisi TU', svg: '<path d="M224,96V200a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V96L128,32Z"/><polyline points="224 96 145.45 152 110.55 152 32 96"/>' },
    { cls: 'ph-wallet', label: 'Keuangan Kas BOS', cat: 'Kesiswaan, GTK & TU', navType: 'ws', ws: 'tu_ops', sub: 'bos', menuLabel: 'Keuangan Kas BOS & Kuitansi', svg: '<path d="M40,64V184a16,16,0,0,0,16,16H216a8,8,0,0,0,8-8V88a8,8,0,0,0-8-8H56A16,16,0,0,1,40,64h0A16,16,0,0,1,56,48H192"/><circle cx="180" cy="140" r="12"/>' },

    // Tata Kelola, Cloud & Sistem
    { cls: 'ph-house', label: 'Beranda Utama', cat: 'Tata Kelola, Cloud & Portal', navType: 'anchor', href: '#beranda', menuLabel: 'Beranda Utama', svg: '<path d="M152,208V160a8,8,0,0,0-8-8H112a8,8,0,0,0-8,8v48a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V115.54a8,8,0,0,1,2.62-5.92l80-75.54a8,8,0,0,1,10.77,0l80,75.54a8,8,0,0,1,2.62,5.92V208a8,8,0,0,1-8,8H160A8,8,0,0,1,152,208Z"/>' },
    { cls: 'ph-chart-bar', label: 'Eksekutif & 8 SNP', cat: 'Tata Kelola, Cloud & Portal', navType: 'ws', ws: 'governance', sub: 'exec', menuLabel: 'Dasbor Eksekutif & 8 SNP', svg: '<polyline points="224 208 32 208 32 48"/><rect x="64" y="128" width="32" height="80"/><rect x="112" y="88" width="32" height="120"/><rect x="160" y="56" width="32" height="152"/>' },
    { cls: 'ph-cloud-arrow-up', label: 'Cloud GAS Auto-Sync', cat: 'Tata Kelola, Cloud & Portal', navType: 'ws', ws: 'governance', sub: 'cloud', menuLabel: 'Cloud GAS & Sinkron Otomatis', svg: '<path d="M80,128a80,80,0,1,1,144,48"/><path d="M80,128A48,48,0,1,0,80,208h24"/><polyline points="120 152 152 120 184 152"/><line x1="152" y1="208" x2="152" y2="120"/>' },
    { cls: 'ph-qr-code', label: 'Cek Keaslian QR', cat: 'Tata Kelola, Cloud & Portal', navType: 'page', href: 'cek.html', menuLabel: 'Verifikasi QR Publik', svg: '<rect x="48" y="48" width="64" height="64" rx="8"/><rect x="48" y="144" width="64" height="64" rx="8"/><rect x="144" y="48" width="64" height="64" rx="8"/><line x1="144" y1="144" x2="208" y2="144"/><line x1="144" y1="208" x2="208" y2="208"/>' },
    { cls: 'ph-shield-check', label: 'Pusat 5 Portal PIN', cat: 'Tata Kelola, Cloud & Portal', navType: 'anchor', href: '#portal-akses', menuLabel: 'Pusat Akses 5 Portal PIN', svg: '<path d="M216,112V56a8,8,0,0,0-8-8H48a8,8,0,0,0-8,8v56c0,96,88,120,88,120S216,208,216,112Z"/><polyline points="88 136 112 160 168 104"/>' },
    { cls: 'ph-guide', label: 'Petunjuk Peran', cat: 'Tata Kelola, Cloud & Portal', navType: 'ws', ws: 'guide', sub: 'main', menuLabel: 'Panduan & Alur Kerja per Peran', svg: '<circle cx="128" cy="128" r="96"/><path d="M96,96a32,32,0,0,1,64,0c0,24-32,32-32,48"/><circle cx="128" cy="180" r="8" fill="currentColor" stroke="none"/>' },
    { cls: 'ph-ortu', label: 'Portal Siswa & Ortu', cat: 'Tata Kelola, Cloud & Portal', navType: 'ws', ws: 'governance', sub: 'ortu', menuLabel: 'Laporan Nilai & Izin Siswa', svg: '<circle cx="128" cy="128" r="92"/><path d="M88,156a44,44,0,0,0,80,0"/><circle cx="98" cy="108" r="8" fill="currentColor" stroke="none"/><circle cx="158" cy="108" r="8" fill="currentColor" stroke="none"/>' },
    { cls: 'ph-announce', label: 'Pengumuman Sekolah', cat: 'Tata Kelola, Cloud & Portal', navType: 'ws', ws: 'governance', sub: 'pengumuman', menuLabel: 'Papan Pengumuman Sekolah', svg: '<path d="M40,112L200,56V200L40,144Z"/><path d="M120,172a28,28,0,0,1-56,0"/>' },
    { cls: 'katalog-50', label: 'Katalog 50 Menu', cat: 'Tata Kelola, Cloud & Portal', navType: 'anchor', href: '#semua-menu', menuLabel: 'Katalog Lengkap 50 Menu', svg: '<circle cx="116" cy="116" r="84"/><line x1="175.4" y1="175.4" x2="224" y2="224"/>' },
    { cls: 'toolkit-wheel', label: 'Alat Kelas (Wheel/Timer)', cat: 'Tata Kelola, Cloud & Portal', navType: 'ws', ws: 'toolkit', sub: 'wheel', menuLabel: 'Alat Kelas Interaktif', svg: '<polygon points="136 24 56 144 128 144 112 232 200 112 128 112 136 24"/>' },
    { cls: 'ph-gear-six', label: 'Pengaturan Sekolah', cat: 'Tata Kelola, Cloud & Portal', navType: 'school', menuLabel: 'Identitas, Kop & Logo Sekolah', svg: '<circle cx="128" cy="128" r="40"/><path d="M130.05,206.11c-1.34,0-2.69,0-4,0L94,224,63.39,206.31l.3-36.79a76.7,76.7,0,0,1-4.1-7.09L27.85,144l-.14-35.35,31.69-18.3a76.7,76.7,0,0,1,4.1-7.09L63.2,46.47,93.81,28.78,126,47.89c1.34,0,2.69,0,4,0L162,30l30.61,17.69-.3,36.79a76.7,76.7,0,0,1,4.1,7.09L228.15,110l.14,35.35-31.69,18.3a76.7,76.7,0,0,1-4.1,7.09l.3,36.79L162.19,225.22Z"/>' }
  ];

  // 4 tombol utama dock + Lainnya (identik 26. SmartEdu One: Beranda, Jurnal, Nilai, Scan LJK, Lainnya)
  var DOCK_PRIMARY_SLOTS = [
    {
      cls: 'ph-house',
      label: 'Beranda',
      navType: 'anchor',
      href: '#beranda',
      menuLabel: 'Beranda Utama',
      svg: '<circle cx="128" cy="144" r="88" stroke-dasharray="390 180" stroke-dashoffset="-45"/><line x1="128" y1="144" x2="174" y2="98"/><circle cx="128" cy="144" r="10" fill="currentColor" stroke="none"/>'
    },
    {
      cls: 'ph-jurnal',
      label: 'Jurnal',
      navType: 'ws',
      ws: 'habits_wali',
      sub: 'jurnal',
      menuLabel: 'Jurnal Mengajar & Perangkat Ajar',
      svg: ALL_DRAWER_MENUS[0].svg
    },
    {
      cls: 'ph-exam',
      label: 'Nilai',
      navType: 'ws',
      ws: 'gradebook',
      sub: 'rekap',
      menuLabel: 'Buku Nilai KKTP & Katrol',
      svg: ALL_DRAWER_MENUS[6].svg
    },
    {
      cls: 'ph-camera',
      label: 'Scan LJK',
      navType: 'ws',
      ws: 'gradebook',
      sub: 'omr',
      menuLabel: 'Scanner LJK OMR Kamera & KR-20',
      svg: ALL_DRAWER_MENUS[8].svg
    }
  ];

  var GRID_MORE_SVG = '<rect x="44" y="44" width="68" height="68" rx="12"/><rect x="144" y="44" width="68" height="68" rx="12"/><rect x="44" y="144" width="68" height="68" rx="12"/><rect x="144" y="144" width="68" height="68" rx="12"/>';

  var controllers = [];
  var currentActiveCls = 'ph-house';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function svgTag(svgPath, size) {
    var sz = size || 22;
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + svgPath + '</svg>';
  }

  function getItem(cls) {
    for (var i = 0; i < ALL_DRAWER_MENUS.length; i++) {
      if (ALL_DRAWER_MENUS[i].cls === cls) return ALL_DRAWER_MENUS[i];
    }
    return ALL_DRAWER_MENUS[18];
  }

  function resolveIconForNav(wsId, subTab, anchorHref) {
    if (anchorHref === '#beranda') return 'ph-house';
    if (anchorHref === '#portal-akses') return 'ph-shield-check';
    if (anchorHref === '#statistik') return 'ph-chart-bar';
    if (anchorHref === '#agenda') return 'ph-calendar-check';
    if (anchorHref === '#semua-menu' || anchorHref === '#ikon-phosphor') return 'katalog-50';
    if (!wsId) return null;
    if (wsId === 'rpp') {
      if (subTab === 'impor') return 'impor-perangkat';
      if (subTab === 'bin') return 'ph-sparkle';
      if (subTab === 'cpbank') return 'rpp-cpbank';
      return 'ph-book-open-text';
    }
    if (wsId === 'students') return 'ph-users-three';
    if (wsId === 'attendance') return 'ph-calendar-check';
    if (wsId === 'gradebook') {
      if (subTab === 'omr') return 'ph-camera';
      if (subTab === 'katrol') return 'grade-katrol';
      return 'ph-exam';
    }
    if (wsId === 'questionbank') return 'bank-soal';
    if (wsId === 'habits_wali') {
      if (subTab === 'jurnal') return 'ph-jurnal';
      if (subTab === 'habits' || subTab === 'bk') return 'habits-7';
      return 'ph-printer';
    }
    if (wsId === 'waka') return 'ph-graduation-cap';
    if (wsId === 'tu_ops') {
      if (subTab === 'bos') return 'ph-wallet';
      if (subTab === 'gtk' || subTab === 'sarpras') return 'tu-gtk';
      return 'ph-envelope-open';
    }
    if (wsId === 'toolkit') return 'toolkit-wheel';
    if (wsId === 'guide') return 'ph-guide';
    if (wsId === 'governance') {
      if (subTab === 'cloud') return 'ph-cloud-arrow-up';
      if (subTab === 'ortu') return 'ph-ortu';
      if (subTab === 'pengumuman') return 'ph-announce';
      return 'ph-chart-bar';
    }
    return 'ph-house';
  }

  function isAllowedMenuItem(it) {
    if (!it) return true;
    var S = global.SimStore;
    if (!S || typeof S.canAccessWorkspace !== 'function') return true;
    var role = S.getActiveRole();
    var enforced = typeof S.isAuthorityEnforced === 'function' ? S.isAuthorityEnforced() : false;
    if (!enforced && role === 'GURU') return true;
    if (it.navType === 'school') return S.canRole('manageSchoolIdentity');
    if (it.navType === 'ws') return S.canAccessWorkspace(it.ws, it.sub, role);
    if (role === 'SISWA_ORTU') {
      return it.cls === 'ph-house' || it.cls === 'ujian-cbt' || it.cls === 'ph-qr-code' || it.cls === 'ph-shield-check';
    }
    return true;
  }

  function activeDockSlotsForRole() {
    var S = global.SimStore;
    var role = S && typeof S.getActiveRole === 'function' ? S.getActiveRole() : 'GURU';
    if (role === 'SISWA_ORTU') {
      return [
        DOCK_PRIMARY_SLOTS[0],
        getItem('ph-ortu'),
        getItem('ph-announce'),
        getItem('ph-guide')
      ];
    }
    return DOCK_PRIMARY_SLOTS;
  }

  function isDockSlotActive(slotCls, activeCls) {
    return slotCls === activeCls;
  }

  function isAnyPrimaryActive(activeCls) {
    var slots = activeDockSlotsForRole();
    for (var i = 0; i < slots.length; i++) {
      if (isDockSlotActive(slots[i].cls, activeCls)) return true;
    }
    return false;
  }

  function runNavigation(item, opts) {
    if (!item) return;
    if (opts && opts.navigateOnClick === false) return;
    if (opts && typeof opts.onNavigate === 'function') {
      opts.onNavigate(item);
      return;
    }
    if (typeof global.SimNavigateByTarget === 'function') {
      global.SimNavigateByTarget(item);
      return;
    }
    if (item.navType === 'ws' && typeof global.SimOpenWorkspace === 'function') {
      global.SimOpenWorkspace(item.ws, item.sub || null, true);
    } else if (item.navType === 'anchor' && item.href && global.document) {
      var target = global.document.querySelector(item.href);
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function getDrawerHost() {
    if (!global.document) return null;
    return global.document.getElementById('modal-root') || global.document.body;
  }

  function closeDrawer() {
    var root = getDrawerHost();
    if (!root) return;
    var existing = root.querySelector('[data-ph-drawer-back]');
    if (existing && existing.remove) existing.remove();
    else if (root.id === 'modal-root') root.innerHTML = '';
  }

  function openDrawer(opts) {
    opts = opts || {};
    var root = getDrawerHost();
    if (!root) return;
    closeDrawer();

    var catOrder = ['Pembelajaran & Perangkat', 'Asesmen, Nilai & Rapor', 'Kesiswaan, GTK & TU', 'Tata Kelola, Cloud & Portal'];
    var byCat = {};
    ALL_DRAWER_MENUS.forEach(function (it) {
      var c = it.cat || 'Lainnya';
      (byCat[c] = byCat[c] || []).push(it);
    });

    var totalVisible = 0;
    var groupsHtml = catOrder.map(function (cat) {
      var list = (byCat[cat] || []).filter(isAllowedMenuItem);
      if (!list.length) return '';
      totalVisible += list.length;
      return '<div class="ph-drawer-grp">' +
        '<div class="ph-drawer-grp-lbl">' + esc(cat) + '</div>' +
        '<div class="ph-drawer-grid">' +
        list.map(function (it) {
          var on = it.cls === currentActiveCls;
          return '<button type="button" class="ph-drawer-item' + (on ? ' is-active' : '') + '" data-ph-icon="' + esc(it.cls) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(it.menuLabel || it.label) + '">' +
            svgTag(it.svg, 18) +
            '<span>' + esc(it.label) + '</span>' +
            '</button>';
        }).join('') +
        '</div></div>';
    }).join('');

    var wrap = global.document.createElement('div');
    wrap.className = 'ph-drawer-back';
    wrap.setAttribute('data-ph-drawer-back', '1');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Semua Menu Aplikasi');
    wrap.innerHTML =
      '<div class="ph-drawer-sheet">' +
      '<div class="ph-drawer-head">' +
      '<div><strong>Semua Menu Aplikasi SIM Sekolah Pro</strong><span class="ph-drawer-count">' + totalVisible + ' menu</span></div>' +
      '<button type="button" class="ph-drawer-close" data-ph-drawer-close aria-label="Tutup">&times;</button>' +
      '</div>' +
      '<div class="ph-drawer-body">' + groupsHtml + '</div>' +
      '</div>';

    root.appendChild(wrap);
    if (global.document && global.document.addEventListener) {
      var onEsc = function (ev) {
        if (ev && ev.key === 'Escape') {
          closeDrawer();
          global.document.removeEventListener('keydown', onEsc);
        }
      };
      global.document.addEventListener('keydown', onEsc);
    }

    var closeBtn = wrap.querySelector('[data-ph-drawer-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    wrap.addEventListener('click', function (ev) {
      if (ev.target === wrap) { closeDrawer(); return; }
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-ph-icon]') : null;
      if (!btn) {
        var node = ev.target;
        while (node && node !== wrap) {
          if (node.getAttribute && node.getAttribute('data-ph-icon')) { btn = node; break; }
          node = node.parentNode;
        }
      }
      if (!btn) return;
      var cls = btn.getAttribute('data-ph-icon');
      closeDrawer();
      syncActive(cls);
      runNavigation(getItem(cls), opts);
    });
  }

  function render(container, opts) {
    if (!container) return;
    opts = opts || {};
    var activeCls = opts.initialIcon || 'ph-house';
    if (opts.syncWithCurrent) activeCls = currentActiveCls || activeCls;
    else currentActiveCls = activeCls;
    var variant = opts.variant === 'fixed' ? 'fixed' : 'inline';

    function drawDock() {
      var slots = activeDockSlotsForRole();
      var moreOn = !isAnyPrimaryActive(activeCls);
      var dockButtonsHtml = slots.map(function (slot) {
        var on = isDockSlotActive(slot.cls, activeCls);
        return '<button type="button" class="ph-dock-btn' + (on ? ' is-active' : '') + '" data-ph-dock="' + esc(slot.cls) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(slot.menuLabel || slot.label) + '">' +
          svgTag(slot.svg, 21) +
          '<span>' + esc(slot.label) + '</span>' +
          '</button>';
      }).join('') +
      '<button type="button" class="ph-dock-btn' + (moreOn ? ' is-active' : '') + '" data-ph-more="1" aria-haspopup="dialog" aria-pressed="' + (moreOn ? 'true' : 'false') + '" title="Buka semua menu aplikasi">' +
        svgTag(GRID_MORE_SVG, 21) +
        '<span>Lainnya</span>' +
      '</button>';

      if (variant === 'fixed') {
        container.innerHTML =
          '<nav class="ph-dock-fixed" aria-label="Navigasi bawah aplikasi">' +
          '<div class="ph-dock-inner">' + dockButtonsHtml + '</div>' +
          '</nav>';
      } else {
        container.innerHTML =
          '<div class="ph-panel ph-dock-card">' +
          '<nav class="ph-dock-inline" aria-label="Navigasi cepat menu">' +
          '<div class="ph-dock-inner">' + dockButtonsHtml + '</div>' +
          '</nav>' +
          '</div>';
      }
    }

    function setActiveSilent(nextCls) {
      if (!nextCls) return;
      activeCls = nextCls;
      currentActiveCls = nextCls;
      drawDock();
    }

    if (!container.__phDockBound) {
      container.__phDockBound = true;
      container.addEventListener('click', function (ev) {
        var moreBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ph-more]') : null;
        if (!moreBtn) {
          var n2 = ev.target;
          while (n2 && n2 !== container) {
            if (n2.getAttribute && n2.getAttribute('data-ph-more')) { moreBtn = n2; break; }
            n2 = n2.parentNode;
          }
        }
        if (moreBtn) {
          openDrawer(container.__phOpts || opts);
          return;
        }
        var dockBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ph-dock]') : null;
        if (!dockBtn) {
          var n1 = ev.target;
          while (n1 && n1 !== container) {
            if (n1.getAttribute && n1.getAttribute('data-ph-dock')) { dockBtn = n1; break; }
            n1 = n1.parentNode;
          }
        }
        if (!dockBtn) return;
        var slotCls = dockBtn.getAttribute('data-ph-dock');
        var slotObj = null;
        var slots = activeDockSlotsForRole();
        for (var i = 0; i < slots.length; i++) {
          if (slots[i].cls === slotCls) { slotObj = slots[i]; break; }
        }
        setActiveSilent(slotCls);
        syncActive(slotCls, container);
        if (slotObj) runNavigation(slotObj, container.__phOpts || opts);
      });
    }
    container.__phOpts = opts;

    drawDock();

    var ctrl = { container: container, setActiveSilent: setActiveSilent, redraw: drawDock };
    controllers = controllers.filter(function (c) {
      return c && c.container && c.container !== container && c.container.isConnected !== false;
    });
    controllers.push(ctrl);
    return ctrl;
  }

  function syncActive(cls, skipContainer) {
    if (!cls) return;
    currentActiveCls = cls;
    controllers = controllers.filter(function (c) { return c && c.container && c.container.isConnected !== false; });
    for (var i = 0; i < controllers.length; i++) {
      if (skipContainer && controllers[i].container === skipContainer) continue;
      controllers[i].setActiveSilent(cls);
    }
  }

  function refreshForRole() {
    controllers = controllers.filter(function (c) { return c && c.container && c.container.isConnected !== false; });
    for (var i = 0; i < controllers.length; i++) {
      if (typeof controllers[i].redraw === 'function') controllers[i].redraw();
    }
  }

  global.SimPhosphorGallery = {
    ICONS: ALL_DRAWER_MENUS,
    DOCK_ITEMS: DOCK_PRIMARY_SLOTS,
    render: render,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    syncActive: syncActive,
    refreshForRole: refreshForRole,
    resolveIconForNav: resolveIconForNav,
    getActiveIcon: function () { return currentActiveCls; }
  };
})(window);
