/**
 * 26. SmartEdu_Claude-Antigravity — Main Application Controller & Router
 * Menggabungkan:
 *  - Autentikasi Multi-Peran (Username/Password, PIN Cepat LJK, Portal CBT Siswa, Mode Offline LJK)
 *  - Navigasi Pintar Multi-Device (Sidebar Desktop + Bottom Bar 4 Menu & Drawer "Lainnya" di HP)
 *  - Sinkronisasi Offline-First & Pengaturan URL Google Apps Script
 */
(function (global) {
  'use strict';

  var UI = global.SEUi;
  var API = global.SEApi;
  var ST = global.SEStorage;
  var LJK = global.LjkModule;
  var SE = global.SmartEduModule;

  var qs = new URLSearchParams(global.location.search || '');
  var hadInviteQs = false;
  if (qs.get('gas')) {
    try { API.setGasUrl(qs.get('gas')); hadInviteQs = true; } catch (e) {}
  }
  if (qs.get('sync') || qs.get('synckey') || qs.get('scope')) {
    try {
      var prevSync = JSON.parse(localStorage.getItem('se26_pro_sync_cfg_v1') || '{}') || {};
      if (qs.get('sync') || qs.get('synckey')) {
        prevSync.syncKey = String(qs.get('sync') || qs.get('synckey')).trim();
        prevSync.autoPull = true;
      }
      if (qs.get('scope')) prevSync.scope = String(qs.get('scope')).trim() || 'simpro_default';
      localStorage.setItem('se26_pro_sync_cfg_v1', JSON.stringify(prevSync));
      hadInviteQs = true;
    } catch (e) {}
  }
  if (hadInviteQs && global.history && typeof global.history.replaceState === 'function' && /^https?:/i.test(global.location.protocol || '')) {
    try {
      ['gas', 'sync', 'synckey', 'scope'].forEach(function (k) { qs.delete(k); });
      var qsNext = qs.toString();
      global.history.replaceState(null, '', global.location.pathname + (qsNext ? ('?' + qsNext) : '') + (global.location.hash || ''));
    } catch (e) {}
  }

  var APP_MODE = global.APP_MODE || (String(qs.get('mode') || '').toLowerCase() === 'siswa' ? 'siswa' : 'staff');
  var APP_PREFILL = global.APP_PREFILL || ((qs.get('u') && qs.get('p')) ? { u: qs.get('u'), p: qs.get('p') } : null);
  var TOK_KEY = APP_MODE === 'siswa' ? 'se26_token_siswa' : 'se26_token_staff';
  var APP_VERSION = '3.10.0';
  var APP_CREDIT = (UI && UI.getCredit) ? UI.getCredit() : ('SmartEdu One × PustakaAjar BIN — Powered by Ilyas Auliya Alqarany @' + new Date().getFullYear());

  var APP = {
    token: null,
    user: null,
    boot: null,
    view: null,
    offlineOnly: false,
    offlineEntry: 'ljk',
    theme: (function () { try { return localStorage.getItem('se26_theme') || 'light'; } catch (e) { return 'light'; } })()
  };

  if (APP.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

  /* Preload app.css teks untuk generator PDF / cetak iframe offline */
  if (!global.__APP_CSS_TEXT && /^https?:/.test(global.location.protocol)) {
    fetch('src/app.css?v=3.10.0').then(function (r) { return r.ok ? r.text() : ''; }).then(function (txt) {
      if (txt) global.__APP_CSS_TEXT = txt;
    }).catch(function () {});
  }
  var loginHeroCtrl = null;

  var NAV = [
    {
      g: 'Utama',
      items: [
        { id: 'dashboard', t: 'Dashboard', i: 'gauge-high' },
        { id: 'pemantauan', t: 'Pemantauan Sekolah', i: 'user-check', roles: ['ADMIN', 'KEPSEK'] },
        { id: 'ljk-kepsek', t: 'Rekap LJK Sekolah', i: 'award', roles: ['ADMIN', 'KEPSEK'] }
      ]
    },
    {
      g: 'Tata Usaha & Persuratan',
      items: [
        { id: 'surat', t: 'Persuratan Resmi & Disposisi', i: 'file-signature', roles: ['ADMIN', 'TAS', 'KEPSEK', 'GURU'] }
      ]
    },
    {
      g: 'Administrasi Guru',
      items: [
        { id: 'journal', t: 'Jurnal & Presensi', i: 'book-open' },
        { id: 'presence', t: 'Rekap Presensi', i: 'calendar-check' },
        { id: 'schedule', t: 'Jadwal Pelajaran', i: 'table-cells' },
        { id: 'grades', t: 'Buku Nilai', i: 'clipboard-check' },
        { id: 'leger', t: 'Rapor & Leger', i: 'award', roles: ['ADMIN', 'GURU', 'KEPSEK'] },
        { id: 'label-rapor', t: 'Cetak Label Rapor', i: 'tags', roles: ['ADMIN', 'GURU', 'KEPSEK'] },
        { id: 'tanda-terima', t: 'Cetak Tanda Terima Rapor', i: 'file-signature', roles: ['ADMIN', 'GURU', 'KEPSEK'] },
        { id: 'plans', t: 'Perangkat Ajar AI', i: 'folder-open' },
        { id: 'plans-bin', t: 'Bank Modul BIN (VII–IX)', i: 'book-open', offline: 1, hideWhenOnline: true },
        { id: 'report', t: 'Laporan Bulanan', i: 'file-lines' }
      ]
    },
    {
      g: 'Master Data & Sistem',
      items: [
        { id: 'school', t: 'Profil Sekolah', i: 'school', roles: ['ADMIN'] },
        { id: 'classes', t: 'Kelas', i: 'chalkboard' },
        { id: 'homerooms', t: 'Data Wali Kelas', i: 'user-tie', roles: ['ADMIN', 'GURU', 'KEPSEK'] },
        { id: 'subjects', t: 'Mata Pelajaran', i: 'book' },
        { id: 'teachers', t: 'Data Guru', i: 'chalkboard-user', roles: ['ADMIN', 'GURU', 'KEPSEK'] },
        { id: 'students', t: 'Siswa & Peserta', i: 'users' },
        { id: 'calendar', t: 'Kalender Akademik', i: 'calendar-days' },
        { id: 'users', t: 'Pengguna', i: 'user-shield', roles: ['ADMIN'] },
        { id: 'backup', t: 'Backup & Pemulihan', i: 'shield-halved', roles: ['ADMIN'] },
        { id: 'settings', t: 'Pengaturan Sistem', i: 'gear', roles: ['ADMIN'] },
        { id: 'logs', t: 'Log Aktivitas', i: 'clock-rotate-left', roles: ['ADMIN'] }
      ]
    },
    {
      g: 'Koreksi LJK (OMR)',
      items: [
        { id: 'ljk-scan', t: 'Pindai & Entri LJK', i: 'camera', offline: 1 },
        { id: 'ljk-kunci', t: 'Kunci, TP & Bank LJK', i: 'key', offline: 1 },
        { id: 'ljk-hasil', t: 'Hasil, Katrol & Ekspor', i: 'clipboard-check', offline: 1 },
        { id: 'ljk-ana', t: 'Analisis & Remedial LJK', i: 'chart-column', offline: 1 },
        { id: 'ljk-atur', t: 'Template, Cetak & Backup', i: 'gear', offline: 1 }
      ]
    },
    {
      g: 'Asesmen & CBT',
      items: [
        { id: 'aigen', t: 'AI Generator Soal', i: 'wand-magic-sparkles' },
        { id: 'bank', t: 'Bank Soal', i: 'database' },
        { id: 'packages', t: 'Paket & Jadwal Ujian', i: 'clipboard-list' },
        { id: 'proctor', t: 'Pengawasan CBT', i: 'tower-broadcast' },
        { id: 'essay', t: 'Koreksi Uraian CBT', i: 'pen-to-square' },
        { id: 'analysis', t: 'Analisis CBT', i: 'chart-column' },
        { id: 'remedial', t: 'Remedial CBT', i: 'life-ring' }
      ]
    }
  ];

  /* Tambahan View Khusus Rekap LJK Sekolah (Admin & Kepala Sekolah) */
  function renderLjkKepsekView(c) {
    c.innerHTML = UI.pageHead('Rekap LJK Seluruh Guru', 'Gabungan hasil koreksi LJK lintas guru dari lembar "Semua Rekap" Google Sheets.') +
      '<div class="empty"><div class="spin"></div>Memuat rekap gabungan...</div>';
    API.call(APP.token, 'ljkKepsekRekap', {}).then(function (r) {
      var rows = (r && r.rows) || [];
      if (!rows.length) {
        c.innerHTML = UI.pageHead('Rekap LJK Seluruh Guru', '') + '<div class="card empty">Belum ada data pada lembar "Semua Rekap". Guru perlu menekan Sinkron Cloud setelah koreksi LJK.</div>';
        return;
      }
      c.innerHTML = UI.pageHead('Rekap LJK Seluruh Guru', 'Total ' + rows.length + ' entri nilai LJK tercatat.') +
        '<div class="card"><div class="tw"><table class="tb"><thead><tr><th>Guru</th><th>Nama Siswa</th><th>Kelas</th><th>Mapel</th><th>Paket</th><th>Nilai</th><th>Ket.</th></tr></thead><tbody>' +
        rows.map(function (x) {
          return '<tr><td>' + UI.esc(x.guru) + '</td><td><b>' + UI.esc(x.nama) + '</b></td><td>' + UI.esc(x.kelas) + '</td><td>' + UI.esc(x.mapel) + '</td><td class="c">' + UI.esc(x.paket) + '</td><td class="c"><b>' + UI.esc(x.nilai) + '</b></td><td>' + UI.esc(x.ket) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }).catch(function (e) { UI.toast(e.message, 'err'); });
  }

  function isItemVisible(item, role, offlineOnly) {
    if (offlineOnly) return !!item.offline;
    if (item.hideWhenOnline) return false;
    if (role === 'KEPSEK') {
      var hideKepsek = { aigen: 1, school: 1, users: 1, backup: 1, settings: 1, logs: 1 };
      if (hideKepsek[item.id] || /^ljk-(?!kepsek$)/.test(item.id)) return false;
      return true;
    }
    if (role === 'TAS') {
      var allowTas = { dashboard: 1, surat: 1, students: 1, classes: 1, calendar: 1, schedule: 1, presence: 1, report: 1 };
      return !!allowTas[item.id];
    }
    if (item.roles && item.roles.indexOf(role) < 0) return false;
    return true;
  }

  function renderLogin() {
    SE.clearView();
    if (loginHeroCtrl && loginHeroCtrl.destroy) { loginHeroCtrl.destroy(); loginHeroCtrl = null; }
    var root = document.getElementById('root');
    var stu = APP_MODE === 'siswa';
    var hasSrv = API.hasServer();
    var gasUrl = API.getGasUrl();

    var loginPhrases = stu
      ? ['Portal Ujian Online (CBT) Aman & Cepat', 'Simpan Jawaban Otomatis Meski Sinyal Terputus', 'Tersedia di HP Android, iPhone, Tablet & Laptop']
      : ['Koreksi LJK OMR Cerdas via Kamera 100% Offline', 'Jurnal Mengajar Harian, Presensi & Buku Nilai Terpadu', 'AI Generator Soal TKA/HOTS & Perangkat Ajar', 'CBT Online Anti-Cheat, Proktor & Analisis Butir'];

    root.innerHTML =
      '<div class="loginwrap">' +
      '<div class="lhero" id="lg-hero" style="padding:0"></div>' +
      '<div style="display:grid;place-items:center;padding:24px 16px;min-width:0">' +
      '<div style="width:100%;max-width:420px;min-width:0">' +
      '<div style="text-align:center;margin-bottom:16px">' +
      '<img src="assets/logo-sekolah.png" alt="Logo" style="display:block;margin:0 auto 10px;height:82px;width:auto;object-fit:contain">' +
      '<div style="font-size:11.5px;font-weight:700;color:var(--p);letter-spacing:.08em">' + (stu ? 'PORTAL UJIAN ONLINE (CBT)' : 'APLIKASI SEKOLAH TERPADU') + '</div>' +
      '<h2 id="lg-sch" class="se-grad-text se-grad-text--surface se-grad-title">SmartEdu One &times; BIN DL</h2>' +
      '<div class="hdr-credit" style="margin-top:3px">' + APP_CREDIT + '</div>' +
      '<div id="lg-srv-st" class="hint">' + (hasSrv ? (navigator.onLine ? 'Terhubung ke Server Google Apps Script' : 'Offline — gunakan Portal BIN / LJK Offline') : 'Belum terhubung ke Server GAS (Portal BIN &amp; LJK Offline siap pakai)') + '</div>' +
      '</div>' +
      '<div class="card">' +
      (stu ? '' : '<div class="tabs"><button class="on" type="button" data-lt="staff">Guru / Admin</button><button type="button" data-lt="pin">PIN LJK</button><button type="button" data-lt="siswa">Peserta CBT</button></div>') +
      '<div id="lg-form-pw">' +
      '<label id="lg-l1">' + (stu ? 'Username Peserta (kartu ujian)' : 'Username / NIP') + '</label><input class="inp" id="lg-u" autocomplete="username">' +
      '<label>Password</label><input class="inp" id="lg-p" type="password" autocomplete="current-password">' +
      '<button class="btn btn-p" id="lg-go" type="button" style="width:100%;margin-top:14px;min-height:42px">' + UI.ico('arrow-right', 16) + ' Masuk</button>' +
      '</div>' +
      '<div id="lg-form-pin" hidden>' +
      '<div id="lg-pin-body"><p class="hint">Memuat daftar guru yang mengaktifkan PIN cepat...</p></div>' +
      '</div>' +
      (stu ? '' : '<div style="border-top:1px solid var(--bd);margin-top:14px;padding-top:12px;display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn btn-g" id="lg-bin-offline" type="button" style="width:100%">' + UI.ico('book-open', 16) + ' Buka Portal Modul BIN (VII–IX) Tanpa Login</button>' +
        '<button class="btn btn-sky" id="lg-offline" type="button" style="width:100%">' + UI.ico('camera', 16) + ' Buka Koreksi LJK Langsung (Offline)</button>' +
        '<div class="row-wrap" style="justify-content:space-between">' +
        '<button class="btn sm" id="lg-gas-btn" type="button">' + UI.ico('cloud-check', 14) + ' ' + (gasUrl ? 'Ubah URL Server GAS' : 'Hubungkan Server GAS') + '</button>' +
        '<button class="btn sm" id="lg-inst-btn" type="button">' + UI.ico('smartphone', 14) + ' Pasang App</button>' +
        '</div></div>') +
      '</div><footer class="lg-ftr">' + APP_CREDIT + '</footer>' +
      (stu ? '' : '<div id="lg-partners" style="width:100%;max-width:460px;margin-top:12px"></div>') +
      '</div></div></div>';

    var mode = stu ? 'siswa' : 'staff';
    if (hasSrv && navigator.onLine) {
      API.call(null, 'publicInfo', {}).then(function (info) {
        if (info && info.school_name) {
          document.getElementById('lg-sch').textContent = info.school_name;
          var lgP = document.getElementById('lg-partners');
          if (lgP && !stu && UI.logoSlider) {
            lgP.innerHTML = UI.logoSlider(null, { compact: true, title: 'Ekosistem & Mitra Pendidikan', school: info });
            UI.hydrateIcons(lgP);
          }
        }
      }).catch(function () {});
    }

    var tabBtns = root.querySelectorAll('.tabs button');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].onclick = function (ev) {
        var b = ev.currentTarget;
        mode = b.dataset.lt;
        for (var j = 0; j < tabBtns.length; j++) tabBtns[j].classList.toggle('on', tabBtns[j] === b);
        var fPw = document.getElementById('lg-form-pw');
        var fPin = document.getElementById('lg-form-pin');
        if (mode === 'pin') {
          fPw.hidden = true; fPin.hidden = false;
          loadPinUsers();
        } else {
          fPw.hidden = false; fPin.hidden = true;
          document.getElementById('lg-l1').textContent = mode === 'staff' ? 'Username / NIP' : 'Username Peserta (kartu ujian)';
        }
      };
    }

    function doLogin() {
      if (!API.hasServer()) return UI.toast('Isi URL Server Google Apps Script terlebih dahulu lewat tombol "Hubungkan Server GAS", atau gunakan Mode Koreksi LJK Offline.', 'err');
      UI.busy(true, 'Memeriksa akun...');
      API.call(null, mode === 'siswa' ? 'studentLogin' : 'login', {
        username: document.getElementById('lg-u').value,
        password: document.getElementById('lg-p').value
      }).then(function (r) {
        APP.token = r.token;
        APP.user = r.user;
        APP.offlineOnly = false;
        SE.state.token = r.token;
        SE.state.user = r.user;
        try { localStorage.setItem(TOK_KEY, r.token); } catch (e) {}
        return startStaffOrStudent();
      }).catch(function (e) {
        UI.toast(e.message, 'err');
      }).then(function () { UI.busy(false); });
    }

    document.getElementById('lg-go').onclick = doLogin;
    document.getElementById('lg-p').onkeydown = function (e) { if (e.key === 'Enter') doLogin(); };

    var binOffBtn = document.getElementById('lg-bin-offline');
    if (binOffBtn) {
      binOffBtn.onclick = function () {
        var schOff = (global.BinDeepLearningModule && global.BinDeepLearningModule.getOfflineIdentity)
          ? global.BinDeepLearningModule.getOfflineIdentity()
          : { school_name: 'SMP NEGERI 1 GONDANG', teacher_name: 'ILYAS, S.Pd.', teacher_nip: '196908052007011026' };
        APP.offlineOnly = true;
        APP.offlineEntry = 'bin';
        APP.token = null;
        APP.user = { id: 'offline', name: schOff.teacher_name || 'ILYAS, S.Pd.', role: 'GURU', nip: schOff.teacher_nip || '' };
        APP.boot = {
          name: schOff.teacher_name || 'ILYAS, S.Pd.',
          nip: schOff.teacher_nip || '196908052007011026',
          role: 'GURU',
          school: schOff
        };
        renderShell();
        go('plans-bin');
      };
    }

    var offBtn = document.getElementById('lg-offline');
    if (offBtn) {
      offBtn.onclick = function () {
        var schOff = (global.BinDeepLearningModule && global.BinDeepLearningModule.getOfflineIdentity)
          ? global.BinDeepLearningModule.getOfflineIdentity()
          : { school_name: 'SMP Negeri 1 Gondang' };
        APP.offlineOnly = true;
        APP.offlineEntry = 'ljk';
        APP.token = null;
        APP.user = { id: 'offline', name: 'Mode Offline LJK', role: 'GURU' };
        APP.boot = { name: 'Mode Offline LJK', role: 'GURU', school: schOff };
        renderShell();
        go('ljk-scan');
      };
    }
    var gasBtn = document.getElementById('lg-gas-btn');
    if (gasBtn) gasBtn.onclick = openGasConfigModal;
    var instBtn = document.getElementById('lg-inst-btn');
    if (instBtn) instBtn.onclick = UI.promptInstall;

    if (stu && APP_PREFILL) {
      document.getElementById('lg-u').value = APP_PREFILL.u;
      document.getElementById('lg-p').value = APP_PREFILL.p;
      APP_PREFILL = null;
      setTimeout(doLogin, 250);
    }
    ensureWaCta(!stu);
    var featureCards = stu
      ? [
          { icon: 'id-card', title: 'Kartu Ujian Resmi', desc: 'Masuk memakai username & password kartu peserta', action: 'login' },
          { icon: 'key', title: 'Token Ruang Pengawas', desc: 'Akses ujian terverifikasi oleh pengawas ruang', action: 'login' },
          { icon: 'cloud-check', title: 'Simpan Jawaban Otomatis', desc: 'Progres aman tersimpan walau sinyal terputus', action: 'login' },
          { icon: 'smartphone', title: 'Multi-Perangkat PWA', desc: 'Nyaman di HP Android, iPhone, Tablet & Laptop', action: 'login' }
        ]
      : [
          { icon: 'camera', title: 'Koreksi LJK OMR Cerdas', desc: 'Scan lembar jawab via kamera/galeri 100% offline', action: 'offline' },
          { icon: 'book-open', title: 'Administrasi Guru Lengkap', desc: 'Jurnal, presensi, jadwal, buku nilai & leger rapor', action: 'login' },
          { icon: 'wand-magic-sparkles', title: 'AI Generator & Perangkat', desc: 'Susun modul ajar & bank soal TKA/HOTS cepat', action: 'login' },
          { icon: 'shield-halved', title: 'CBT & Analisis Psikometri', desc: 'Ujian anti-cheat, proktor & analisis butir soal', action: 'login' }
        ];

    var lgHeroEl = document.getElementById('lg-hero');
    if (lgHeroEl && UI.typingHeroBanner) {
      loginHeroCtrl = UI.typingHeroBanner(lgHeroEl, {
        variant: 'login',
        gradientTitle: true,
        brandImg: 'assets/logo-sekolah.png',
        brandTitle: 'SmartEdu One &times; BIN<span>Platform Sekolah &amp; Modul Deep Learning</span>',
        brandCredit: APP_CREDIT,
        eyebrow: stu ? 'PORTAL PESERTA CBT ONLINE' : 'EKOSISTEM SEKOLAH TERPADU',
        phrases: loginPhrases,
        subtitle: stu
          ? 'Masuk dengan username & password dari Kartu Peserta untuk mengerjakan asesmen CBT secara tertib dan responsif.'
          : 'Satu aplikasi untuk administrasi guru harian, koreksi LJK OMR berbasis kamera, asesmen CBT, hingga laporan sekolah siap cetak.',
        featureCards: featureCards,
        onFeatureClick: function (fc) {
          var targetEl = (fc && fc.action === 'offline') ? document.getElementById('lg-offline') : document.getElementById('lg-u');
          if (!targetEl) return;
          if (targetEl.classList) {
            targetEl.classList.remove('is-pulse');
            void targetEl.offsetWidth;
            targetEl.classList.add('is-pulse');
          }
          try { targetEl.focus({ preventScroll: true }); } catch (e) { try { targetEl.focus(); } catch (e2) {} }
        },
        showPills: false
      });
    }
    var lgPartners = document.getElementById('lg-partners');
    if (lgPartners && !stu && UI.logoSlider) {
      lgPartners.innerHTML = UI.logoSlider(null, { compact: true, title: 'Ekosistem & Mitra Pendidikan' });
      UI.hydrateIcons(lgPartners);
    }
  }

  function ensureWaCta(visible) {
    if (!UI.mountWhatsAppCta) return;
    UI.mountWhatsAppCta({
      phone: '08315882350',
      displayPhone: '0831-5882-350',
      visible: visible !== false && APP_MODE !== 'siswa',
      getContext: function () {
        if (!APP.user) return '';
        var sch = (APP.boot && APP.boot.school && APP.boot.school.school_name) || '';
        return (APP.user.name || '') + (sch ? ' · ' + sch : '');
      }
    });
  }

  function renderHeaderPortalsHtml() {
    var list = UI.PORTALS || [];
    if (!list.length || APP_MODE === 'siswa') return '';
    var inlineHtml = '<div class="hdr-portals-inline">' + list.map(function (p) {
      return '<a class="hdr-portal-pill tone-' + UI.esc(p.tone || 'indigo') + '" href="' + UI.esc(p.url) + '" target="_blank" rel="noopener noreferrer" title="' + UI.esc(p.desc || p.label) + '">' +
        UI.ico(p.icon || 'globe', 13) + '<span>' + UI.esc(p.label) + '</span>' + UI.ico('external-link', 11) + '</a>';
    }).join('') + '</div>';
    var ddHtml = '<div class="hdr-portal-dd">' +
      '<button class="btn sm" id="hdr-portal-btn" type="button" aria-expanded="false" aria-controls="hdr-portal-menu" title="Portal ASN Digital, Info GTK &amp; Rumah Pendidikan">' +
      UI.ico('globe', 14) + '<span class="hdr-portal-lbl">Portal</span></button>' +
      '<div class="hdr-portal-menu hidden" id="hdr-portal-menu" role="menu">' +
      list.map(function (p) {
        return '<a href="' + UI.esc(p.url) + '" target="_blank" rel="noopener noreferrer" role="menuitem"><span>' + UI.ico(p.icon || 'globe', 14) + ' ' + UI.esc(p.label) + '</span>' + UI.ico('external-link', 12) + '</a>';
      }).join('') +
      '</div></div>';
    return '<div class="hdr-portals" id="hdr-portals">' + inlineHtml + ddHtml + '</div>';
  }

  function loadPinUsers() {
    var box = document.getElementById('lg-pin-body');
    if (!box) return;
    if (!API.hasServer()) {
      box.innerHTML = '<p class="hint">Hubungkan URL Server GAS terlebih dahulu untuk masuk memakai PIN guru.</p>';
      return;
    }
    API.call(null, 'ljkPinUsers', {}).then(function (r) {
      var list = (r && r.users) || [];
      if (!list.length) {
        box.innerHTML = '<p class="hint">Belum ada guru yang mengatur PIN Cepat. Silakan masuk lewat tab <b>Guru / Admin</b> dulu, lalu atur PIN di profil Anda.</p>';
        return;
      }
      box.innerHTML = '<label>Pilih Nama Guru</label><select class="inp" id="lg-pin-id">' +
        list.map(function (u) { return '<option value="' + u.id + '">' + UI.esc(u.name) + '</option>'; }).join('') +
        '</select><label>PIN Cepat (6-8 angka)</label><input class="inp" id="lg-pin-val" type="password" inputmode="numeric" autocomplete="current-password">' +
        '<button class="btn btn-p" id="lg-pin-go" type="button" style="width:100%;margin-top:14px;min-height:42px">Masuk dengan PIN</button>';
      document.getElementById('lg-pin-go').onclick = function () {
        UI.busy(true, 'Memeriksa PIN...');
        API.call(null, 'ljkPinLogin', {
          teacher_id: document.getElementById('lg-pin-id').value,
          pin: document.getElementById('lg-pin-val').value
        }).then(function (res) {
          APP.token = res.token;
          APP.user = res.user;
          APP.offlineOnly = false;
          SE.state.token = res.token;
          SE.state.user = res.user;
          try { localStorage.setItem(TOK_KEY, res.token); } catch (e) {}
          return startStaffOrStudent();
        }).catch(function (e) { UI.toast(e.message, 'err'); }).then(function () { UI.busy(false); });
      };
    }).catch(function (e) {
      box.innerHTML = '<p class="hint">' + UI.esc(e.message) + '</p>';
    });
  }

  function openGasConfigModal() {
    UI.modal({
      title: 'Koneksi Server Google Apps Script',
      body: '<p class="hint">Tempel alamat Web App Google Apps Script berakhiran <code>/exec</code> (hasil Deploy dengan akses <b>Anyone</b>). Kosongkan jika ingin memutus koneksi.</p>' +
        '<label>URL Web App (/exec)</label><input class="inp" id="cfg-gas-url" value="' + UI.esc(API.getGasUrl()) + '" placeholder="https://script.google.com/macros/s/.../exec">',
      okLabel: 'Simpan URL',
      onOk: function () {
        var val = document.getElementById('cfg-gas-url').value.trim();
        API.setGasUrl(val);
        if (global.SEStorage && global.SEStorage.memInvalidate) global.SEStorage.memInvalidate();
        UI.toast(val ? 'URL Server GAS tersimpan.' : 'URL Server GAS dihapus.', 'ok');
        if (APP.token && !APP.offlineOnly && val) {
          SE.refreshBoot().then(function (b) {
            APP.boot = b;
            renderShell();
            if (APP.view) go(APP.view);
          }).catch(function () {});
        } else if (!APP.token && !APP.offlineOnly) {
          renderLogin();
        }
      }
    });
  }

  function startStaffOrStudent() {
    SE.state.token = APP.token;
    return SE.refreshBoot().then(function (b) {
      APP.boot = b;
      APP.user = { id: b.userId || '', name: b.name, role: b.role, nip: b.nip || '' };
      if (b.role && b.role !== 'SISWA' && APP.token) {
        try {
          var gasUrlNow = API.isGasHosted() ? '__HOSTED__' : API.getGasUrl();
          localStorage.setItem('se26_pro_cloud_session_v1', JSON.stringify({
            token: APP.token,
            user: APP.user,
            gasUrl: gasUrlNow,
            signedInAt: new Date().toISOString()
          }));
          var autoCfgNow = JSON.parse(localStorage.getItem('se26_pro_autosync_v1') || '{}') || {};
          if (!autoCfgNow.userExplicitOff) {
            autoCfgNow.enabled = true;
            localStorage.setItem('se26_pro_autosync_v1', JSON.stringify(autoCfgNow));
          }
          if (b.role === 'ADMIN') {
            API.call(APP.token, 'simSyncKeyInfo', { scope: 'simpro_default' }).then(function (kRes) {
              if (kRes && kRes.syncKey) {
                var sCfg = JSON.parse(localStorage.getItem('se26_pro_sync_cfg_v1') || '{}') || {};
                sCfg.syncKey = kRes.syncKey;
                sCfg.scope = kRes.scope || sCfg.scope || 'simpro_default';
                localStorage.setItem('se26_pro_sync_cfg_v1', JSON.stringify(sCfg));
              }
            }).catch(function () {});
          }
        } catch (e) {}
      }
      if (APP_MODE === 'siswa' && b.role !== 'SISWA') {
        logout();
        return;
      }
      if (b.role === 'SISWA') {
        document.title = (b.school.school_name || 'SmartEdu') + ' — CBT';
        if (UI.setWhatsAppVisible) UI.setWhatsAppVisible(false);
        return SE.renderStudentApp();
      }
      renderShell();
      ensureWaCta(true);
      if (b.role !== 'KEPSEK' && b.role !== 'SISWA') {
        LJK.load().then(function () {
          LJK.applyBootDefaults(b);
          LJK.pullFromCloud(false).then(function () { LJK.flushOfflineQueue(); });
        });
      }
      var hashView = (global.location.hash || '').replace(/^#/, '');
      var startView = hashView || (b.role === 'KEPSEK' ? 'pemantauan' : (b.role === 'TAS' ? 'surat' : 'dashboard'));
      if (hashView === 'ljk-manual') {
        return go('ljk-scan').then(function () { LJK.openManual(); });
      }
      return go(startView).then(function () {
        if (navigator.onLine) {
          if (SE.flushOfflineQueue) SE.flushOfflineQueue().then(refreshSyncBadge);
          setTimeout(function () { if (SE.warmOfflineCache) SE.warmOfflineCache(); }, 2500);
        }
        if (SE.refreshAgendaAlerts && startView !== 'dashboard') {
          SE.refreshAgendaAlerts(true);
        }
      });
    });
  }

  function renderShell() {
    var b = APP.boot || { name: 'Pengguna', role: 'GURU', school: { school_name: 'SMP Negeri 1 Gondang' } };
    var role = b.role || 'GURU';
    var userName = b.name || (APP.user && APP.user.name) || 'Pengguna';
    var roleLabel = APP.offlineOnly ? 'Offline' : (role === 'ADMIN' ? 'Admin' : role === 'KEPSEK' ? 'Kepsek' : role === 'TAS' ? 'TAS / TU' : 'Guru');
    var userIcon = (role === 'ADMIN' || role === 'KEPSEK') && !APP.offlineOnly ? 'user-shield' : 'user-check';
    var curP = (b && (b.period || b.school)) || {};
    var actP = (b && (b.active_period || b.school)) || curP;
    var isArch = !!(b && b.is_archive);
    var perLabel = (curP.academic_year || '2026/2027') + ' · ' + (curP.semester || 'Ganjil');
    var perBtnHtml = APP.offlineOnly ? '' : ('<button class="btn sm hdr-per' + (isArch ? ' is-archive' : '') + '" id="hdr-period" type="button" title="' + (isArch ? 'Mode Arsip (Hanya Baca) — Klik untuk ganti periode' : 'Periode Aktif — Klik untuk buka periode lain / ganti semester') + '">' + UI.ico(isArch ? 'box-archive' : 'calendar', 14) + '<span>' + UI.esc(perLabel) + (isArch ? ' (Arsip)' : '') + '</span></button>');
    var archiveBannerHtml = (!APP.offlineOnly && isArch)
      ? '<div id="archive-banner" class="archive-bar"><div>' + UI.ico('box-archive', 15) + ' <span><b>MODE ARSIP (HANYA BACA):</b> Menampilkan data <b>Semester ' + UI.esc(curP.semester || '') + ' · TP ' + UI.esc(curP.academic_year || '') + '</b>. Semua ubah/hapus data dikunci demi keamanan riwayat; cetak/unduh tetap aktif.</span></div><button class="btn sm btn-p" type="button" id="arch-back-active">Kembali ke Periode Aktif (' + UI.esc((actP.semester || '') + ' ' + (actP.academic_year || '')) + ')</button></div>'
      : '';
    var navHtml = NAV.map(function (grp) {
      var vis = grp.items.filter(function (it) { return isItemVisible(it, role, APP.offlineOnly); });
      if (!vis.length) return '';
      return '<div class="grp">' + UI.esc(grp.g) + '</div>' + vis.map(function (it) {
        return '<a data-v="' + it.id + '"><span class="nav-ico">' + UI.ico(it.i, 16) + '</span><span>' + UI.esc(it.t) + '</span></a>';
      }).join('');
    }).join('');

    var bnavItems = APP.offlineOnly
      ? (APP.offlineEntry === 'bin'
        ? [
            { id: 'plans-bin', t: 'Modul BIN', i: 'book-open' },
            { id: 'ljk-scan', t: 'Pindai LJK', i: 'camera' },
            { id: 'ljk-hasil', t: 'Hasil', i: 'clipboard-check' },
            { id: 'ljk-ana', t: 'Analisis', i: 'chart-column' }
          ]
        : [
            { id: 'ljk-scan', t: 'Pindai', i: 'camera' },
            { id: 'ljk-kunci', t: 'Kunci', i: 'key' },
            { id: 'ljk-hasil', t: 'Hasil', i: 'clipboard-check' },
            { id: 'plans-bin', t: 'Modul BIN', i: 'book-open' }
          ])
      : (role === 'KEPSEK'
        ? [
            { id: 'pemantauan', t: 'Pantau', i: 'user-check' },
            { id: 'ljk-kepsek', t: 'LJK', i: 'camera' },
            { id: 'surat', t: 'Surat', i: 'file-signature' },
            { id: 'leger', t: 'Leger', i: 'award' }
          ]
        : (role === 'TAS'
          ? [
              { id: 'dashboard', t: 'Beranda', i: 'gauge-high' },
              { id: 'surat', t: 'Surat', i: 'file-signature' },
              { id: 'students', t: 'Siswa', i: 'users' },
              { id: 'calendar', t: 'Agenda', i: 'calendar-days' }
            ]
          : [
              { id: 'dashboard', t: 'Beranda', i: 'gauge-high' },
              { id: 'journal', t: 'Jurnal', i: 'book-open' },
              { id: 'grades', t: 'Nilai', i: 'clipboard-check' },
              { id: 'ljk-scan', t: 'Scan LJK', i: 'camera' }
            ]));

    if (loginHeroCtrl && loginHeroCtrl.destroy) { loginHeroCtrl.destroy(); loginHeroCtrl = null; }
    var root = document.getElementById('root');
    root.innerHTML =
      '<div class="app-shell">' +
      '<aside id="sb">' +
      '<div class="brand"><div style="display:flex;align-items:center;gap:10px">' +
      '<img src="assets/logo-sekolah.png" alt="Logo" style="height:42px;width:auto;object-fit:contain">' +
      '<div><b>26. SmartEdu One</b><div style="font-size:11px;color:#94a3b8">' + UI.esc(b.school.school_name || 'SMP Negeri 1 Gondang') + '</div></div>' +
      '</div></div>' +
      '<nav>' + navHtml + '</nav>' +
      '</aside>' +
      '<div class="app-main">' +
      '<header class="app-hdr">' +
      '<div class="hdr-left">' +
      '<button class="btn sm mobile-only" id="hdr-menu" type="button" aria-label="Menu">' + UI.ico('bars', 18) + '</button>' +
      '<div class="hdr-title-wrap"><b id="vt" style="font-size:15px">26. SmartEdu One</b><div class="hdr-meta"><span id="sync-badge" class="hint" style="margin:0;font-size:11px"></span><span class="hdr-credit" id="hdr-credit">' + APP_CREDIT + '</span></div></div>' +
      '</div>' +
      '<div class="hdr-tools">' +
      renderHeaderPortalsHtml() +
      perBtnHtml +
      '<span class="hdr-tools-sp" aria-hidden="true"></span>' +
      '<button class="btn sm hidden" id="hdr-install" type="button" title="Pasang Aplikasi">' + UI.ico('smartphone', 15) + ' <span class="desktop-hide-label">Pasang</span></button>' +
      (APP.offlineOnly ? '' : '<button class="btn sm hdr-notif-btn" id="hdr-notif" type="button" title="Pengumuman &amp; Agenda Sekolah">' + UI.ico('bell', 15) + '<span id="hdr-notif-badge" class="hdr-notif-badge hidden">0</span></button>') +
      '<button class="btn sm" id="hdr-refresh" type="button" title="Segarkan Data">' + UI.ico('rotate', 15) + '</button>' +
      '<button class="btn sm" id="hdr-theme" type="button" title="Mode Gelap/Terang">' + UI.ico(APP.theme === 'dark' ? 'sun' : 'moon', 15) + '</button>' +
      '</div>' +
      '<div class="hdr-user-grp">' +
      '<button class="btn sm hdr-user' + (APP.offlineOnly ? ' is-offline' : '') + '" id="hdr-acc" type="button" title="' + UI.esc(userName + ' (' + roleLabel + ') — Klik untuk Akun & PIN') + '">' +
      '<span class="se-avatar-ini">' + UI.esc(UI.computeAvatarInitials ? UI.computeAvatarInitials(userName) : userName.slice(0, 2).toUpperCase()) + '</span>' +
      '<span class="hdr-uname">' + UI.esc(userName) + '</span><span class="hdr-role">' + UI.esc(roleLabel) + '</span></button>' +
      '<button class="btn sm btn-d" id="hdr-out" type="button" title="Keluar">' + UI.ico('right-from-bracket', 15) + '</button>' +
      '</div>' +
      '</header>' +
      '<div class="app-scroll" id="app-scroll">' + archiveBannerHtml + '<main id="content"></main><footer class="app-ftr">' + APP_CREDIT + '</footer></div>' +
      '</div></div>' +
      '<nav id="bnav" aria-label="Navigasi bawah cepat"><div class="bnav-inner">' +
      bnavItems.map(function (x) {
        return '<button type="button" data-v="' + x.id + '">' + UI.ico(x.i, 18) + '<span>' + x.t + '</span></button>';
      }).join('') +
      '<button type="button" id="bnav-more">' + UI.ico('grid', 18) + '<span>Lainnya</span></button>' +
      '</div></nav>';

    if (UI.canInstallPrompt()) document.getElementById('hdr-install').classList.remove('hidden');

    document.getElementById('hdr-menu').onclick = function () { document.getElementById('sb').classList.toggle('open'); };
    document.getElementById('sb').onclick = function (ev) {
      var a = ev.target.closest('a[data-v]');
      if (a) { document.getElementById('sb').classList.remove('open'); go(a.dataset.v); }
    };
    document.getElementById('bnav').onclick = function (ev) {
      var btn = ev.target.closest('button[data-v]');
      if (btn) go(btn.dataset.v);
    };
    document.getElementById('bnav-more').onclick = openMoreDrawer;
    document.getElementById('hdr-install').onclick = UI.promptInstall;
    document.getElementById('hdr-refresh').onclick = function () {
      ST.memInvalidate();
      if (!navigator.onLine) {
        UI.toast('Menampilkan data cache offline...', 'ok');
        go(APP.view || 'dashboard');
        return;
      }
      UI.toast('Menyegarkan data & sinkronisasi...', 'ok');
      var flushP = Promise.all([
        LJK.flushOfflineQueue(),
        SE.flushOfflineQueue ? SE.flushOfflineQueue() : Promise.resolve(0)
      ]);
      flushP.then(function () {
        return SE.clearReadCaches ? SE.clearReadCaches(true) : Promise.resolve();
      }).then(function () {
        if (APP.offlineOnly || !APP.token) return null;
        return SE.refreshBoot().then(function (b) {
          APP.boot = b;
          APP.user = { id: b.userId || '', name: b.name, role: b.role, nip: b.nip || '' };
          if (b.role !== 'KEPSEK' && b.role !== 'SISWA' && LJK.pullFromCloud) {
            LJK.applyBootDefaults(b);
            return LJK.pullFromCloud(false);
          }
        });
      }).catch(function () {}).then(function () {
        refreshSyncBadge();
        if (SE.refreshAgendaAlerts) SE.refreshAgendaAlerts(false);
        go(APP.view || (APP.boot && APP.boot.role === 'KEPSEK' ? 'pemantauan' : 'dashboard'));
      });
    };
    document.getElementById('hdr-theme').onclick = toggleTheme;
    document.getElementById('hdr-acc').onclick = openAccountModal;
    document.getElementById('hdr-out').onclick = function () { logout(); };
    var hdrNotif = document.getElementById('hdr-notif');
    if (hdrNotif) hdrNotif.onclick = function () { if (SE.openAgendaModal) SE.openAgendaModal(); };
    var hdrPer = document.getElementById('hdr-period');
    if (hdrPer) hdrPer.onclick = openPeriodPickerModal;
    var pBtn = document.getElementById('hdr-portal-btn');
    var pMenu = document.getElementById('hdr-portal-menu');
    if (pBtn && pMenu) {
      pBtn.onclick = function (ev) {
        ev.stopPropagation();
        var open = pMenu.classList.contains('hidden');
        pMenu.classList.toggle('hidden', !open);
        pBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      if (!document.__sePortalCloseBound) {
        document.__sePortalCloseBound = true;
        document.addEventListener('click', function (ev) {
          var pm = document.getElementById('hdr-portal-menu');
          var pb = document.getElementById('hdr-portal-btn');
          if (!pm || !pb) return;
          if (!ev.target.closest('#hdr-portals')) {
            pm.classList.add('hidden');
            pb.setAttribute('aria-expanded', 'false');
          }
        });
      }
    }
    var archBack = document.getElementById('arch-back-active');
    if (archBack && APP.boot && APP.boot.active_period) {
      archBack.onclick = function () {
        switchViewedPeriod(APP.boot.active_period.academic_year, APP.boot.active_period.semester);
      };
    }

    refreshSyncBadge();
    LJK.initTourListeners();
  }

  function applySwitchedBoot(b) {
    APP.boot = b;
    APP.user = { id: b.userId || '', name: b.name, role: b.role, nip: b.nip || '' };
    var ljkP = (b.role !== 'KEPSEK' && b.role !== 'SISWA')
      ? LJK.load().then(function () {
          LJK.applyBootDefaults(b);
          if (navigator.onLine) return LJK.pullFromCloud(false);
        })
      : Promise.resolve();
    return ljkP.then(function () {
      renderShell();
      return go(APP.view || (b.role === 'KEPSEK' ? 'pemantauan' : 'dashboard'));
    });
  }

  function switchViewedPeriod(ay, sem) {
    if (!APP.token || APP.offlineOnly) return Promise.resolve();
    if (!APP.boot || !APP.boot.is_archive) {
      if (APP.view === 'grades' && global.__gradeFlush) { try { global.__gradeFlush(); } catch (e) {} }
      if (APP.view === 'ljk-kunci' && LJK.flush) { try { LJK.flush(); } catch (e) {} }
    }
    UI.busy(true, 'Membuka periode ' + sem + ' ' + ay + '…');
    SE.setViewPeriod(ay, sem);
    ST.memInvalidate();
    return SE.refreshBoot().then(function (b) {
      return applySwitchedBoot(b).then(function () {
        UI.toast((b.is_archive ? 'Membuka arsip: ' : 'Kembali ke periode aktif: ') + b.period.semester + ' ' + b.period.academic_year, 'ok');
      });
    }).catch(function (err) {
      UI.toast((err && err.message) || 'Gagal berpindah periode.', 'err');
    }).then(function () {
      UI.busy(false);
    });
  }

  function openPeriodPickerModal() {
    var b = APP.boot || {};
    var cur = b.period || b.school || {};
    var act = b.active_period || b.school || {};
    var list = Array.isArray(b.periods) && b.periods.length
      ? b.periods
      : [{ academic_year: cur.academic_year || '2026/2027', semester: cur.semester || 'Ganjil', is_active: true }];
    var rowsHtml = list.slice().reverse().map(function (p) {
      var isAct = (p.academic_year === act.academic_year && p.semester === act.semester);
      var isCur = (p.academic_year === cur.academic_year && p.semester === cur.semester);
      return '<button type="button" class="per-item' + (isCur ? ' on' : '') + '" data-ay="' + UI.esc(p.academic_year) + '" data-sem="' + UI.esc(p.semester) + '">' +
        '<div><b>Semester ' + UI.esc(p.semester) + ' — TP ' + UI.esc(p.academic_year) + '</b>' +
        '<div class="hint" style="margin:2px 0 0">' + (isAct ? 'Periode aktif sekolah saat ini (bisa tambah &amp; edit)' : 'Arsip periode lalu (Mode Hanya Baca + Cetak/Unduh)') + '</div></div>' +
        '<span class="badge ' + (isAct ? 'b-green' : 'b-amber') + '">' + (isCur ? 'Sedang Dibuka' : (isAct ? 'Aktif' : 'Arsip')) + '</span></button>';
    }).join('');
    var adminBtn = b.role === 'ADMIN'
      ? '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--bd);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="hint" style="margin:0">Ingin memulai semester baru atau kenaikan tahun pelajaran?</span>' +
        '<button type="button" class="btn btn-p sm" id="pk-new-period">' + UI.ico('calendar-plus', 14) + ' Buka Semester / TP Baru</button></div>'
      : '';
    UI.modal({
      title: 'Periode Semester & Tahun Pelajaran (Time-Travel)',
      noFooter: true,
      body: '<p class="hint" style="margin-top:4px">Pilih periode yang ingin dibuka. Periode lama menampilkan data Jurnal, Presensi, Nilai, Leger, Jadwal, Perangkat, CBT, &amp; LJK sesuai periode tersebut (Hanya Baca).</p>' +
        '<div class="per-list">' + rowsHtml + '</div>' + adminBtn,
      onOpen: function (root, close) {
        var btns = root.querySelectorAll('.per-item[data-ay]');
        for (var i = 0; i < btns.length; i++) {
          btns[i].onclick = function () {
            var ay = this.dataset.ay, sem = this.dataset.sem;
            close();
            if (ay === cur.academic_year && sem === cur.semester) return;
            switchViewedPeriod(ay, sem);
          };
        }
        var nb = root.querySelector('#pk-new-period');
        if (nb && SE.openSwitchPeriodModal) {
          nb.onclick = function () {
            close();
            SE.openSwitchPeriodModal(function (newBoot) { applySwitchedBoot(newBoot); });
          };
        }
      }
    });
  }

  function openMoreDrawer() {
    var role = (APP.boot && APP.boot.role) || 'GURU';
    var root = document.getElementById('modal-root');
    var groupsHtml = NAV.map(function (grp) {
      var vis = grp.items.filter(function (it) { return isItemVisible(it, role, APP.offlineOnly); });
      if (!vis.length) return '';
      return '<div style="margin-top:12px"><div style="font-size:11px;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.06em">' + UI.esc(grp.g) + '</div>' +
        '<div class="drawer-grid">' + vis.map(function (it) {
          return '<button class="drawer-item' + (APP.view === it.id ? ' on' : '') + '" type="button" data-v="' + it.id + '">' + UI.ico(it.i, 16) + '<span>' + UI.esc(it.t) + '</span></button>';
        }).join('') + '</div></div>';
    }).join('');

    var portalDrawerHtml = (UI.PORTALS && UI.PORTALS.length && APP_MODE !== 'siswa')
      ? ('<div style="margin-top:14px"><div style="font-size:11px;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.06em">Portal Resmi Pendidikan</div>' +
        '<div class="drawer-grid">' + UI.PORTALS.map(function (p) {
          return '<a class="drawer-item" href="' + UI.esc(p.url) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">' + UI.ico(p.icon || 'globe', 16) + '<span>' + UI.esc(p.label) + '</span></a>';
        }).join('') + '</div></div>')
      : '';

    root.innerHTML =
      '<div class="drawer-back" id="dr-back"><div class="drawer-sheet">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><b>Semua Menu Aplikasi</b><button class="mx" type="button" id="dr-cls">' + UI.ico('xmark', 18) + '</button></div>' +
      groupsHtml + portalDrawerHtml +
      '</div></div>';

    document.getElementById('dr-cls').onclick = function () { root.innerHTML = ''; };
    document.getElementById('dr-back').onclick = function (e) {
      if (e.target.id === 'dr-back') { root.innerHTML = ''; return; }
      var item = e.target.closest('button[data-v]');
      if (item) { root.innerHTML = ''; go(item.dataset.v); }
    };
  }

  function toggleTheme() {
    APP.theme = APP.theme === 'dark' ? 'light' : 'dark';
    if (APP.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('se26_theme', APP.theme); } catch (e) {}
    var btn = document.getElementById('hdr-theme');
    if (btn) btn.innerHTML = UI.ico(APP.theme === 'dark' ? 'sun' : 'moon', 15);
  }

  function openAccountModal() {
    if (APP.offlineOnly) {
      return UI.modal({
        title: 'Mode Offline LJK & Instalasi',
        body: UI.pwaInstallCard() +
          '<div class="card"><h3>Hubungkan ke Server Sekolah (GAS)</h3><p class="hint">Masuk ke akun guru SmartEdu untuk sinkronisasi otomatis ke Google Sheets & Google Drive.</p><button class="btn btn-p" type="button" id="acc-gas">Atur URL Server & Masuk</button></div>',
        noFooter: true,
        onOpen: function (root, close) {
          root.querySelector('#acc-gas').onclick = function () { close(); openGasConfigModal(); };
        }
      });
    }
    var b = APP.boot || {};
    var body = '<div class="card"><b>' + UI.esc(b.name || '') + '</b><div class="hint">Peran: ' + UI.esc(b.role || '') + (b.nip ? ' • NIP ' + UI.esc(b.nip) : '') + '</div></div>' +
      UI.pwaInstallCard() +
      (!API.isGasHosted() ? ('<div class="card"><h3>Koneksi Server Sekolah (GAS)</h3><p class="hint" style="word-break:break-all;margin-bottom:8px">' + UI.esc(API.getGasUrl() || 'Belum diatur') + '</p><button class="btn sm" type="button" id="acc-gas-cfg">' + UI.ico('cloud-check', 14) + ' Ubah URL Server GAS</button></div>') : '') +
      '<div class="card"><h3>Atur PIN Cepat LJK (6–8 Angka)</h3><p class="hint">Memudahkan login cepat di HP saat hanya ingin memindai LJK.</p>' +
      '<div class="row-wrap"><input class="inp" id="acc-pin" type="password" inputmode="numeric" placeholder="PIN 6-8 angka" style="flex:1"><button class="btn btn-p" type="button" id="acc-pin-sv">Simpan PIN</button></div></div>' +
      '<div class="card"><h3>Ganti Password SmartEdu</h3>' +
      '<label>Password lama</label><input class="inp" id="pw0" type="password">' +
      '<label>Password baru (min. 6 karakter)</label><input class="inp" id="pw1" type="password">' +
      '<label>Ulangi password baru</label><input class="inp" id="pw2" type="password">' +
      '<div style="margin-top:10px"><button class="btn" type="button" id="acc-pw-sv">Ubah Password</button></div></div>';

    UI.modal({
      title: 'Akun, PIN LJK & Perangkat',
      body: body,
      noFooter: true,
      onOpen: function (root, close) {
        var gasCfgBtn = root.querySelector('#acc-gas-cfg');
        if (gasCfgBtn) gasCfgBtn.onclick = function () { close(); openGasConfigModal(); };
        root.querySelector('#acc-pin-sv').onclick = function () {
          var pin = root.querySelector('#acc-pin').value.trim();
          API.call(APP.token, 'ljkSetPin', { pin: pin }).then(function () {
            UI.toast('PIN Cepat LJK tersimpan.', 'ok');
            root.querySelector('#acc-pin').value = '';
          }).catch(function (e) { UI.toast(e.message, 'err'); });
        };
        root.querySelector('#acc-pw-sv').onclick = function () {
          var p0 = root.querySelector('#pw0').value, p1 = root.querySelector('#pw1').value, p2 = root.querySelector('#pw2').value;
          if (p1 !== p2) return UI.toast('Konfirmasi password baru tidak sama.', 'err');
          API.call(APP.token, 'changePassword', { old_password: p0, new_password: p1 }).then(function () {
            UI.toast('Password berhasil diubah.', 'ok');
            root.querySelector('#pw0').value = root.querySelector('#pw1').value = root.querySelector('#pw2').value = '';
          }).catch(function (e) { UI.toast(e.message, 'err'); });
        };
      }
    });
  }

  function refreshSyncBadge() {
    var el = document.getElementById('sync-badge');
    if (!el) return;
    if (APP.offlineOnly) {
      el.textContent = (APP.offlineEntry === 'bin' ? 'Portal Modul BIN (Offline)' : 'Mode LJK Offline') + ' · Tersimpan di Perangkat · v' + APP_VERSION;
      return;
    }
    var seQPromise = SE.getQueueCount ? SE.getQueueCount() : Promise.resolve(0);
    Promise.all([ST.queueAll(), seQPromise]).then(function (res) {
      var total = (res[0] ? res[0].length : 0) + (Number(res[1]) || 0);
      var st = navigator.onLine ? 'Online' : 'Offline';
      el.textContent = st + (total ? ' · ' + total + ' antrean sinkron' : (navigator.onLine ? ' · Terhubung' : ' · Mode Cache Lokal')) + ' · v' + APP_VERSION;
    });
  }

  function go(v, arg) {
    if (APP.view === 'grades' && global.__gradeFlush) { try { global.__gradeFlush(); } catch (e) {} }
    if (APP.view === 'ljk-kunci' && LJK.flush) { try { LJK.flush(); } catch (e) {} }
    SE.clearView();
    APP.view = v;
    SE.state.view = v;
    SE.state.arg = arg;

    var sbLinks = document.querySelectorAll('#sb a[data-v]');
    for (var i = 0; i < sbLinks.length; i++) sbLinks[i].classList.toggle('on', sbLinks[i].dataset.v === v);
    var bnBtns = document.querySelectorAll('#bnav button[data-v]');
    var anyPrimaryOn = false;
    for (var j = 0; j < bnBtns.length; j++) {
      var isOn = bnBtns[j].dataset.v === v;
      bnBtns[j].classList.toggle('on', isOn);
      if (isOn) anyPrimaryOn = true;
    }
    var moreBtn = document.getElementById('bnav-more');
    if (moreBtn) moreBtn.classList.toggle('on', bnBtns.length > 0 && !anyPrimaryOn);

    var title = '26. SmartEdu One';
    NAV.forEach(function (g) { g.items.forEach(function (it) { if (it.id === v) title = it.t; }); });
    var vt = document.getElementById('vt');
    if (vt) vt.textContent = title;

    var content = document.getElementById('content');
    if (!content) return Promise.resolve();
    content.onclick = null;
    content.onchange = null;
    content.oninput = null;
    content.scrollTop = 0;
    var asc = document.getElementById('app-scroll');
    if (asc) asc.scrollTop = 0;

    var handler = null;
    if (v === 'ljk-kepsek') handler = function () { return renderLjkKepsekView(content); };
    else if (LJK.views[v]) handler = function () { return LJK.views[v](content); };
    else if (SE.views[v]) handler = function () { return SE.views[v](arg); };

    if (!handler) {
      content.innerHTML = '<div class="empty">Halaman tidak ditemukan.</div>';
      return Promise.resolve();
    }
    return Promise.resolve().then(handler).then(function () {
      UI.hydrateIcons(content);
    }).catch(function (e) {
      UI.toast((e && e.message) || String(e), 'err');
    });
  }

  function logout(skipServer) {
    var tok = APP.token;
    if (SE && SE.setViewPeriod) SE.setViewPeriod(null);
    APP.token = null;
    APP.user = null;
    APP.boot = null;
    APP.offlineOnly = false;
    SE.state.token = null;
    try { localStorage.removeItem(TOK_KEY); } catch (e) {}
    if (!skipServer && tok && API.hasServer()) {
      API.call(tok, 'logout', {}).catch(function () {});
    }
    renderLogin();
  }

  /* Observe DOM updates di #content agar icon <i class="fa-..."> async selalu jadi inline SVG */
  function attachIconObserver() {
    if (!global.MutationObserver) return;
    var obs = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        for (var i = 0; i < m.addedNodes.length; i++) {
          var n = m.addedNodes[i];
          if (n.nodeType === 1) UI.hydrateIcons(n);
        }
      });
    });
    obs.observe(document.getElementById('root'), { childList: true, subtree: true });
  }

  var _lastLiveRefreshMs = 0;
  var _lastBootSig = '';
  function bootSignature(b) {
    if (!b) return '';
    try {
      return JSON.stringify({
        s: b.school,
        c: (b.all_classes || b.classes || []).length,
        cl: (b.all_classes || b.classes || []).map(function (x) { return x.id + ':' + x.name + ':' + (x.homeroom_teacher || ''); }),
        sb: (b.subjects || []).map(function (x) { return x.id + ':' + x.name; }),
        t: (b.teachers || []).length,
        p: b.period
      });
    } catch (e) { return ''; }
  }
  function isUserEditingCloud() {
    var modalRoot = document.getElementById('modal-root');
    if (modalRoot && modalRoot.children && modalRoot.children.length > 0) return true;
    var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return true;
    return false;
  }
  function silentCloudAutoRefresh() {
    if (!APP.token || APP.offlineOnly || !navigator.onLine) return;
    if (global.document && global.document.hidden) return;
    var nowMs = Date.now();
    if (nowMs - _lastLiveRefreshMs < 8000) return;
    _lastLiveRefreshMs = nowMs;
    if (APP.boot && !_lastBootSig) _lastBootSig = bootSignature(APP.boot);
    SE.refreshBoot().then(function (b) {
      var nextSig = bootSignature(b);
      APP.boot = b;
      refreshSyncBadge();
      if (_lastBootSig && nextSig && nextSig !== _lastBootSig) {
        _lastBootSig = nextSig;
        if (!isUserEditingCloud() && APP.view) {
          var sbSub = document.querySelector('#sb .brand > div > div > div');
          if (sbSub && b.school && b.school.school_name) sbSub.textContent = b.school.school_name;
          go(APP.view);
          UI.toast('Data Sekolah Diperbarui dari Cloud.', 'ok');
        }
      } else {
        _lastBootSig = nextSig;
      }
    }).catch(function () {});
  }
  if (global.document && typeof global.document.addEventListener === 'function') {
    global.document.addEventListener('visibilitychange', function () {
      if (!global.document.hidden) silentCloudAutoRefresh();
    });
  }
  if (typeof global.setInterval === 'function') {
    global.setInterval(silentCloudAutoRefresh, 45000);
  }

  global.addEventListener('online', function () {
    refreshSyncBadge();
    Promise.all([
      LJK.flushOfflineQueue(),
      SE.flushOfflineQueue ? SE.flushOfflineQueue() : Promise.resolve(0)
    ]).then(function () {
      refreshSyncBadge();
      if (APP.token && SE.refreshBoot) SE.refreshBoot().catch(function () {});
    });
  });
  global.addEventListener('offline', refreshSyncBadge);

  function showUpdateBanner(msgText) {
    if (document.getElementById('se-upd-banner')) return;
    var bar = document.createElement('div');
    bar.id = 'se-upd-banner';
    var mob = global.innerWidth <= 959;
    bar.style.cssText = 'position:fixed;right:14px;bottom:' + (mob ? '140px' : '88px') + ';z-index:9999;background:#0f172a;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(15,23,42,.28);display:flex;align-items:center;gap:10px;font-size:13px;max-width:92vw';
    bar.innerHTML = '<span>' + UI.esc(msgText || 'Versi baru aplikasi siap.') + '</span>' +
      '<button type="button" id="se-upd-reload" class="btn btn-p sm" style="padding:5px 10px">Muat Ulang</button>' +
      '<button type="button" id="se-upd-close" class="btn sm" style="padding:4px 8px;background:transparent;color:#cbd5e1;border-color:#475569">Nanti</button>';
    document.body.appendChild(bar);
    var rel = document.getElementById('se-upd-reload');
    var cls = document.getElementById('se-upd-close');
    if (rel) rel.onclick = function () { global.location.reload(true); };
    if (cls) cls.onclick = function () { bar.remove(); };
  }

  function checkVersionUpdate() {
    if (!navigator.onLine || !/^https?:/.test(global.location.protocol)) return;
    if (global.location.hostname === '127.0.0.1' || global.location.hostname === 'localhost') return;
    fetch('./version.json?ts=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (info) {
        if (info && info.version && String(info.version) !== APP_VERSION) {
          showUpdateBanner('Pembaruan v' + info.version + ' tersedia!');
        }
      }).catch(function () {});
  }

  global.__seNotifyUpdate = showUpdateBanner;
  if (global.__sePendingUpdate) showUpdateBanner();
  setTimeout(checkVersionUpdate, 2200);

  global.SEApp = {
    get token() { return APP.token; },
    get user() { return APP.user; },
    get view() { return APP.view; },
    isOffline: function () { return !!APP.offlineOnly; },
    updateOfflineBoot: function (schNext) {
      if (!APP.offlineOnly || !schNext) return;
      if (!APP.boot) APP.boot = {};
      APP.boot.school = schNext;
      if (schNext.teacher_name) {
        APP.boot.name = schNext.teacher_name;
        if (APP.user) APP.user.name = schNext.teacher_name;
        var hName = document.querySelector('#hdr-acc .hdr-uname');
        if (hName) hName.textContent = schNext.teacher_name;
        var hIni = document.querySelector('#hdr-acc .se-avatar-ini');
        if (hIni && UI.computeAvatarInitials) hIni.textContent = UI.computeAvatarInitials(schNext.teacher_name);
      }
      if (schNext.teacher_nip) APP.boot.nip = schNext.teacher_nip;
      var sbSub = document.querySelector('#sb .brand > div > div > div');
      if (sbSub) sbSub.textContent = schNext.school_name || 'SMP Negeri 1 Gondang';
    },
    go: go,
    logout: logout,
    openGasConfig: openGasConfigModal,
    refreshSyncBadge: refreshSyncBadge,
    showUpdateBanner: showUpdateBanner,
    onPeriodChanged: applySwitchedBoot
  };

  /* Boot Aplikasi */
  attachIconObserver();
  var savedToken = null;
  try { savedToken = localStorage.getItem(TOK_KEY); } catch (e) {}
  if (savedToken && API.hasServer()) {
    APP.token = savedToken;
    startStaffOrStudent().catch(function (err) {
      if (navigator.onLine) {
        try { localStorage.removeItem(TOK_KEY); } catch (e) {}
        APP.token = null;
      } else {
        UI.toast((err && err.message) || 'Offline — buka sekali saat online agar seluruh menu tersimpan di cache.', 'err');
      }
      renderLogin();
    });
  } else {
    renderLogin();
  }
})(window);
