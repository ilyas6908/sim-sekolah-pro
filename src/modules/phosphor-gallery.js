/**
 * SIM Sekolah Pro — Panel Koleksi Ikon Phosphor Interaktif (Grid 4 Kolom • Semua Perangkat)
 * Sinkron 2 arah dengan seluruh menu SIM Sekolah Pro: klik ikon langsung membuka menu tujuan,
 * dan berpindah menu di Workspace/Navbar otomatis menyorot ikon & lencana kelas monospace aktif.
 */
(function (global) {
  'use strict';

  var PHOSPHOR_ICONS = [
    {
      cls: 'ph-house',
      label: 'Beranda',
      cat: 'Navigasi',
      navType: 'anchor',
      href: '#beranda',
      menuLabel: 'Beranda Utama',
      svg: '<path d="M152,208V160a8,8,0,0,0-8-8H112a8,8,0,0,0-8,8v48a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V115.54a8,8,0,0,1,2.62-5.92l80-75.54a8,8,0,0,1,10.77,0l80,75.54a8,8,0,0,1,2.62,5.92V208a8,8,0,0,1-8,8H160A8,8,0,0,1,152,208Z"/>'
    },
    {
      cls: 'ph-chart-bar',
      label: 'Statistik',
      cat: 'Analitik',
      navType: 'anchor_ws',
      href: '#statistik',
      ws: 'governance',
      sub: 'exec',
      menuLabel: 'Statistik & Eksekutif KPI',
      svg: '<polyline points="224 208 32 208 32 48"/><rect x="64" y="128" width="32" height="80"/><rect x="112" y="88" width="32" height="120"/><rect x="160" y="56" width="32" height="152"/>'
    },
    {
      cls: 'ph-graduation-cap',
      label: 'Akademik',
      cat: 'Pendidikan',
      navType: 'ws',
      ws: 'waka',
      sub: 'jadwal',
      menuLabel: 'Waka Akademik & Jadwal',
      svg: '<polygon points="8 96 128 32 248 96 128 160 8 96"/><polyline points="188 128 188 184 128 216 68 184 68 128"/><line x1="232" y1="104.53" x2="232" y2="168"/>'
    },
    {
      cls: 'ph-users-three',
      label: 'Siswa & GTK',
      cat: 'Direktori',
      navType: 'ws',
      ws: 'students',
      sub: 'main',
      menuLabel: 'Siswa, Buku Induk & GTK',
      svg: '<circle cx="128" cy="140" r="36"/><path d="M72,216a64,64,0,0,1,112,0"/><circle cx="64" cy="96" r="24"/><circle cx="192" cy="96" r="24"/><path d="M24,160a40,40,0,0,1,40-40"/><path d="M232,160a40,40,0,0,0-40-40"/>'
    },
    {
      cls: 'ph-book-open-text',
      label: 'Modul Ajar',
      cat: 'Kurikulum',
      navType: 'ws',
      ws: 'rpp',
      sub: 'editor',
      menuLabel: 'Studio RPP+ & Perangkat Ajar',
      svg: '<path d="M128,88a32,32,0,0,1,32-32h64a8,8,0,0,1,8,8V192a8,8,0,0,1-8,8H160a32,32,0,0,0-32,32"/><path d="M24,192V64a8,8,0,0,1,8-8H96a32,32,0,0,1,32,32V232a32,32,0,0,0-32-32H32A8,8,0,0,1,24,192Z"/><line x1="160" y1="96" x2="200" y2="96"/><line x1="160" y1="128" x2="200" y2="128"/><line x1="160" y1="160" x2="200" y2="160"/>'
    },
    {
      cls: 'ph-exam',
      label: 'Asesmen & LJK',
      cat: 'Evaluasi',
      navType: 'ws',
      ws: 'gradebook',
      sub: 'ljk',
      menuLabel: 'Buku Nilai, Bank Soal & LJK',
      svg: '<path d="M200,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Z"/><line x1="88" y1="96" x2="168" y2="96"/><line x1="88" y1="136" x2="168" y2="136"/><polyline points="88 176 104 192 136 160"/>'
    },
    {
      cls: 'ph-calendar-check',
      label: 'Jadwal & Absen',
      cat: 'Operasional',
      navType: 'ws',
      ws: 'attendance',
      sub: 'daily',
      menuLabel: 'Presensi QR & Matriks 1-31',
      svg: '<rect x="40" y="40" width="176" height="176" rx="8"/><line x1="176" y1="24" x2="176" y2="56"/><line x1="80" y1="24" x2="80" y2="56"/><line x1="40" y1="88" x2="216" y2="88"/><polyline points="92 152 116 176 164 128"/>'
    },
    {
      cls: 'ph-printer',
      label: 'Cetak & Rapor',
      cat: 'Dokumen',
      navType: 'ws',
      ws: 'habits_wali',
      sub: 'labelrapor',
      menuLabel: '7 Kebiasaan, Wali & Cetak Rapor',
      svg: '<polyline points="64 80 64 40 192 40 192 80"/><rect x="64" y="152" width="128" height="64"/><path d="M64,176H24V96a16,16,0,0,1,16-16H216a16,16,0,0,1,16,16v80H192"/>'
    },
    {
      cls: 'ph-qr-code',
      label: 'Verifikasi QR',
      cat: 'Keamanan',
      navType: 'page',
      href: 'cek.html',
      menuLabel: 'Cek Keaslian Dokumen QR',
      svg: '<rect x="48" y="48" width="64" height="64" rx="8"/><rect x="48" y="144" width="64" height="64" rx="8"/><rect x="144" y="48" width="64" height="64" rx="8"/><line x1="144" y1="144" x2="144" y2="176"/><polyline points="144 208 176 208 176 144"/><line x1="176" y1="160" x2="208" y2="160"/><line x1="208" y1="192" x2="208" y2="208"/>'
    },
    {
      cls: 'ph-camera',
      label: 'Scanner OMR',
      cat: 'Kamera',
      navType: 'ws',
      ws: 'gradebook',
      sub: 'omr',
      menuLabel: 'Scanner LJK OMR Kamera & KR-20',
      svg: '<path d="M208,208H48a16,16,0,0,1-16-16V80A16,16,0,0,1,48,64H80L96,40h64l16,24h32a16,16,0,0,1,16,16V192A16,16,0,0,1,208,208Z"/><circle cx="128" cy="132" r="36"/>'
    },
    {
      cls: 'ph-cloud-arrow-up',
      label: 'Cloud GAS',
      cat: 'Sinkron',
      navType: 'ws',
      ws: 'governance',
      sub: 'cloud',
      menuLabel: 'Cloud GAS & Sinkron Otomatis',
      svg: '<path d="M80,128a80,80,0,1,1,144,48"/><path d="M80,128A48,48,0,1,0,80,208h24"/><polyline points="120 152 152 120 184 152"/><line x1="152" y1="208" x2="152" y2="120"/>'
    },
    {
      cls: 'ph-shield-check',
      label: 'Portal PIN',
      cat: 'Akses',
      navType: 'anchor',
      href: '#portal-akses',
      menuLabel: 'Pusat Akses 5 Portal PIN',
      svg: '<path d="M216,112V56a8,8,0,0,0-8-8H48a8,8,0,0,0-8,8v56c0,96,88,120,88,120S216,208,216,112Z"/><polyline points="88 136 112 160 168 104"/>'
    },
    {
      cls: 'ph-envelope-open',
      label: 'E-Disposisi',
      cat: 'Tata Usaha',
      navType: 'ws',
      ws: 'tu_ops',
      sub: 'surat',
      menuLabel: 'E-Disposisi, Surat & Sarpras TU',
      svg: '<path d="M224,96V200a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V96L128,32Z"/><polyline points="224 96 145.45 152 110.55 152 32 96"/><line x1="110.55" y1="152" x2="34.47" y2="205.7"/><line x1="221.53" y1="205.7" x2="145.45" y2="152"/>'
    },
    {
      cls: 'ph-wallet',
      label: 'Kas BOS',
      cat: 'Keuangan',
      navType: 'ws',
      ws: 'tu_ops',
      sub: 'bos',
      menuLabel: 'Keuangan Kas BOS & Kuitansi',
      svg: '<path d="M40,64V184a16,16,0,0,0,16,16H216a8,8,0,0,0,8-8V88a8,8,0,0,0-8-8H56A16,16,0,0,1,40,64h0A16,16,0,0,1,56,48H192"/><circle cx="180" cy="140" r="12"/>'
    },
    {
      cls: 'ph-sparkle',
      label: 'Deep Learning',
      cat: 'AI & RPP+',
      navType: 'ws',
      ws: 'rpp',
      sub: 'bin',
      menuLabel: 'Bank & Impor Perangkat Semua Mapel',
      svg: '<path d="M84.27,171.73l-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3a7.92,7.92,0,0,1,0,14.86l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0Z"/><line x1="176" y1="16" x2="176" y2="64"/><line x1="200" y1="40" x2="152" y2="40"/>'
    },
    {
      cls: 'ph-gear-six',
      label: 'Pengaturan',
      cat: 'Sistem',
      navType: 'school',
      menuLabel: 'Identitas, Kop & Pengaturan Sekolah',
      svg: '<circle cx="128" cy="128" r="40"/><path d="M130.05,206.11c-1.34,0-2.69,0-4,0L94,224,63.39,206.31l.3-36.79a76.7,76.7,0,0,1-4.1-7.09L27.85,144l-.14-35.35,31.69-18.3a76.7,76.7,0,0,1,4.1-7.09L63.2,46.47,93.81,28.78,126,47.89c1.34,0,2.69,0,4,0L162,30l30.61,17.69-.3,36.79a76.7,76.7,0,0,1,4.1,7.09L228.15,110l.14,35.35-31.69,18.3a76.7,76.7,0,0,1-4.1,7.09l.3,36.79L162.19,225.22Z"/>'
    }
  ];

  var controllers = [];
  var currentActiveCls = 'ph-house';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function svgTag(item, size) {
    var sz = size || 24;
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + item.svg + '</svg>';
  }

  function getItem(cls) {
    for (var i = 0; i < PHOSPHOR_ICONS.length; i++) {
      if (PHOSPHOR_ICONS[i].cls === cls) return PHOSPHOR_ICONS[i];
    }
    return PHOSPHOR_ICONS[0];
  }

  function resolveIconForNav(wsId, subTab, anchorHref) {
    if (anchorHref === '#beranda') return 'ph-house';
    if (anchorHref === '#portal-akses') return 'ph-shield-check';
    if (anchorHref === '#statistik') return 'ph-chart-bar';
    if (anchorHref === '#agenda') return 'ph-calendar-check';
    if (anchorHref === '#ikon-phosphor' || anchorHref === '#semua-menu') return 'ph-sparkle';
    if (!wsId) return null;
    if (wsId === 'rpp') return (subTab === 'bin' || subTab === 'impor') ? 'ph-sparkle' : 'ph-book-open-text';
    if (wsId === 'students') return 'ph-users-three';
    if (wsId === 'attendance') return 'ph-calendar-check';
    if (wsId === 'gradebook') return subTab === 'omr' ? 'ph-camera' : 'ph-exam';
    if (wsId === 'questionbank') return 'ph-exam';
    if (wsId === 'habits_wali') return 'ph-printer';
    if (wsId === 'waka') return 'ph-graduation-cap';
    if (wsId === 'tu_ops') return subTab === 'bos' ? 'ph-wallet' : 'ph-envelope-open';
    if (wsId === 'toolkit') return 'ph-sparkle';
    if (wsId === 'governance') return subTab === 'cloud' ? 'ph-cloud-arrow-up' : 'ph-chart-bar';
    return 'ph-house';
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

  function render(container, opts) {
    if (!container) return;
    opts = opts || {};
    var activeCls = opts.initialIcon || 'ph-house';
    currentActiveCls = activeCls;
    var searchQ = '';

    container.innerHTML =
      '<div class="ph-panel">' +
      '<div class="ph-head">' +
      '<div>' +
      '<h3 style="margin:0;font-size:1.08rem;font-weight:800;">Navigasi &amp; Koleksi Ikon Phosphor Interaktif</h3>' +
      '<p style="margin:2px 0 0;font-size:0.82rem;color:var(--text-muted);">Sinkron dengan menu: klik ikon pada grid 4 kolom di bawah untuk menyorot status aktif &amp; langsung membuka menu terkait.</p>' +
      '</div>' +
      '<input type="search" class="input" data-ph-filter style="width:220px;max-width:100%;" placeholder="Filter menu / ikon (mis. Modul Ajar)..." aria-label="Filter ikon Phosphor">' +
      '</div>' +
      '<div class="ph-status-card" data-ph-status aria-live="polite"></div>' +
      '<div class="ph-grid-4" data-ph-grid role="group" aria-label="Grid 4 kolom Koleksi Ikon Phosphor"></div>' +
      '</div>';

    var statusEl = container.querySelector('[data-ph-status]');
    var gridEl = container.querySelector('[data-ph-grid]');
    var filterInp = container.querySelector('[data-ph-filter]');

    function updateStatus() {
      var cur = getItem(activeCls);
      statusEl.innerHTML =
        '<div class="ph-status-left">' +
        '<span class="ph-status-preview">' + svgTag(cur, 26) + '</span>' +
        '<div style="min-width:0;">' +
        '<div style="font-size:0.74rem;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.04em;">Menu Sinkron Aktif &bull; ' + esc(cur.cat) + '</div>' +
        '<div style="font-size:0.96rem;font-weight:800;margin:2px 0 6px;">' + esc(cur.label) + ' <span style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">&rarr; ' + esc(cur.menuLabel || cur.label) + '</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
        '<code class="ph-status-badge" data-ph-active-cls>' + esc(cur.cls) + '</code>' +
        '<code class="ph-status-badge" data-ph-active-html>&lt;i class=&quot;ph ' + esc(cur.cls) + '&quot;&gt;&lt;/i&gt;</code>' +
        '</div></div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
        '<button type="button" class="btn-outline btn-sm" data-ph-copy="' + esc(cur.cls) + '">Salin Kelas</button>' +
        '<button type="button" class="btn-primary btn-sm" data-ph-go="' + esc(cur.cls) + '">Buka Menu &rarr;</button>' +
        '</div>';

      var copyBtn = statusEl.querySelector('[data-ph-copy]');
      if (copyBtn) {
        copyBtn.onclick = function () {
          var clsTxt = copyBtn.getAttribute('data-ph-copy') || '';
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            global.navigator.clipboard.writeText(clsTxt).catch(function () {});
          }
          if (global.SimUI && typeof global.SimUI.toast === 'function') {
            global.SimUI.toast('Kelas Ikon Disalin', clsTxt + ' siap digunakan.', 'PHOSPHOR');
          }
        };
      }
      var goBtn = statusEl.querySelector('[data-ph-go]');
      if (goBtn) {
        goBtn.onclick = function () { runNavigation(getItem(activeCls), opts); };
      }
    }

    function drawGrid() {
      var q = searchQ.trim().toLowerCase();
      var list = !q ? PHOSPHOR_ICONS : PHOSPHOR_ICONS.filter(function (it) {
        return (it.cls + ' ' + it.label + ' ' + it.cat + ' ' + (it.menuLabel || '')).toLowerCase().indexOf(q) >= 0;
      });
      if (!list.length) {
        gridEl.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:18px;color:var(--text-muted);font-size:0.84rem;">Tidak ada ikon/menu Phosphor yang cocok dengan pencarian.</div>';
        return;
      }
      gridEl.innerHTML = list.map(function (it) {
        var on = it.cls === activeCls;
        return '<button type="button" class="ph-ico-btn' + (on ? ' is-active' : '') + '" data-ph-icon="' + esc(it.cls) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="Buka ' + esc(it.menuLabel || it.label) + '">' +
          svgTag(it, 24) +
          '<span class="ph-ico-name">' + esc(it.label) + '</span>' +
          '<code class="ph-ico-cls">' + esc(it.cls) + '</code>' +
          '</button>';
      }).join('');
    }

    function setActiveSilent(nextCls) {
      if (!nextCls) return;
      activeCls = nextCls;
      currentActiveCls = nextCls;
      updateStatus();
      drawGrid();
    }

    gridEl.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-ph-icon]') : null;
      if (!btn) {
        var node = ev.target;
        while (node && node !== gridEl) {
          if (node.getAttribute && node.getAttribute('data-ph-icon')) { btn = node; break; }
          node = node.parentNode;
        }
      }
      if (!btn) return;
      var nextCls = btn.getAttribute('data-ph-icon') || activeCls;
      setActiveSilent(nextCls);
      syncActive(nextCls, container);
      runNavigation(getItem(nextCls), opts);
    });

    if (filterInp) {
      filterInp.addEventListener('input', function () {
        searchQ = filterInp.value || '';
        drawGrid();
      });
    }

    updateStatus();
    drawGrid();

    var ctrl = { container: container, setActiveSilent: setActiveSilent };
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

  global.SimPhosphorGallery = {
    ICONS: PHOSPHOR_ICONS,
    render: render,
    syncActive: syncActive,
    resolveIconForNav: resolveIconForNav,
    getActiveIcon: function () { return currentActiveCls; }
  };
})(window);
