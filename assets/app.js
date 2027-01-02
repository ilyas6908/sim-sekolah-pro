(function (global) {
  "use strict";

  var S = global.SimStore;
  var I = global.SimIcons;
  var Core = global.SimCoreModules;
  var Ops = global.SimOpsModules;

  var APP_VERSION = "3.60.0";
  var APP_BUILD = 135;
  try {
    var savedGlow = localStorage.getItem("sim_nav_glow_mode_v1");
    if (savedGlow === "calm" || savedGlow === "normal" || savedGlow === "vivid") {
      document.documentElement.setAttribute("data-nav-glow", savedGlow);
    }
    if (navigator.getBattery && typeof navigator.getBattery === "function") {
      navigator.getBattery().then(function (bat) {
        function syncGlowEco() {
          var low = !bat.charging && typeof bat.level === "number" && bat.level < 0.2;
          if (low) document.documentElement.setAttribute("data-nav-glow-eco", "1");
          else document.documentElement.removeAttribute("data-nav-glow-eco");
        }
        syncGlowEco();
        if (bat.addEventListener) {
          bat.addEventListener("levelchange", syncGlowEco);
          bat.addEventListener("chargingchange", syncGlowEco);
        }
      }).catch(function () {});
    }
  } catch (e) {}
  var APP_SERIES = "v" + APP_VERSION + " • Build " + APP_BUILD;
  var MAX_IMG_BYTES = 10 * 1024 * 1024;

  function isSafeImg(v) {
    return typeof v === "string" && /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(v);
  }

  // =========================================================================
  // WORKSPACE CONTROLLER (10 LIVE MODULES COVERING ALL 49 MENUS)
  // =========================================================================
  var WS_TABS = [
    { id: "rpp", label: "RPP+ & Perangkat", ico: "sparkles" },
    { id: "students", label: "Siswa & Buku Induk", ico: "users" },
    { id: "attendance", label: "Presensi & QR", ico: "camera" },
    { id: "gradebook", label: "Nilai, Katrol & LJK", ico: "sliders" },
    { id: "questionbank", label: "Bank Soal & CBT", ico: "help" },
    { id: "habits_wali", label: "7 Kebiasaan, TATIB & Wali", ico: "sprout" },
    { id: "waka", label: "Waka Akademik", ico: "clock" },
    { id: "tu_ops", label: "GTK, Surat & Kas BOS", ico: "briefcase" },
    { id: "toolkit", label: "Alat Kelas", ico: "zap" },
    { id: "governance", label: "Tata Kelola & Backup", ico: "shield" },
    { id: "guide", label: "Petunjuk Peran", ico: "help" }
  ];

  var wsCtx = {
    activeId: "rpp",
    subTab: "editor",
    editingId: null,
    cpDraft: null,
    attDate: S.todayIso(),
    habDate: S.todayIso(),
    ljkKey: "ABCDABCDAB",
    wheelPool: null,
    timerSec: 300,
    timerHandle: null,
    setSubTab: function (sub) {
      wsCtx.subTab = sub;
      renderWorkspace();
      syncNavigationUi({ ws: wsCtx.activeId, sub: wsCtx.subTab });
    },
    render: function () { renderWorkspace(); }
  };

  function syncNavigationUi(info) {
    info = info || {};
    var anchor = info.anchor || "";
    var activeHref = info.ws ? "#workspace-aktif" : anchor;

    document.querySelectorAll(".topbar-primary-links .nav-link, #navOverflowMenu .overflow-item").forEach(function (el) {
      var href = el.getAttribute("href") || "";
      var jWs = el.getAttribute("data-jump-ws") || "";
      var jSub = el.getAttribute("data-jump-sub") || "";
      var matched = false;
      if (jWs && info.ws) {
        matched = (jWs === info.ws && (!jSub || jSub === info.sub));
      } else if (activeHref) {
        matched = (href === activeHref);
      }
      el.classList.toggle("is-active", matched);
      if (matched) el.setAttribute("aria-current", "page");
      else if (el.hasAttribute("aria-current")) el.removeAttribute("aria-current");
    });

    if (global.SimPhosphorGallery && typeof global.SimPhosphorGallery.syncActive === "function") {
      var cls = info.iconCls || (typeof global.SimPhosphorGallery.resolveIconForNav === "function"
        ? global.SimPhosphorGallery.resolveIconForNav(info.ws, info.sub, anchor)
        : null);
      if (cls) global.SimPhosphorGallery.syncActive(cls);
    }
  }

  function navigateByTarget(item) {
    if (!item) return;
    if (item.navType === "ws") {
      openWorkspace(item.ws, item.sub || null, item.scroll !== false, item.cls || null);
    } else if (item.navType === "anchor_ws") {
      openWorkspace(item.ws, item.sub || null, false, item.cls || null);
      syncNavigationUi({ anchor: item.href, iconCls: item.cls || null });
      if (item.href) {
        var el = document.querySelector(item.href);
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (item.navType === "anchor") {
      syncNavigationUi({ anchor: item.href, iconCls: item.cls || null });
      if (item.href) {
        var aEl = document.querySelector(item.href);
        if (aEl && aEl.scrollIntoView) aEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (item.navType === "school") {
      syncNavigationUi({ iconCls: item.cls || "ph-gear-six" });
      if (typeof openSchoolModal === "function") openSchoolModal();
    } else if (item.navType === "page" && item.href) {
      if (global.location && !(global.navigator && /NodeVM/i.test(global.navigator.userAgent || ""))) {
        global.location.href = item.href;
      }
    }
  }
  global.SimNavigateByTarget = navigateByTarget;

  function defaultSubForWs(wsId, roleOverride) {
    var role = roleOverride || (typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU");
    if (wsId === "rpp") return role === "KEPALA_SEKOLAH" ? "koleksi" : "editor";
    if (wsId === "attendance") return "daily";
    if (wsId === "gradebook") return "rekap";
    if (wsId === "habits_wali") return "habits";
    if (wsId === "waka") return "jadwal";
    if (wsId === "tu_ops") return role === "TAS" ? "surat" : "gtk";
    if (wsId === "toolkit") return "wheel";
    if (wsId === "governance") {
      if (role === "SISWA_ORTU") return "ortu";
      if (role === "KEPALA_SEKOLAH") return "otoritas";
      return "exec";
    }
    return "main";
  }

  function openWorkspace(wsId, subTab, scrollToIt, forceIconCls) {
    var role = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    var reqWs = wsId || (role === "SISWA_ORTU" ? "governance" : "rpp");
    var reqSub = subTab || defaultSubForWs(reqWs, role);
    if (typeof S.canAccessWorkspace === "function" && !S.canAccessWorkspace(reqWs, reqSub, role)) {
      var fallbackWs = role === "SISWA_ORTU" ? "governance" : (role === "TAS" ? "tu_ops" : (role === "KEPALA_SEKOLAH" ? "governance" : "guide"));
      var fallbackSub = defaultSubForWs(fallbackWs, role);
      if (typeof showToast === "function") {
        showToast("Akses Peran", "Menu tersebut dibatasi untuk peran " + (S.roleDisplayLabel ? S.roleDisplayLabel(role) : role) + ".", "Dialihkan ke ruang kerja sesuai otoritas Anda.");
      }
      reqWs = fallbackWs;
      reqSub = fallbackSub;
      forceIconCls = null;
    }
    wsCtx.activeId = reqWs;
    wsCtx.subTab = reqSub;
    renderWorkspace();
    syncNavigationUi({ ws: wsCtx.activeId, sub: wsCtx.subTab, iconCls: forceIconCls || null });
    if (scrollToIt !== false) {
      var el = document.getElementById("workspace-aktif");
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function syncSidebarCollapseState(collapsed) {
    try { document.documentElement.classList.toggle("is-sidebar-collapsed", !!collapsed); } catch (e) {}
    var cBtn = document.getElementById("sidebarCollapseBtn");
    if (cBtn) {
      cBtn.innerHTML = collapsed ? "&rsaquo;" : "&lsaquo;";
      cBtn.setAttribute("aria-label", collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar");
      cBtn.title = collapsed ? "Lebarkan Sidebar" : "Ciutkan Sidebar";
    }
  }

  function renderSidebar(visibleTabs, role) {
    var sb = document.getElementById("appSidebar");
    var nav = document.getElementById("sbWsNav");
    if (!sb || !nav) return;
    var actObj = (typeof PORTALS !== "undefined" && PORTALS.find(function (p) { return p.id === role; })) || { shortLabel: "Guru" };
    var sc = (S.getState && S.getState().school) || {};
    var roleTitle = document.getElementById("sbRoleTitle");
    var schoolMeta = document.getElementById("sbSchoolMeta");
    if (roleTitle) roleTitle.textContent = actObj.shortLabel || "Guru";
    if (schoolMeta) schoolMeta.textContent = sc.schoolName || "Mode Multi-Sekolah";

    nav.innerHTML = visibleTabs.map(function (t) {
      var act = t.id === wsCtx.activeId;
      return '<button type="button" class="sb-nav-btn ' + (act ? "is-active" : "") + '" data-sb-ws="' + t.id + '" title="' + S.esc(t.label) + '">' +
        I.get(t.ico, 16) + ' <span class="sb-nav-label">' + S.esc(t.label) + '</span></button>';
    }).join("");

    nav.querySelectorAll("[data-sb-ws]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openWorkspace(btn.getAttribute("data-sb-ws"), null, true);
      });
    });
  }

  function renderWorkspace() {
    var navEl = document.getElementById("wsNavStrip");
    var bodyEl = document.getElementById("wsBody");
    var titleEl = document.getElementById("wsActiveTitle");
    if (!navEl || !bodyEl) return;

    var role = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    var allowedIds = typeof S.getAllowedWorkspaces === "function" ? S.getAllowedWorkspaces(role) : WS_TABS.map(function (t) { return t.id; });
    var visibleTabs = WS_TABS.filter(function (t) { return allowedIds.indexOf(t.id) >= 0; });
    if (global.SimUxAddons && typeof global.SimUxAddons.filterTabsForSimpleMode === "function") {
      visibleTabs = global.SimUxAddons.filterTabsForSimpleMode(visibleTabs, role);
    }
    if (!visibleTabs.length) visibleTabs = [WS_TABS[WS_TABS.length - 1]];
    if (global.SimUxAddons && typeof global.SimUxAddons.isSimpleMode === "function" && global.SimUxAddons.isSimpleMode()) {
      var inSimple = visibleTabs.some(function (t) { return t.id === wsCtx.activeId; });
      if (!inSimple) {
        wsCtx.activeId = visibleTabs[0].id;
        wsCtx.subTab = defaultSubForWs(wsCtx.activeId, role);
      }
    }
    if (typeof S.canAccessWorkspace === "function" && !S.canAccessWorkspace(wsCtx.activeId, wsCtx.subTab, role)) {
      wsCtx.activeId = visibleTabs[0].id;
      wsCtx.subTab = defaultSubForWs(wsCtx.activeId, role);
    }

    navEl.innerHTML = visibleTabs.map(function (t) {
      var act = t.id === wsCtx.activeId;
      return '<button type="button" class="ws-tab-btn ' + (act ? "is-active" : "") + '" data-ws-id="' + t.id + '">' +
        I.get(t.ico, 15) + ' <span>' + S.esc(t.label) + '</span></button>';
    }).join("");

    navEl.querySelectorAll("[data-ws-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openWorkspace(btn.getAttribute("data-ws-id"), null, false);
      });
    });
    renderSidebar(visibleTabs, role);

    var activeTab = visibleTabs.find(function (t) { return t.id === wsCtx.activeId; }) || visibleTabs[0];
    if (titleEl) titleEl.textContent = activeTab.label;

    if (global.UnifiedBridge && typeof global.UnifiedBridge.ensureModuleShims === "function") {
      global.UnifiedBridge.ensureModuleShims();
    }
    renderPeriodControls();
    if (global.SimUxAddons && typeof global.SimUxAddons.renderSimpleFocusStrip === "function") {
      global.SimUxAddons.renderSimpleFocusStrip(role);
    }
    renderTeacherDistributionBanner();
    if (typeof renderTodaySummaryStrip === "function") renderTodaySummaryStrip();
    if (typeof refreshWaNotifications === "function") refreshWaNotifications({ announceNew: false });
    var renderer = Core[wsCtx.activeId] || Ops[wsCtx.activeId];
    if (renderer) renderer(bodyEl, wsCtx);
    applyArchiveReadonlyLock(bodyEl);
    if (typeof restoreWorkspaceDrafts === "function") restoreWorkspaceDrafts(bodyEl);
    if (typeof updateDraftAndSyncBadges === "function") updateDraftAndSyncBadges();
    if (global.SimPhosphorGallery && typeof global.SimPhosphorGallery.refreshForRole === "function") {
      global.SimPhosphorGallery.refreshForRole();
    }
  }

  function applyArchiveReadonlyLock(bodyEl) {
    if (!bodyEl || typeof S.getPeriodContext !== "function") return;
    var pCtx = S.getPeriodContext();
    if (pCtx.canEditPeriod) return;
    bodyEl.querySelectorAll("form button[type='submit'], input[type='file'], [data-del-stu], [data-del-grd], [data-del-jrn], [data-del-doc], [data-del-q], [data-del-bk], [data-del-fmt], [data-del-ljk], [data-del-wk], [data-edit-stu], [data-edit-grd], [data-edit-jrn], [data-edit-doc], [data-edit-q], [data-edit-bk], [data-edit-fmt], [data-edit-ljk], [data-edit-wk], #btnMarkAllHadir, #btnKioskCheckIn, #btnResetCurve, [data-curve], [data-att-stu], [data-hab-stu], [data-approve-lr], [data-reject-lr], [data-del-lr]").forEach(function (el) {
      el.disabled = true;
      el.style.opacity = "0.52";
      if (el.type === "file" && el.parentElement && el.parentElement.tagName === "LABEL") {
        el.parentElement.style.pointerEvents = "none";
        el.parentElement.style.opacity = "0.52";
      }
    });
  }

  function openWithPrefill(wsId, subTab, prefill) {
    if (prefill && typeof prefill === "object") {
      Object.keys(prefill).forEach(function (k) { wsCtx[k] = prefill[k]; });
    }
    openWorkspace(wsId, subTab || null, true);
  }
  global.SimOpenWithPrefill = openWithPrefill;

  function renderPeriodControls() {
    var sel = document.getElementById("wsPeriodSelect");
    var mBtn = document.getElementById("wsPeriodManageBtn");
    var banner = document.getElementById("wsPeriodArchiveBanner");
    if (typeof S.getPeriodContext !== "function") return;
    var pCtx = S.getPeriodContext();
    var canManagePer = typeof S.canRole === "function" ? S.canRole("managePeriod") : true;
    var periods = pCtx.periods || [];
    if (sel) {
      sel.innerHTML = periods.map(function (p) {
        var tags = [];
        if (p.isActive) tags.push("Aktif");
        if (p.archived) tags.push("Arsip");
        var lbl = "TP " + p.academicYear + " • " + p.semester + (tags.length ? " [" + tags.join("/") + "]" : "");
        return '<option value="' + S.esc(p.key) + '"' + (p.isViewing ? ' selected' : '') + '>' + S.esc(lbl) + '</option>';
      }).join("") + (canManagePer ? '<option value="__MANAGE__">+ Buka Semester / TP Baru...</option>' : '');
    }
    if (mBtn) {
      mBtn.textContent = canManagePer ? "+ Periode / TP" : "Arsip Periode";
      mBtn.title = "Kelola lintas semester & tahun pelajaran (buka Genap/Ganjil atau panggil arsip)";
    }
    if (banner) {
      if (pCtx.isArchiveView || pCtx.isSealed) {
        banner.style.display = "flex";
        var actLbl = pCtx.active.semester + " " + pCtx.active.academicYear;
        var viewLbl = pCtx.view.semester + " " + pCtx.view.academicYear;
        banner.innerHTML =
          '<div><strong>' + (pCtx.isSealed ? 'Arsip Periode Terkunci' : 'Meninjau Periode Lain') + ':</strong> ' +
          S.esc(viewLbl) + (pCtx.archiveCode ? ' (<code>' + S.esc(pCtx.archiveCode) + '</code>)' : '') +
          ' &bull; <span style="color:var(--text-muted);">Periode Aktif Sekolah: <strong>' + S.esc(actLbl) + '</strong>. ' +
          (pCtx.canEditPeriod ? 'Admin dapat melihat, mencetak &amp; melengkapi data periode ini.' : 'Mode Baca Aman &mdash; cetak PDF/Excel/Leger tetap aktif.') + '</span></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          (pCtx.isArchiveView ? '<button type="button" class="btn-primary btn-sm" id="btnReturnActivePeriod">Kembali ke ' + S.esc(actLbl) + '</button>' : '') +
          (pCtx.isArchiveView && canManagePer ? '<button type="button" class="btn-outline btn-sm" id="btnMakeThisPeriodActive">Jadikan Aktif Sekolah</button>' : '') +
          (pCtx.isSealed && canManagePer ? '<button type="button" class="btn-outline btn-sm" id="btnUnsealThisPeriod">Buka Kunci Arsip</button>' : '') +
          '</div>';
        banner.querySelector("#btnReturnActivePeriod")?.addEventListener("click", function () {
          S.switchPeriodView(pCtx.active.academicYear, pCtx.active.semester, { setAsActive: false });
          if (typeof SimUI !== "undefined") SimUI.toast("Periode Aktif Dibuka", "Kembali ke " + pCtx.active.semester + " " + pCtx.active.academicYear + ".", "PERIODE");
        });
        banner.querySelector("#btnMakeThisPeriodActive")?.addEventListener("click", function () {
          S.switchPeriodView(pCtx.view.academicYear, pCtx.view.semester, { setAsActive: true, force: true });
          if (typeof SimUI !== "undefined") SimUI.toast("Periode Aktif Diperbarui", pCtx.view.semester + " " + pCtx.view.academicYear + " ditetapkan sebagai Periode Aktif.", "AKTIF");
        });
        banner.querySelector("#btnUnsealThisPeriod")?.addEventListener("click", function () {
          S.sealPeriodArchive(pCtx.view.academicYear, pCtx.view.semester, "", true);
          if (typeof SimUI !== "undefined") SimUI.toast("Arsip Dibuka", "Periode " + pCtx.view.semester + " " + pCtx.view.academicYear + " dibuka kembali.", "PERIODE");
        });
      } else {
        banner.style.display = "none";
        banner.innerHTML = "";
      }
    }
  }

  function renderTeacherDistributionBanner() {
    var host = document.getElementById("teacherDistHost");
    if (!host || typeof S.getMyDistributedSchedule !== "function") return;
    var role = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    if (role === "SISWA_ORTU" || role === "TAS") {
      host.style.display = "none";
      host.innerHTML = "";
      return;
    }
    var st = S.getState();
    var ub = global.UnifiedBridge;
    var myIdCfg = (ub && typeof ub.getMyTeacherIdentity === "function") ? ub.getMyTeacherIdentity() : null;
    var dist = S.getMyDistributedSchedule();
    var staffList = Array.isArray(st.staff) ? st.staff : [];
    var matchedGtk = S.matchTeacherToStaff(dist.teacherName, dist.staffId, dist.nip, staffList);
    var tRec = typeof S.getActiveTeacherRecord === "function" ? S.getActiveTeacherRecord() : null;
    var tWaOk = typeof S.isTeacherAccessComplete === "function" ? S.isTeacherAccessComplete() : true;
    var needGtkPick = (role === "GURU" && (!tWaOk || (staffList.length > 0 && !myIdCfg && (!matchedGtk || (st.wakaSchedule && st.wakaSchedule.length > 0 && !dist.weeklySlots.length)))));
    var hasSchedData = (st.wakaSchedule && st.wakaSchedule.length > 0) || (st.substitutes && st.substitutes.length > 0);
    if (role !== "GURU" && !dist.weeklySlots.length && !dist.substituteAssignments.length) {
      host.style.display = "none";
      host.innerHTML = "";
      return;
    }
    if (!needGtkPick && !hasSchedData) {
      host.style.display = "none";
      host.innerHTML = "";
      return;
    }

    var collapsed = false;
    try { collapsed = localStorage.getItem("sim_dist_collapsed") === "1"; } catch (e) {}
    var todaySubs = dist.substituteAssignments.filter(function (x) { return x.isToday; });
    var html = '<div class="teacher-dist-card">';
    html += '<div class="teacher-dist-head">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
      '<span class="badge badge-ok">JADWAL TERDISTRIBUSI WAKA</span>' +
      '<strong>' + (dist.teacherName ? S.esc(dist.teacherName) : "Jadwal Mengajar Guru") + '</strong>' +
      (tRec && tRec.phone ? '<span class="badge" style="background:rgba(15,118,110,0.12);color:var(--accent);">WA: ' + S.esc(tRec.phone) + '</span>' : (role === "GURU" ? '<span class="badge" style="background:var(--warn-soft);color:#b45309;">WA Guru Belum Lengkap</span>' : '')) +
      '<span style="font-size:0.78rem;color:var(--text-muted);">' + S.esc(dist.todayName + " • " + dist.activePresetLabel) + ' &bull; Total Beban: <strong>' + dist.totalJp + ' JP/mgg</strong></span>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
      (dist.weeklySlots.length ? '<button type="button" class="btn-outline btn-sm" id="btnDistWeeklyPdf">' + I.get("printer", 13) + ' Jadwal Sepekan PDF</button>' : '') +
      '<button type="button" class="btn-outline btn-sm" id="btnDistOpenWaka">Lihat Jadwal Lengkap</button>' +
      '<button type="button" class="btn-outline btn-sm" id="btnDistToggle">' + (collapsed ? "Tampilkan Hari Ini" : "Sembunyikan") + '</button>' +
      '</div></div>';

    if (needGtkPick) {
      html += '<div id="guruDistPickWrap" style="margin-top:10px;padding:9px 11px;border-radius:10px;background:var(--surface);border:1px solid var(--accent);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">' +
        '<div style="font-size:0.8rem;"><strong>Lengkapi Nama &amp; No. WA Aktif Guru (Wajib):</strong> agar jadwal dari Waka, tanda tangan NIP &amp; kontak wali kelas selalu sinkron.</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        (staffList.length
          ? '<select id="distQuickGtkSel" class="select" style="min-width:200px;">' +
            '<option value="">-- Pilih Nama Anda dari Daftar GTK --</option>' +
            staffList.map(function (m) {
              var sel = matchedGtk && matchedGtk.id === m.id;
              return '<option value="' + S.esc(m.id) + '"' + (sel ? ' selected' : '') + '>' + S.esc(m.name) + (m.subject ? ' • ' + S.esc(m.subject) : '') + '</option>';
            }).join("") +
            '</select>'
          : '<input id="distQuickTeacherName" class="input" style="min-width:190px;" value="' + S.esc((tRec && tRec.name) || "") + '" placeholder="Nama Lengkap Guru..." />') +
        '<input id="distQuickGtkWa" class="input" style="min-width:165px;" value="' + S.esc((tRec && tRec.phone) || "") + '" placeholder="No. WA Aktif (0812xxxx)" />' +
        '<button type="button" class="btn-primary btn-sm" id="btnDistQuickGtkApply">Simpan &amp; Aktifkan</button></div></div>';
    }

    if (!collapsed) {
      if (todaySubs.length) {
        html += '<div class="teacher-dist-grid">' + todaySubs.map(function (sb) {
          return '<div class="teacher-slot-pill is-sub">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;"><span class="badge badge-warn">TUGAS PENGGANTI</span><small style="font-weight:700;">' + S.esc(sb.timeRange || sb.periodLabel) + '</small></div>' +
            '<div><strong>' + S.esc(sb.className + " • " + sb.subject) + '</strong><div style="font-size:0.76rem;color:var(--text-muted);">Menggantikan: ' + S.esc(sb.absentTeacher) + ' (' + S.esc(sb.reason || "Izin") + ')</div></div>' +
            '<div class="teacher-slot-actions">' +
            '<button type="button" class="btn-outline btn-sm" data-dist-jrn-cls="' + S.esc(sb.className) + '" data-dist-jrn-subj="' + S.esc(sb.subject) + '" data-dist-jrn-p="' + S.esc(sb.periodLabel) + '">Isi Jurnal</button>' +
            '<button type="button" class="btn-outline btn-sm" data-dist-att="' + S.esc(sb.className) + '">Absen</button>' +
            '</div></div>';
        }).join("") + '</div>';
      }
      if (dist.todaySlots.length) {
        html += '<div class="teacher-dist-grid">' + dist.todaySlots.map(function (sl) {
          var jpLbl = "JP " + sl.period + (sl.jp > 1 ? "–" + (Number(sl.period) + Number(sl.jp) - 1) : "");
          return '<div class="teacher-slot-pill">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center;"><span class="badge">' + S.esc(jpLbl + " • " + sl.timeRange) + '</span>' + (sl.room ? '<small style="color:var(--text-muted)">' + S.esc(sl.room) + '</small>' : '') + '</div>' +
            '<div><strong>' + S.esc(sl.className + " — " + sl.subject) + '</strong></div>' +
            '<div class="teacher-slot-actions">' +
            '<button type="button" class="btn-primary btn-sm" data-dist-jrn-cls="' + S.esc(sl.className) + '" data-dist-jrn-subj="' + S.esc(sl.subject) + '" data-dist-jrn-p="' + S.esc(jpLbl) + '">Isi Jurnal</button>' +
            '<button type="button" class="btn-outline btn-sm" data-dist-att="' + S.esc(sl.className) + '">Absen</button>' +
            '<button type="button" class="btn-outline btn-sm" data-dist-grd="' + S.esc(sl.className) + '">Nilai</button>' +
            '</div></div>';
        }).join("") + '</div>';
      } else if (dist.weeklySlots.length) {
        html += '<div style="font-size:0.8rem;color:var(--text-muted);margin-top:8px;">Tidak ada jam mengajar terjadwal untuk <strong>' + S.esc(dist.teacherName) + '</strong> pada hari <strong>' + S.esc(dist.todayName) + '</strong> (' + dist.weeklySlots.length + ' sesi aktif pada hari lain minggu ini).</div>';
      } else if (hasSchedData && !needGtkPick) {
        html += '<div style="font-size:0.8rem;color:var(--text-muted);margin-top:8px;">Belum ada slot jadwal Waka atas nama <strong>' + S.esc(dist.teacherName || "Anda") + '</strong> pada periode ' + S.esc(st.school.semester + " " + st.school.academicYear) + '. Pastikan nama guru di jadwal Waka sama dengan nama GTK Anda.</div>';
      }
    }

    html += '</div>';
    host.style.display = "block";
    host.innerHTML = html;

    host.querySelector("#btnDistToggle")?.addEventListener("click", function () {
      var nxt = !collapsed;
      try { localStorage.setItem("sim_dist_collapsed", nxt ? "1" : "0"); } catch (e) {}
      renderTeacherDistributionBanner();
    });
    host.querySelector("#btnDistOpenWaka")?.addEventListener("click", function () {
      wsCtx.wakaMyTeacherOnly = true;
      openWorkspace("waka", "jadwal", true);
    });
    host.querySelector("#distQuickGtkSel")?.addEventListener("change", function () {
      var val = (host.querySelector("#distQuickGtkSel") || {}).value;
      var chosen = staffList.find(function (m) { return m.id === val; });
      var waInp = host.querySelector("#distQuickGtkWa");
      if (chosen && waInp && chosen.phone) waInp.value = chosen.phone;
    });
    host.querySelector("#btnDistQuickGtkApply")?.addEventListener("click", function () {
      var selEl = host.querySelector("#distQuickGtkSel");
      var nameInp = host.querySelector("#distQuickTeacherName");
      var waInp = host.querySelector("#distQuickGtkWa");
      var val = selEl ? selEl.value : "";
      var chosen = staffList.find(function (m) { return m.id === val; });
      var typedName = nameInp ? nameInp.value.trim() : "";
      var waRaw = waInp ? waInp.value.trim() : "";
      if (typeof S.completeTeacherPortalAccess === "function") {
        var res = S.completeTeacherPortalAccess({
          staffId: chosen ? chosen.id : "",
          teacherName: chosen ? chosen.name : typedName,
          teacherNip: chosen ? chosen.nip : "",
          waNumber: waRaw
        });
        if (!res.ok) {
          if (typeof SimUI !== "undefined") SimUI.toast("Data Guru Belum Lengkap", res.error, "PERINGATAN");
          return;
        }
        if (typeof SimUI !== "undefined") SimUI.toast("Identitas & WA Diaktifkan", "Jadwal & No. WA untuk " + res.teacher.name + " tersimpan & disinkronkan.", "JADWAL");
        renderWorkspace();
        return;
      }
      if (!chosen) return;
      if (ub && typeof ub.setMyTeacherIdentity === "function") ub.setMyTeacherIdentity(chosen);
      else S.mutate(function (s) { s.school.teacherName = chosen.name; s.school.teacherNip = chosen.nip || "-"; });
      if (typeof SimUI !== "undefined") SimUI.toast("Identitas Diaktifkan", "Jadwal mengajar untuk " + chosen.name + " langsung ditampilkan.", "JADWAL");
      renderWorkspace();
    });
    host.querySelectorAll("[data-dist-jrn-cls]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var rawP = String(btn.getAttribute("data-dist-jrn-p") || "").replace(/^(?:JP|Jam)\s*(?:ke[- ]*)?/i, "").replace(/–/g, "-").trim();
        openWithPrefill("habits_wali", "jurnal", {
          editJrnId: null,
          journalPrefill: {
            date: S.todayIso(),
            className: btn.getAttribute("data-dist-jrn-cls") || "",
            lessonHour: rawP || "1-2",
            subject: btn.getAttribute("data-dist-jrn-subj") || ""
          }
        });
      });
    });
    host.querySelectorAll("[data-dist-att]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openWithPrefill("attendance", "daily", { attClass: btn.getAttribute("data-dist-att") });
      });
    });
    host.querySelectorAll("[data-dist-grd]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openWithPrefill("gradebook", "rekap", { grdClass: btn.getAttribute("data-dist-grd") });
      });
    });
    host.querySelector("#btnDistWeeklyPdf")?.addEventListener("click", function () {
      var wb = st.wakaBell || {};
      var tbl = '<p><strong>Guru Pengampu:</strong> ' + S.esc(dist.teacherName || "-") + ' &bull; <strong>NIP:</strong> ' + S.esc(dist.nip || "-") + ' &bull; <strong>Total Beban:</strong> ' + dist.totalJp + ' JP/minggu</p>' +
        '<table class="rpt"><thead><tr><th>Hari</th><th>Jam ke- &amp; Waktu Bel</th><th>Kelas</th><th>Mata Pelajaran</th><th>Ruang</th><th>Jml JP</th></tr></thead><tbody>' +
        dist.weeklySlots.map(function (w) {
          return '<tr><td><strong>' + S.esc(w.day) + '</strong></td><td>JP ' + w.period + (w.jp > 1 ? '–' + (Number(w.period) + Number(w.jp) - 1) : '') + ' (' + S.esc(S.timeRangeForWakaEntry(w, wb)) + ')</td><td>' + S.esc(w.className) + '</td><td>' + S.esc(w.subject) + '</td><td>' + S.esc(w.room || "-") + '</td><td>' + w.jp + '</td></tr>';
        }).join("") + '</tbody></table>';
      S.openPrintReport({
        title: "Jadwal Mengajar Guru — " + (st.school.semester || "Ganjil") + " TP " + (st.school.academicYear || "2026/2027"),
        docType: "JADWAL PERSONAL GURU",
        signerRole: "Guru Mata Pelajaran",
        landscape: true,
        bodyHtml: tbl
      });
    });
  }

  var periodModal = document.getElementById("periodModalBackdrop");
  function refreshPeriodModalContents() {
    var box = document.getElementById("periodVaultSummaryBox");
    var pCtx = typeof S.getPeriodContext === "function" ? S.getPeriodContext() : null;
    if (!box || !pCtx) return;
    var canManagePer = typeof S.canRole === "function" ? S.canRole("managePeriod") : true;
    var curAy = pCtx.view.academicYear;
    var pmAy = document.getElementById("pmAy");
    var pmSem = document.getElementById("pmSem");
    var pmSetAct = document.getElementById("pmSetActive");
    var pmSetWrap = document.getElementById("pmSetActiveWrap");
    if (pmAy && !pmAy.value) pmAy.value = curAy;
    if (pmSem && !pmSem.dataset.userTouched) pmSem.value = pCtx.view.semester === "Ganjil" ? "Genap" : "Ganjil";
    if (pmSetWrap) pmSetWrap.style.display = canManagePer ? "flex" : "none";
    if (pmSetAct) pmSetAct.checked = canManagePer;

    box.innerHTML = '<div style="font-size:0.78rem;font-weight:700;margin-bottom:6px;">Riwayat Semester &amp; Tahun Pelajaran Tersimpan (' + pCtx.periods.length + ')</div>' +
      '<div style="max-height:200px;overflow-y:auto;">' +
      pCtx.periods.map(function (p) {
        return '<div class="period-vault-row ' + (p.isViewing ? "is-viewing" : "") + '">' +
          '<div><strong>TP ' + S.esc(p.academicYear) + ' • ' + S.esc(p.semester) + '</strong> ' +
          (p.isActive ? '<span class="badge badge-ok">Aktif</span> ' : '') +
          (p.isViewing ? '<span class="badge">Dibuka</span> ' : '') +
          (p.archived ? '<span class="badge badge-warn">Arsip</span>' : '') +
          '<div style="font-size:0.72rem;color:var(--text-muted);">Siswa ' + p.stats.students + ' • Nilai ' + p.stats.grades + ' • Jurnal ' + p.stats.journals + ' • Jadwal ' + p.stats.schedule + ' • Dok ' + p.stats.documents + (p.stats.agendas ? (' • Agenda ' + p.stats.agendas) : '') + (p.stats.letters ? (' • Surat ' + p.stats.letters) : '') + '</div></div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          (!p.isViewing ? '<button type="button" class="btn-outline btn-sm" data-pm-open="' + S.esc(p.key) + '">Buka</button>' : '') +
          (!p.isActive && canManagePer ? '<button type="button" class="btn-primary btn-sm" data-pm-act="' + S.esc(p.key) + '">Aktifkan</button>' : '') +
          '</div></div>';
      }).join("") + '</div>';

    box.querySelectorAll("[data-pm-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-pm-open").split("|");
        S.switchPeriodView(parts[0], parts[1], { setAsActive: false });
        if (typeof SimUI !== "undefined") SimUI.toast("Periode Dibuka", parts[1] + " " + parts[0] + " dipulihkan penuh ke layar.", "PERIODE");
        closePeriodManagerModal();
      });
    });
    box.querySelectorAll("[data-pm-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-pm-act").split("|");
        S.switchPeriodView(parts[0], parts[1], { setAsActive: true });
        if (typeof SimUI !== "undefined") SimUI.toast("Periode Aktif", parts[1] + " " + parts[0] + " kini aktif untuk seluruh sekolah.", "AKTIF");
        closePeriodManagerModal();
      });
    });
    syncPmYearVisibility();
  }

  function syncPmYearVisibility() {
    var pmAy = document.getElementById("pmAy");
    var wrap = document.getElementById("pmStuWrap");
    if (!pmAy || !wrap || typeof S.normalizeAcademicYear !== "function") return;
    var st = S.getState();
    var targetAy = S.normalizeAcademicYear(pmAy.value || "");
    var curAy = S.normalizeAcademicYear(st.school.academicYear || "2026/2027");
    var existsInVault = Boolean(st.yearVault && st.yearVault[targetAy]);
    wrap.style.display = (targetAy !== curAy && !existsInVault) ? "flex" : "none";
  }

  function openPeriodManagerModal() {
    if (!periodModal) return;
    var pmSem = document.getElementById("pmSem");
    if (pmSem) delete pmSem.dataset.userTouched;
    var pmAy = document.getElementById("pmAy");
    if (pmAy) pmAy.value = (S.getState().school && S.getState().school.academicYear) || "2026/2027";
    refreshPeriodModalContents();
    periodModal.classList.add("is-open");
  }
  function closePeriodManagerModal() { if (periodModal) periodModal.classList.remove("is-open"); }
  global.SimOpenPeriodManager = openPeriodManagerModal;

  document.getElementById("wsPeriodManageBtn")?.addEventListener("click", openPeriodManagerModal);
  document.getElementById("periodModalClose")?.addEventListener("click", closePeriodManagerModal);
  document.getElementById("periodModalCancel")?.addEventListener("click", closePeriodManagerModal);
  document.getElementById("wsPeriodSelect")?.addEventListener("change", function () {
    var v = this.value;
    if (v === "__MANAGE__") {
      renderPeriodControls();
      openPeriodManagerModal();
      return;
    }
    var parts = v.split("|");
    if (parts.length === 2) {
      S.switchPeriodView(parts[0], parts[1], { setAsActive: false });
      if (typeof SimUI !== "undefined") SimUI.toast("Periode Tampil Diganti", "Membuka TP " + parts[0] + " Semester " + parts[1] + ".", "PERIODE");
    }
  });
  document.getElementById("pmAy")?.addEventListener("input", syncPmYearVisibility);
  document.getElementById("pmSem")?.addEventListener("change", function () { this.dataset.userTouched = "1"; });
  document.getElementById("btnPmQuickGanjil")?.addEventListener("click", function () {
    var st = S.getState();
    document.getElementById("pmAy").value = st.school.academicYear || "2026/2027";
    document.getElementById("pmSem").value = "Ganjil";
    syncPmYearVisibility();
  });
  document.getElementById("btnPmQuickGenap")?.addEventListener("click", function () {
    var st = S.getState();
    document.getElementById("pmAy").value = st.school.academicYear || "2026/2027";
    document.getElementById("pmSem").value = "Genap";
    syncPmYearVisibility();
  });
  document.getElementById("btnPmQuickNextTp")?.addEventListener("click", function () {
    var st = S.getState();
    document.getElementById("pmAy").value = S.nextAcademicYearLabel(st.school.academicYear || "2026/2027");
    document.getElementById("pmSem").value = "Ganjil";
    syncPmYearVisibility();
  });
  document.getElementById("periodSwitchForm")?.addEventListener("submit", function (e) {
    e.preventDefault();
    var ay = document.getElementById("pmAy").value.trim();
    var sem = document.getElementById("pmSem").value;
    var canManagePer = typeof S.canRole === "function" ? S.canRole("managePeriod") : true;
    var setAct = canManagePer && !!document.getElementById("pmSetActive")?.checked;
    var res = S.switchPeriodView(ay, sem, {
      setAsActive: setAct,
      studentMode: (document.getElementById("pmStuMode") || {}).value || "promote",
      copySchedule: !!document.getElementById("pmCopySched")?.checked,
      copyQuestions: !!document.getElementById("pmCopyQ")?.checked,
      copyDocuments: !!document.getElementById("pmCopyDocs")?.checked
    });
    closePeriodManagerModal();
    var msg = res.createdNew
      ? ("Periode baru " + sem + " " + S.normalizeAcademicYear(ay) + " dibuka — data periode sebelumnya disembunyikan aman di Brankas Periode" + (res.promoted ? " (" + res.promoted + " siswa naik kelas, " + res.graduated + " lulus)." : "."))
      : ("Seluruh data " + sem + " " + S.normalizeAcademicYear(ay) + " dipulihkan kembali dari Brankas Periode.");
    if (typeof SimUI !== "undefined") SimUI.toast("Lintas Semester & TP", msg, setAct ? "AKTIF" : "ARSIP");
  });

  global.SimOpenWorkspace = openWorkspace;
  global.SimRenderWorkspace = renderWorkspace;

  // =========================================================================
  // THEME & ACCENT
  // =========================================================================
  var htmlEl = document.documentElement;
  function applyTheme(theme) {
    var isDark = theme !== "light";
    htmlEl.setAttribute("data-theme", isDark ? "dark" : "light");
    var lbl = document.getElementById("themeToggleLabel");
    var cTit = document.getElementById("themeCardTitle");
    var cDesc = document.getElementById("themeCardDesc");
    var cBtn = document.getElementById("themeCardBtnLabel");
    if (lbl) lbl.textContent = isDark ? "Mode Terang" : "Mode Gelap";
    if (cTit) cTit.textContent = isDark ? "Mode Gelap Malam Aktif" : "Mode Terang Siang Aktif";
    if (cDesc) cDesc.textContent = isDark ? "Kontras rendah cahaya untuk kenyamanan menyusun perangkat ajar di malam hari." : "Tampilan bersih dan cerah seperti kertas editorial untuk aktivitas kerja siang hari.";
    if (cBtn) cBtn.textContent = isDark ? "Beralih ke Terang" : "Beralih ke Gelap";
    try { localStorage.setItem("ajarmerdeka_theme", isDark ? "dark" : "light"); } catch (e) {}
  }

  applyTheme((function () { try { return localStorage.getItem("ajarmerdeka_theme") || "light"; } catch (e) { return "light"; } })());
  htmlEl.setAttribute("data-accent", S.getState().accentTheme || "teal");

  [document.getElementById("themeToggleBtn"), document.getElementById("themeCardToggleBtn"), document.getElementById("overflowThemeBtn")].filter(Boolean).forEach(function (b) {
    b.addEventListener("click", function () {
      applyTheme(htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  });

  // Topbar Overflow Menu (Mobile-Friendly Smart Navigation)
  var overflowBtn = document.getElementById("navOverflowBtn");
  var overflowMenu = document.getElementById("navOverflowMenu");
  if (overflowBtn && overflowMenu) {
    overflowBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      overflowMenu.classList.toggle("is-open");
    });
    document.addEventListener("click", function (e) {
      if (!overflowMenu.contains(e.target) && e.target !== overflowBtn) overflowMenu.classList.remove("is-open");
    });
    overflowMenu.querySelectorAll("a, button").forEach(function (item) {
      item.addEventListener("click", function () { overflowMenu.classList.remove("is-open"); });
    });
  }

  // Hero Typing Effect
  var phrases = [
    "RPP+ & LKPD Pro+ Deep Learning",
    "Buku Nilai KKTP & Katrol 5 Metode",
    "Ujian Online CBT & Koreksi LJK",
    "Presensi QR + Matriks 1–31 & WA Ortu",
    "Waka Akademik Anti-Bentrok 3-Arah",
    "Tata Usaha, Kas BOS & Surat Kop Resmi"
  ];
  var typingEl = document.getElementById("typingText");
  var pIdx = 0, cIdx = 0, deleting = false;
  function tickTyping() {
    if (!typingEl) return;
    var ph = phrases[pIdx];
    if (!deleting) {
      cIdx++;
      typingEl.textContent = ph.slice(0, cIdx);
      if (cIdx === ph.length) { deleting = true; setTimeout(tickTyping, 1600); return; }
      setTimeout(tickTyping, 62);
    } else {
      cIdx--;
      typingEl.textContent = ph.slice(0, cIdx);
      if (cIdx === 0) { deleting = false; pIdx = (pIdx + 1) % phrases.length; setTimeout(tickTyping, 280); return; }
      setTimeout(tickTyping, 34);
    }
  }
  tickTyping();

  // =========================================================================
  // MULTI-SCHOOL IDENTITY SYNC & AVATAR
  // =========================================================================
  var avatarInput = document.getElementById("avatarNameInput");
  var avatarBadge = document.getElementById("avatarBadge");
  var avatarDisplayName = document.getElementById("avatarDisplayName");
  var avatarMeta = document.getElementById("avatarMeta");
  var avatarPhotoInput = document.getElementById("avatarPhotoInput");
  var avatarPhotoRemoveBtn = document.getElementById("avatarPhotoRemoveBtn");
  var avatarShowInMitraChk = document.getElementById("avatarShowInMitraChk");
  var avatarShowLabelChk = document.getElementById("avatarShowLabelChk");
  var mitraGalleryAddInput = document.getElementById("mitraGalleryAddInput");
  var mitraGalleryListEl = document.getElementById("mitraGalleryList");
  var PHOTO_IN_MITRA_KEY = "sim_photo_in_mitra_v1";
  var MITRA_LABEL_KEY = "sim_mitra_show_label_v1";
  var MITRA_FRAME_KEY = "sim_mitra_frame_theme_v1";
  var MITRA_GALLERY_KEY = "sim_mitra_gallery_v1";
  var MAX_MITRA_GALLERY = 6;
  var teacherPhoto = null;
  var showPhotoInMitra = true;
  var showMitraLabel = true;
  var mitraFrameTheme = "gold";
  var mitraGallery = [];

  function loadMitraShowcasePrefs() {
    teacherPhoto = null;
    mitraGallery = [];
    showPhotoInMitra = true;
    showMitraLabel = true;
    mitraFrameTheme = "gold";
    try {
      var storedP = localStorage.getItem(S.PHOTO_KEY);
      if (isSafeImg(storedP)) teacherPhoto = storedP;
      if (localStorage.getItem(PHOTO_IN_MITRA_KEY) === "0") showPhotoInMitra = false;
      if (localStorage.getItem(MITRA_LABEL_KEY) === "0") showMitraLabel = false;
      var ft = String(localStorage.getItem(MITRA_FRAME_KEY) || "gold");
      if (ft === "gold" || ft === "cyan" || ft === "merdeka") mitraFrameTheme = ft;
      var rawGal = localStorage.getItem(MITRA_GALLERY_KEY);
      if (rawGal) {
        var parsedGal = JSON.parse(rawGal);
        if (Array.isArray(parsedGal)) {
          mitraGallery = parsedGal.filter(function (g) { return g && isSafeImg(g.photo); }).slice(0, MAX_MITRA_GALLERY);
        }
      }
    } catch (e) {}
    if (avatarShowInMitraChk) avatarShowInMitraChk.checked = showPhotoInMitra;
    if (avatarShowLabelChk) avatarShowLabelChk.checked = showMitraLabel;
    if (avatarBadge) avatarBadge.setAttribute("data-mitra-frame", mitraFrameTheme);
    document.querySelectorAll(".mitra-frame-btn[data-frame-theme]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-frame-theme") === mitraFrameTheme);
    });
  }
  loadMitraShowcasePrefs();

  function notifyMitraCloudSync() {
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === "function") {
      try { global.UnifiedBridge.notifyExternalChange("mitraShowcase"); } catch (e) {}
    }
  }

  function saveMitraGallery() {
    try { localStorage.setItem(MITRA_GALLERY_KEY, JSON.stringify(mitraGallery.slice(0, MAX_MITRA_GALLERY))); } catch (e) {}
  }

  function renderMitraGalleryChips() {
    if (!mitraGalleryListEl) return;
    if (!mitraGallery.length) {
      mitraGalleryListEl.innerHTML = '<span style="font-size:0.72rem;color:var(--text-muted);">Belum ada foto GTK tambahan</span>';
      return;
    }
    mitraGalleryListEl.innerHTML = mitraGallery.map(function (item, idx) {
      var nm = S.esc(item.name || ("GTK " + (idx + 1)));
      return '<span class="mitra-gal-chip" data-gal-idx="' + idx + '">' +
        '<img src="' + item.photo + '" alt="' + nm + '" />' +
        '<span class="mitra-gal-name" data-gal-rename="' + idx + '" title="Klik untuk ubah nama pita">' + nm + '</span>' +
        '<button type="button" class="mitra-gal-del" data-gal-del="' + idx + '" title="Hapus dari parade sinar">&times;</button>' +
      '</span>';
    }).join("");
    mitraGalleryListEl.querySelectorAll("[data-gal-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-gal-del"));
        if (!isNaN(i) && i >= 0 && i < mitraGallery.length) {
          mitraGallery.splice(i, 1);
          saveMitraGallery();
          renderMitraGalleryChips();
          syncTeacherPhotoInMitraStage();
          notifyMitraCloudSync();
        }
      });
    });
    mitraGalleryListEl.querySelectorAll("[data-gal-rename]").forEach(function (sp) {
      sp.addEventListener("click", function () {
        var i = Number(sp.getAttribute("data-gal-rename"));
        if (isNaN(i) || !mitraGallery[i] || typeof global.prompt !== "function") return;
        var next = global.prompt("Ubah nama pada pita terbang:", mitraGallery[i].name || "");
        if (next === null) return;
        mitraGallery[i].name = String(next).trim().slice(0, 32) || ("GTK " + (i + 1));
        saveMitraGallery();
        renderMitraGalleryChips();
        syncTeacherPhotoInMitraStage();
        notifyMitraCloudSync();
      });
    });
  }

  function ensureDynamicMitraKeyframes(totalSlots) {
    if (typeof document === "undefined" || !document.head) return;
    var sid = "fwMitraDynamicKf";
    var styleEl = document.getElementById(sid);
    if (totalSlots <= 4) {
      if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
      return;
    }
    var dur = totalSlots * 8;
    var pShowEnd = Math.min(92, (8.1 / dur) * 100);
    var p1 = +(pShowEnd * 0.11).toFixed(2);
    var p2 = +(pShowEnd * 0.33).toFixed(2);
    var p3 = +(pShowEnd * 0.50).toFixed(2);
    var p4 = +(pShowEnd * 0.67).toFixed(2);
    var p5 = +(pShowEnd * 0.85).toFixed(2);
    var p6 = +(pShowEnd).toFixed(2);
    var pi1 = +((0.68 / dur) * 100).toFixed(2);
    var pi2 = +((1.56 / dur) * 100).toFixed(2);
    var pi3 = +((2.40 / dur) * 100).toFixed(2);
    var cssTxt =
      "@keyframes fwLogoGlideLRDyn{" +
        "0%{opacity:0;transform:translate3d(-12vw,calc(-50% + 5px),0) scale(.76) rotate(-7deg)}" +
        p1 + "%{opacity:1;transform:translate3d(8vw,calc(-50% - 4px),0) scale(1) rotate(-3deg)}" +
        p2 + "%{opacity:1;transform:translate3d(28vw,calc(-50% + 4px),0) scale(1.07) rotate(2deg)}" +
        p3 + "%{opacity:1;transform:translate3d(49vw,calc(-50% - 5px),0) scale(1.12) rotate(0deg)}" +
        p4 + "%{opacity:1;transform:translate3d(70vw,calc(-50% + 4px),0) scale(1.06) rotate(-2deg)}" +
        p5 + "%{opacity:1;transform:translate3d(90vw,calc(-50% - 4px),0) scale(.98) rotate(3deg)}" +
        p6 + "%{opacity:0;transform:translate3d(110vw,calc(-50% + 5px),0) scale(.76) rotate(7deg)}" +
        "100%{opacity:0;transform:translate3d(110vw,-50%,0) scale(.76)}" +
      "}" +
      "@keyframes fwLogoGlideRLDyn{" +
        "0%{opacity:0;transform:translate3d(110vw,calc(-50% + 5px),0) scale(.76) rotate(7deg)}" +
        p1 + "%{opacity:1;transform:translate3d(90vw,calc(-50% - 4px),0) scale(1) rotate(3deg)}" +
        p2 + "%{opacity:1;transform:translate3d(70vw,calc(-50% + 4px),0) scale(1.07) rotate(-2deg)}" +
        p3 + "%{opacity:1;transform:translate3d(49vw,calc(-50% - 5px),0) scale(1.12) rotate(0deg)}" +
        p4 + "%{opacity:1;transform:translate3d(28vw,calc(-50% + 4px),0) scale(1.06) rotate(2deg)}" +
        p5 + "%{opacity:1;transform:translate3d(8vw,calc(-50% - 4px),0) scale(.98) rotate(-3deg)}" +
        p6 + "%{opacity:0;transform:translate3d(-12vw,calc(-50% + 5px),0) scale(.76) rotate(-7deg)}" +
        "100%{opacity:0;transform:translate3d(-12vw,-50%,0) scale(.76)}" +
      "}" +
      "@keyframes fwInterludePopDyn{" +
        "0%{opacity:0;transform:translate(-50%,-50%) scale(.1) rotate(0deg)}" +
        pi1 + "%{opacity:1;transform:translate(-50%,-50%) scale(1.05) rotate(28deg)}" +
        pi2 + "%{opacity:.72;transform:translate(-50%,-50%) scale(1.42) rotate(56deg)}" +
        pi3 + "%{opacity:0;transform:translate(-50%,-50%) scale(1.62) rotate(78deg)}" +
        "100%{opacity:0;transform:translate(-50%,-50%) scale(.1)}" +
      "}";
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = sid;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = cssTxt;
  }

  function syncTeacherPhotoInMitraStage() {
    var stage = document.querySelector("#mitra .fw-logo-stage");
    if (!stage) return;
    if (avatarBadge) avatarBadge.setAttribute("data-mitra-frame", mitraFrameTheme);
    var teacherEntries = [];
    if (showPhotoInMitra) {
      if (isSafeImg(teacherPhoto)) {
        var gName = (avatarInput && avatarInput.value.trim()) || ((S.getState && S.getState().school && S.getState().school.teacherName) || "Guru");
        teacherEntries.push({ name: gName, photo: teacherPhoto, isPrimary: true });
      }
      mitraGallery.forEach(function (g) {
        if (g && isSafeImg(g.photo)) teacherEntries.push({ name: g.name || "GTK", photo: g.photo, isPrimary: false });
      });
    }
    var baseLogos = [
      { cls: "fw-lg-1", src: "assets/logos/kab-mojokerto.png", alt: "Logo Kabupaten Mojokerto" },
      { cls: "fw-lg-2", src: "assets/logos/dies-natalis-44.png", alt: "Logo Dies Natalis ke-44 SMPN 1 Gondang" },
      { cls: "fw-lg-3", src: "assets/logos/smpn1-gondang.png", alt: "Logo SMPN 1 Gondang" }
    ];
    var totalSlots = baseLogos.length + teacherEntries.length;
    var hasExtra = teacherEntries.length > 0;
    stage.classList.toggle("has-teacher-photo", totalSlots === 4);
    stage.classList.toggle("has-multi-teacher", totalSlots > 4);
    ensureDynamicMitraKeyframes(totalSlots);

    var interludeColors = [
      { left: "26%", c1: "#fde047", c2: "#fb7185" },
      { left: "50%", c1: "#38bdf8", c2: "#a855f7" },
      { left: "74%", c1: "#34d399", c2: "#facc15" },
      { left: "36%", c1: "#38bdf8", c2: "#fbbf24" }
    ];
    var frameCls = "fw-frame-" + mitraFrameTheme;
    var html = "";
    var dur = totalSlots * 8;
    for (var i = 0; i < totalSlots; i++) {
      var isEven = (i % 2 === 0);
      var animStyle = "";
      if (totalSlots > 4) {
        animStyle = ' style="animation:' + (isEven ? "fwLogoGlideLRDyn" : "fwLogoGlideRLDyn") + " " + dur + 's cubic-bezier(0.37,0,0.63,1) ' + (i * 8) + 's infinite;"';
      }
      if (i < baseLogos.length) {
        var b = baseLogos[i];
        html += '<span class="fw-logo-glide ' + b.cls + '"' + animStyle + '><img src="' + b.src + '" alt="' + b.alt + '" decoding="async" /></span>';
      } else {
        var te = teacherEntries[i - baseLogos.length];
        var idAttr = (i === baseLogos.length) ? ' id="fwTeacherGlide"' : '';
        var imgIdAttr = (i === baseLogos.length) ? ' id="fwTeacherGlideImg"' : '';
        var pillHtml = (showMitraLabel && te.name) ? '<span class="fw-teacher-pill">' + S.esc(te.name) + '</span>' : '';
        html += '<span' + idAttr + ' class="fw-logo-glide fw-lg-4 fw-logo-teacher ' + frameCls + '"' + animStyle + '><img' + imgIdAttr + ' src="' + te.photo + '" alt="Foto ' + S.esc(te.name) + '" decoding="async" />' + pillHtml + '</span>';
      }
    }
    if (!hasExtra) {
      html += '<span id="fwTeacherGlide" class="fw-logo-glide fw-lg-4 fw-logo-teacher ' + frameCls + '" style="display:none;"><img id="fwTeacherGlideImg" src="" alt="Foto Guru" decoding="async" /></span>';
    }
    for (var j = 0; j < totalSlots; j++) {
      var ic = interludeColors[j % interludeColors.length];
      var siCls = "fw-star-interlude fw-si" + (j + 1);
      if (totalSlots > 4) {
        html += '<span class="' + siCls + '" style="left:' + ic.left + ';--si-c1:' + ic.c1 + ';--si-c2:' + ic.c2 + ';animation-name:fwInterludePopDyn;animation-duration:' + dur + 's;animation-delay:' + (j * 8 + 7) + 's;"></span>';
      } else if (j < 3 || hasExtra) {
        html += '<span class="' + siCls + '"></span>';
      } else {
        html += '<span class="fw-star-interlude fw-si4" style="display:none;"></span>';
      }
    }
    stage.innerHTML = html;
  }

  global.SimRefreshMitraShowcase = function (reloadFromStorage) {
    if (reloadFromStorage) loadMitraShowcasePrefs();
    renderMitraGalleryChips();
    updateAvatar();
  };

  function computeInitials(name) {
    var parts = (name || "").split(/[\s,]+/).map(function (s) { return s.replace(/[^a-zA-Z0-9]/g, "").trim(); }).filter(Boolean);
    if (!parts.length) return "SM";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function updateAvatar() {
    if (!avatarInput || !avatarBadge) return;
    var val = avatarInput.value.trim();
    var ini = computeInitials(val);
    if (avatarDisplayName) avatarDisplayName.textContent = val || "Nama Belum Diisi";
    avatarBadge.textContent = "";
    if (isSafeImg(teacherPhoto)) {
      var img = document.createElement("img");
      img.src = teacherPhoto;
      img.alt = "Foto Guru";
      img.style.width = "100%"; img.style.height = "100%"; img.style.objectFit = "cover";
      avatarBadge.appendChild(img);
      if (avatarMeta) avatarMeta.textContent = "Foto profil aktif • Inisial cadangan: " + ini;
      if (avatarPhotoRemoveBtn) avatarPhotoRemoveBtn.style.display = "inline-flex";
    } else {
      avatarBadge.textContent = ini;
      if (avatarMeta) avatarMeta.textContent = "Inisial otomatis: " + ini;
      if (avatarPhotoRemoveBtn) avatarPhotoRemoveBtn.style.display = "none";
    }
    syncTeacherPhotoInMitraStage();
  }

  if (avatarPhotoInput) {
    avatarPhotoInput.addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file || !file.type.startsWith("image/") || file.size > MAX_IMG_BYTES) return;
      var r = new FileReader();
      r.onload = function (ev) {
        var im = new Image();
        im.onload = function () {
          var size = 256, side = Math.min(im.width, im.height);
          var c = document.createElement("canvas"); c.width = size; c.height = size;
          c.getContext("2d").drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, size, size);
          teacherPhoto = c.toDataURL("image/jpeg", 0.86);
          try { localStorage.setItem(S.PHOTO_KEY, teacherPhoto); } catch (err) {}
          updateAvatar();
          notifyMitraCloudSync();
        };
        im.src = String(ev.target.result);
      };
      r.readAsDataURL(file);
    });
  }
  if (avatarPhotoRemoveBtn) {
    avatarPhotoRemoveBtn.addEventListener("click", function () {
      teacherPhoto = null;
      try { localStorage.removeItem(S.PHOTO_KEY); } catch (e) {}
      updateAvatar();
      notifyMitraCloudSync();
    });
  }
  if (avatarShowInMitraChk) {
    avatarShowInMitraChk.addEventListener("change", function () {
      showPhotoInMitra = Boolean(avatarShowInMitraChk.checked);
      try { localStorage.setItem(PHOTO_IN_MITRA_KEY, showPhotoInMitra ? "1" : "0"); } catch (e) {}
      syncTeacherPhotoInMitraStage();
      notifyMitraCloudSync();
      if (typeof showToast === "function") {
        showToast("SINAR MITRA", showPhotoInMitra ? "Parade Foto Guru Aktif" : "Parade Foto Guru Disembunyikan", showPhotoInMitra ? "Foto guru ikut terbang bergantian bersama logo & bintang." : "Panggung sinar kembali menampilkan 3 logo resmi.");
      }
    });
  }
  if (avatarShowLabelChk) {
    avatarShowLabelChk.addEventListener("change", function () {
      showMitraLabel = Boolean(avatarShowLabelChk.checked);
      try { localStorage.setItem(MITRA_LABEL_KEY, showMitraLabel ? "1" : "0"); } catch (e) {}
      syncTeacherPhotoInMitraStage();
      notifyMitraCloudSync();
    });
  }
  document.querySelectorAll(".mitra-frame-btn[data-frame-theme]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var th = btn.getAttribute("data-frame-theme") || "gold";
      if (th !== "gold" && th !== "cyan" && th !== "merdeka") return;
      mitraFrameTheme = th;
      try { localStorage.setItem(MITRA_FRAME_KEY, th); } catch (e) {}
      document.querySelectorAll(".mitra-frame-btn[data-frame-theme]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-frame-theme") === th);
      });
      syncTeacherPhotoInMitraStage();
      notifyMitraCloudSync();
    });
  });
  if (mitraGalleryAddInput) {
    mitraGalleryAddInput.addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file || !file.type.startsWith("image/") || file.size > MAX_IMG_BYTES) return;
      if (mitraGallery.length >= MAX_MITRA_GALLERY) {
        if (typeof showToast === "function") showToast("GALERI PENUH", "Maksimal 6 Foto GTK Tambahan", "Hapus salah satu foto galeri terlebih dahulu untuk menambah yang baru.");
        return;
      }
      var r = new FileReader();
      r.onload = function (ev) {
        var im = new Image();
        im.onload = function () {
          var size = 160, side = Math.min(im.width, im.height);
          var c = document.createElement("canvas"); c.width = size; c.height = size;
          c.getContext("2d").drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, size, size);
          var dataUrl = c.toDataURL("image/jpeg", 0.76);
          var baseName = String(file.name || "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 28);
          var labelName = baseName;
          if (typeof global.prompt === "function") {
            var asked = global.prompt("Masukkan nama yang tampil pada pita terbang:", baseName || "GTK SMPN 1 Gondang");
            if (asked !== null && String(asked).trim()) labelName = String(asked).trim().slice(0, 32);
          }
          mitraGallery.push({ id: "mg_" + Date.now(), name: labelName || ("GTK " + (mitraGallery.length + 1)), photo: dataUrl });
          saveMitraGallery();
          renderMitraGalleryChips();
          syncTeacherPhotoInMitraStage();
          notifyMitraCloudSync();
          if (typeof showToast === "function") showToast("GALERI GTK", "Foto Ditambahkan ke Sinar Mitra", (labelName || "GTK") + " ikut terbang bergantian & siap sinkron Cloud GAS.");
        };
        im.src = String(ev.target.result);
      };
      r.readAsDataURL(file);
    });
  }
  renderMitraGalleryChips();
  if (avatarInput) avatarInput.addEventListener("input", updateAvatar);

  function refreshSchoolIdentity() {
    var st = S.getState();
    var sc = st.school || {};
    var schoolName = (sc.schoolName || "").trim();
    var npsn = (sc.npsn || "").trim();
    var teacherName = (sc.teacherName || "").trim();
    var principalName = (sc.principalName || "").trim();
    var hasSchool = Boolean(schoolName);
    var dynamicTitle = schoolName ? ("SIM " + schoolName + " Pro") : (teacherName ? ("SIM " + teacherName + " Pro") : "SIM Sekolah Pro");

    var bt = document.querySelector(".brand-title"); if (bt) bt.textContent = dynamicTitle;
    var ht = document.querySelector(".gradient-text-hero"); if (ht) ht.textContent = dynamicTitle;
    var bs = document.getElementById("brandSub"); if (bs) bs.textContent = hasSchool ? (npsn ? schoolName + " • NPSN " + npsn : schoolName) : "MULTI-SEKOLAH • ATUR IDENTITAS SEKOLAH";
    document.title = dynamicTitle + " — Sistem Informasi Manajemen Sekolah";

    var logo = null;
    try { logo = localStorage.getItem(S.SCHOOL_LOGO_KEY); } catch (e) {}
    var logoImg = document.getElementById("brandLogoImg");
    var schPrev = document.getElementById("schoolLogoPreview");
    var rmLogoBtn = document.getElementById("removeSchoolLogoBtn");
    if (logoImg) logoImg.src = isSafeImg(logo) ? logo : "icons/icon-192.png";
    if (schPrev) schPrev.src = isSafeImg(logo) ? logo : "assets/logo-sekolah.png";
    if (rmLogoBtn) rmLogoBtn.style.display = isSafeImg(logo) ? "inline-flex" : "none";

    var kabLogo = null;
    try { kabLogo = localStorage.getItem(S.SCHOOL_KAB_LOGO_KEY); } catch (e) {}
    var kabPrev = document.getElementById("kabLogoPreview");
    var rmKabBtn = document.getElementById("removeKabLogoBtn");
    if (kabPrev) kabPrev.src = isSafeImg(kabLogo) ? kabLogo : "assets/logo-kab.png";
    if (rmKabBtn) rmKabBtn.style.display = isSafeImg(kabLogo) ? "inline-flex" : "none";

    var heroSchoolText = document.getElementById("heroSchoolText");
    if (heroSchoolText) heroSchoolText.textContent = hasSchool ? schoolName : "semua satuan pendidikan di Indonesia (Multi-Sekolah)";

    var statSchoolLabel = document.getElementById("statSchoolLabel");
    var statSchoolNpsn = document.getElementById("statSchoolNpsn");
    var statSchoolNote = document.getElementById("statSchoolNote");
    if (statSchoolLabel) statSchoolLabel.textContent = hasSchool && npsn ? "NPSN Sekolah" : "Identitas Sekolah";
    if (statSchoolNpsn) statSchoolNpsn.textContent = hasSchool ? (npsn || "Aktif") : "Multi-Sekolah";
    if (statSchoolNote) statSchoolNote.textContent = hasSchool ? schoolName : "Klik untuk atur nama sekolah, NPSN & guru";

    var p1 = document.getElementById("partnerSchoolText1"), p2 = document.getElementById("partnerSchoolText2");
    if (p1) p1.textContent = schoolName || "Multi-Sekolah";
    if (p2) p2.textContent = schoolName || "Multi-Sekolah";

    var metaCode = document.getElementById("editorialMetaCode");
    if (metaCode) {
      metaCode.textContent = "";
      var lines = [
        "// Identitas Sekolah Aktif",
        '"sekolah": ' + JSON.stringify(schoolName || "Mode Multi-Sekolah") + ",",
        '"npsn": ' + JSON.stringify(npsn || "-") + ",",
        '"periode": ' + JSON.stringify((sc.semester || "Ganjil") + " " + (sc.academicYear || "2026/2027")) + ",",
        '"guru": ' + JSON.stringify(teacherName || "-") + ",",
        '"kepsek": ' + JSON.stringify(principalName || "-") + ",",
        '"modulAktif": ' + Ops.ALL_MENUS.length + ",",
        '"versi": ' + JSON.stringify(APP_SERIES)
      ];
      metaCode.textContent = lines.join("\n");
    }

    var sbMeta = document.getElementById("sbSchoolMeta");
    if (sbMeta) sbMeta.textContent = hasSchool ? schoolName : "Mode Multi-Sekolah";
    var footerAttr = document.getElementById("footerAttribution");
    if (footerAttr) footerAttr.textContent = dynamicTitle + " by Ilyas Auliya Alqarany @" + new Date().getFullYear();
    var footerSchool = document.getElementById("footerSchoolLine");
    if (footerSchool) footerSchool.textContent = hasSchool ? (schoolName + (npsn ? " • NPSN: " + npsn : "") + (sc.address ? " • " + sc.address : "")) : "Platform Multi-Sekolah • Permendikdasmen No. 10 & 13/2025 • BSKAP No. 046/H/KR/2025";
    var footerTeacher = document.getElementById("footerTeacherLine");
    if (footerTeacher) {
      var parts = [];
      if (teacherName) parts.push("Guru: " + teacherName + (sc.teacherNip ? " (NIP. " + sc.teacherNip + ")" : ""));
      if (principalName) parts.push("Kepsek: " + principalName + (sc.principalNip ? " (NIP. " + sc.principalNip + ")" : ""));
      footerTeacher.textContent = parts.length ? parts.join(" • ") : "Klik 'Atur Sekolah' untuk mengatur nama sekolah, NPSN, guru & kepala sekolah.";
    }

    var waMsg = "Halo Admin SIM Sekolah Pro (+628315882350) [" + APP_SERIES + "]" + (hasSchool ? " dari " + schoolName : "") + ", saya ingin bertanya.";
    var waUrl = "https://wa.me/628315882350?text=" + encodeURIComponent(waMsg);
    var wa1 = document.getElementById("waAdminChipLink"), wa2 = document.getElementById("waSendLink");
    if (wa1) wa1.href = waUrl;
    if (wa2) wa2.href = waUrl;

    if (avatarInput && teacherName && !avatarInput.value.trim()) { avatarInput.value = teacherName; updateAvatar(); }
    else updateAvatar();

    // Update live dashboard counters
    var mTotal = document.getElementById("statTotalMenus"); if (mTotal) mTotal.textContent = String(Ops.ALL_MENUS.length);
    var hCta = document.getElementById("heroMenuCta"); if (hCta) hCta.textContent = "Jelajahi Semua Menu (" + Ops.ALL_MENUS.length + ")";
    var sStu = document.getElementById("statDataStudents"); if (sStu) sStu.textContent = String(st.students.length) + " Siswa • " + st.documents.length + " Dok";
  }

  global.SimAppRefreshIdentity = refreshSchoolIdentity;

  function updateWsSyncStatusPill() {
    var btn = document.getElementById("wsSyncStatusBtn");
    if (!btn) return;
    var ub = global.UnifiedBridge;
    var hasSrv = global.SEApi && global.SEApi.hasServer && global.SEApi.hasServer();
    if (!ub || !hasSrv) {
      btn.textContent = "Cloud: Lokal";
      return;
    }
    var sess = ub.getCloudSession ? ub.getCloudSession() : null;
    var cfg = ub.getSyncConfig ? ub.getSyncConfig() : {};
    var autoCfg = ub.getAutoSyncConfig ? ub.getAutoSyncConfig() : {};
    var saverTag = (ub.isDataSaverActive && ub.isDataSaverActive()) ? " • Hemat" : "";
    if (sess && sess.token && sess.user && sess.user.role === "ADMIN") {
      btn.textContent = (autoCfg.pending ? "Sync: Mengirim..." : ("Cloud Admin" + (cfg.remoteRev ? " • Rev #" + cfg.remoteRev : ""))) + saverTag;
    } else if (cfg.syncKey || (sess && sess.token)) {
      btn.textContent = (cfg.remoteRev ? ("Sinkron Admin • Rev #" + cfg.remoteRev) : "Cloud: Siap Tarik") + saverTag;
    } else {
      btn.textContent = "Cloud: Belum Login";
    }
    if (typeof updateDraftAndSyncBadges === "function") updateDraftAndSyncBadges();
  }

  document.getElementById("wsSyncStatusBtn")?.addEventListener("click", function () {
    openWorkspace("governance", "cloud", true);
  });

  document.getElementById("wsSyncNowBtn")?.addEventListener("click", function () {
    var ub = global.UnifiedBridge;
    var hasSrv = global.SEApi && global.SEApi.hasServer && global.SEApi.hasServer();
    if (!ub || !hasSrv) {
      showToast("CLOUD LOKAL", "Server Cloud GAS Belum Terhubung", "Buka Tata Kelola → Cloud GAS untuk menghubungkan URL /exec sekolah.");
      return;
    }
    if (isUserEditingWorkspace() && typeof global.confirm === "function") {
      var dirtyLbl = (_dirtyFormInfo && _dirtyFormInfo.label) ? (" \"" + _dirtyFormInfo.label + "\"" + (_dirtyFormInfo.fieldLabel ? " (" + _dirtyFormInfo.fieldLabel + ")" : "")) : "";
      var okProceed = global.confirm("Ada draft belum disimpan pada" + (dirtyLbl || " formulir aktif") + ". Simpan dulu agar ketikan aman — tetap sinkronkan sekarang?");
      if (!okProceed) return;
      _wsFormDirty = false;
      _dirtyFormInfo = null;
    }
    var btnNow = document.getElementById("wsSyncNowBtn");
    var origLbl = btnNow ? btnNow.textContent : "Sinkron Sekarang";
    if (btnNow) { btnNow.disabled = true; btnNow.textContent = "Menyinkronkan..."; }
    var doneUi = function () {
      if (btnNow) { btnNow.disabled = false; btnNow.textContent = origLbl; }
      updateWsSyncStatusPill();
    };
    ub.flushAfterUserSave({ silent: true, checkRemote: true, forcePull: true }).then(function (res) {
      doneUi();
      if (res && res.updated) {
        showToast("SINKRON SELESAI", "Data Diperbarui (Rev #" + (res.rev || 1) + ")", "Perubahan Anda telah disinkronkan dengan data terbaru dari Admin.");
      } else if (res && res.error) {
        showToast("SINKRON GAGAL", "Tidak Dapat Terhubung ke Cloud", String(res.error));
      } else {
        showToast("SUDAH SINKRON", "Data Sudah Paling Baru", "Seluruh perubahan lokal aman & tidak ada revisi baru dari Admin.");
      }
    }).catch(function (err) {
      doneUi();
      showToast("SINKRON GAGAL", "Gagal Menyinkronkan", (err && err.message) || String(err));
    });
  });

  // School Identity Modal
  var schoolModal = document.getElementById("schoolModalBackdrop");
  function openSchoolModal() {
    var sc = S.getState().school || {};
    var staffList = S.getState().staff || [];
    var ub = global.UnifiedBridge;
    var isLocked = Boolean(
      (ub && typeof ub.isMasterLockedOnThisDevice === "function" && ub.isMasterLockedOnThisDevice()) ||
      (typeof S.canRole === "function" && !S.canRole("manageSchoolIdentity"))
    );
    var inpSchool = document.getElementById("inputSchoolName");
    var inpNpsn = document.getElementById("inputSchoolNpsn");
    var inpAddr = document.getElementById("inputSchoolAddress");
    var cityEl = document.getElementById("inputSchoolCity");
    var inpTeacher = document.getElementById("inputTeacherName");
    var inpTeacherNip = document.getElementById("inputTeacherNip");
    var inpTeacherPhone = document.getElementById("inputTeacherPhone");
    var inpPrin = document.getElementById("inputPrincipalName");
    var inpPrinNip = document.getElementById("inputPrincipalNip");
    var inpAcadYr = document.getElementById("inputAcademicYear");
    var inpSem = document.getElementById("inputSemester");
    var inpStartHm = document.getElementById("inputSchoolStartHm");
    var inpEndHm = document.getElementById("inputSchoolEndHm");
    var inpEndFriHm = document.getElementById("inputSchoolEndFriHm");
    var tActiveRec = typeof S.getActiveTeacherRecord === "function" ? S.getActiveTeacherRecord() : null;
    if (inpSchool) { inpSchool.value = sc.schoolName || ""; inpSchool.readOnly = isLocked; }
    if (inpNpsn) { inpNpsn.value = sc.npsn || ""; inpNpsn.readOnly = isLocked; }
    if (inpAddr) { inpAddr.value = sc.address || ""; inpAddr.readOnly = isLocked; }
    if (cityEl) { cityEl.value = sc.schoolCity || ""; cityEl.readOnly = isLocked; }
    if (inpTeacher) inpTeacher.value = (tActiveRec && tActiveRec.name) || sc.teacherName || "";
    if (inpTeacherNip) inpTeacherNip.value = (tActiveRec && tActiveRec.nip) || sc.teacherNip || "";
    if (inpTeacherPhone) inpTeacherPhone.value = (tActiveRec && tActiveRec.phone) || sc.teacherPhone || "";
    if (inpPrin) { inpPrin.value = sc.principalName || ""; inpPrin.readOnly = isLocked; }
    if (inpPrinNip) { inpPrinNip.value = sc.principalNip || ""; inpPrinNip.readOnly = isLocked; }
    if (inpAcadYr) { inpAcadYr.value = sc.academicYear || "2026/2027"; inpAcadYr.readOnly = isLocked; }
    if (inpSem) { inpSem.value = S.normalizeSemester ? S.normalizeSemester(sc.semester) : (sc.semester || "Ganjil"); inpSem.disabled = isLocked; }
    if (inpStartHm) { inpStartHm.value = sc.schoolStartHm || "07:00"; inpStartHm.readOnly = isLocked; }
    if (inpEndHm) { inpEndHm.value = sc.schoolEndHm || "14:00"; inpEndHm.readOnly = isLocked; }
    if (inpEndFriHm) { inpEndFriHm.value = sc.schoolEndFriHm || "11:30"; inpEndFriHm.readOnly = isLocked; }
    var inpWeb = document.getElementById("inputSchoolWebsite");
    if (inpWeb) { inpWeb.value = sc.websiteUrl || ""; inpWeb.readOnly = isLocked; }

    var lockBanner = document.getElementById("schoolMasterLockBanner");
    var resetBtn = document.getElementById("resetSchoolBtn");
    if (lockBanner) {
      if (isLocked) {
        lockBanner.style.display = "block";
        lockBanner.innerHTML = "<strong>Otoritas Terkunci (" + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel() : "Non-Admin") + "):</strong> Nama Sekolah, NPSN, Alamat, Logo &amp; Kepala Sekolah hanya dapat diubah oleh Admin Lembaga. Anda tetap wajib melengkapi Nama, NIP &amp; No. WA Aktif Anda di bawah.";
      } else {
        lockBanner.style.display = "none";
      }
    }
    if (resetBtn) resetBtn.style.display = isLocked ? "none" : "inline-flex";

    var pickWrap = document.getElementById("schoolPickGtkWrap");
    var pickSel = document.getElementById("schoolPickGtkSelect");
    if (pickWrap && pickSel) {
      if (staffList.length) {
        var myCfg = ub && ub.getMyTeacherIdentity ? ub.getMyTeacherIdentity() : null;
        pickSel.innerHTML = '<option value="">-- Pilih dari ' + staffList.length + ' GTK Terdaftar --</option>' +
          staffList.map(function (m) {
            var sel = myCfg && ((myCfg.staffId && myCfg.staffId === m.id) || myCfg.name === m.name);
            return '<option value="' + S.esc(m.id) + '"' + (sel ? ' selected' : '') + '>' + S.esc(m.name) + (m.nip ? ' (NIP ' + S.esc(m.nip) + ')' : '') + '</option>';
          }).join("");
        pickWrap.style.display = "block";
      } else {
        pickWrap.style.display = "none";
      }
    }

    refreshSchoolIdentity();
    if (schoolModal) schoolModal.classList.add("is-open");
  }
  function closeSchoolModal() { if (schoolModal) schoolModal.classList.remove("is-open"); }

  document.getElementById("schoolPickGtkApplyBtn")?.addEventListener("click", function () {
    var pickSel = document.getElementById("schoolPickGtkSelect");
    var chosen = (S.getState().staff || []).find(function (m) { return pickSel && m.id === pickSel.value; });
    if (!chosen) return;
    document.getElementById("inputTeacherName").value = chosen.name || "";
    document.getElementById("inputTeacherNip").value = chosen.nip || "";
    var pEl = document.getElementById("inputTeacherPhone");
    if (pEl) pEl.value = chosen.phone || "";
    if (global.UnifiedBridge && global.UnifiedBridge.setMyTeacherIdentity) {
      global.UnifiedBridge.setMyTeacherIdentity(chosen);
    }
    SimUI.toast("Identitas Dipilih", "Nama guru pada perangkat ini disetel ke " + chosen.name + (chosen.phone ? " (WA: " + chosen.phone + ")" : " — silakan lengkapi No. WA Aktif") + ".");
  });

  [document.getElementById("openSchoolModalBtn"), document.getElementById("overflowSchoolBtn"), document.getElementById("brandSub"), document.getElementById("schoolStatCard")].filter(Boolean).forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openSchoolModal(); });
    if (el.id === "schoolStatCard") {
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSchoolModal(); }
      });
    }
  });
  document.getElementById("schoolModalClose")?.addEventListener("click", closeSchoolModal);
  document.getElementById("schoolIdentityForm")?.addEventListener("submit", function (e) {
    e.preventDefault();
    var ub = global.UnifiedBridge;
    var isLocked = Boolean(
      (ub && typeof ub.isMasterLockedOnThisDevice === "function" && ub.isMasterLockedOnThisDevice()) ||
      (typeof S.canRole === "function" && !S.canRole("manageSchoolIdentity"))
    );
    var tName = document.getElementById("inputTeacherName").value.trim();
    var tNip = document.getElementById("inputTeacherNip").value.trim();
    var tPhoneEl = document.getElementById("inputTeacherPhone");
    var tPhoneRaw = tPhoneEl ? tPhoneEl.value.trim() : "";
    if (isLocked) {
      if (typeof S.completeTeacherPortalAccess === "function") {
        var tr = S.completeTeacherPortalAccess({ teacherName: tName, teacherNip: tNip, waNumber: tPhoneRaw });
        if (!tr.ok) {
          SimUI.toast("Data Guru Belum Lengkap", tr.error, "PERINGATAN");
          return;
        }
      } else if (ub && typeof ub.setMyTeacherIdentity === "function") {
        ub.setMyTeacherIdentity({ name: tName, nip: tNip, phone: tPhoneRaw });
      }
      closeSchoolModal();
      renderWorkspace();
      return;
    }
    if (tPhoneRaw && typeof S.isValidWaNumber === "function" && !S.isValidWaNumber(tPhoneRaw)) {
      SimUI.toast("No. WA Tidak Valid", "Masukkan No. WhatsApp guru 10–15 digit (misal 0812xxxxxxxx) atau kosongkan sementara.", "PERINGATAN");
      return;
    }
    var cleanTPhone = tPhoneRaw && typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(tPhoneRaw) : tPhoneRaw;
    var nextAyRaw = document.getElementById("inputAcademicYear") ? document.getElementById("inputAcademicYear").value.trim() : "";
    var nextSemRaw = document.getElementById("inputSemester") ? document.getElementById("inputSemester").value : "";
    var curSc = S.getState().school || {};
    var periodChanged = Boolean(
      (nextAyRaw || nextSemRaw) &&
      typeof S.makePeriodKey === "function" &&
      S.makePeriodKey(nextAyRaw || curSc.academicYear, nextSemRaw || curSc.semester) !== S.makePeriodKey(curSc.academicYear, curSc.semester)
    );
    S.mutate(function (s) {
      s.school.schoolName = document.getElementById("inputSchoolName").value.trim();
      s.school.npsn = document.getElementById("inputSchoolNpsn").value.trim();
      s.school.address = document.getElementById("inputSchoolAddress").value.trim();
      var cityEl = document.getElementById("inputSchoolCity");
      if (cityEl) s.school.schoolCity = cityEl.value.trim();
      var webEl = document.getElementById("inputSchoolWebsite");
      if (webEl && typeof S.sanitizePartnerUrl === "function") {
        s.school.websiteUrl = S.sanitizePartnerUrl(webEl.value.trim());
      } else if (webEl) {
        s.school.websiteUrl = webEl.value.trim();
      }
      s.school.teacherName = tName;
      s.school.teacherNip = tNip;
      s.school.teacherPhone = cleanTPhone;
      if (cleanTPhone) s.school.teacherPhoneUpdatedAt = S.todayIso();
      s.school.principalName = document.getElementById("inputPrincipalName").value.trim();
      s.school.principalNip = document.getElementById("inputPrincipalNip").value.trim();
      var sStart = document.getElementById("inputSchoolStartHm");
      var sEnd = document.getElementById("inputSchoolEndHm");
      var sEndFri = document.getElementById("inputSchoolEndFriHm");
      if (sStart && sStart.value) s.school.schoolStartHm = sStart.value;
      if (sEnd && sEnd.value) s.school.schoolEndHm = sEnd.value;
      if (sEndFri && sEndFri.value) s.school.schoolEndFriHm = sEndFri.value;
    }, "Perbarui Identitas Sekolah");
    if (periodChanged && typeof S.switchPeriodView === "function") {
      S.switchPeriodView(nextAyRaw || curSc.academicYear, nextSemRaw || curSc.semester, {
        setAsActive: true,
        studentMode: "promote",
        copySchedule: true,
        copyQuestions: true
      });
    }
    closeSchoolModal();
  });
  document.getElementById("resetSchoolBtn")?.addEventListener("click", function () {
    if ((global.UnifiedBridge && global.UnifiedBridge.isMasterLockedOnThisDevice && global.UnifiedBridge.isMasterLockedOnThisDevice()) || (typeof S.canRole === "function" && !S.canRole("manageSchoolIdentity"))) {
      return SimUI.toast("Master Terkunci", "Identitas sekolah dikelola Admin dan tidak dapat direset dari peran non-Admin.");
    }
    try {
      localStorage.removeItem(S.SCHOOL_LOGO_KEY);
      localStorage.removeItem(S.SCHOOL_KAB_LOGO_KEY);
    } catch (e) {}
    S.mutate(function (s) {
      s.school.schoolName = ""; s.school.npsn = ""; s.school.address = ""; s.school.schoolCity = "";
      s.school.teacherName = ""; s.school.teacherNip = ""; s.school.principalName = ""; s.school.principalNip = "";
    }, "Reset Mode Multi-Sekolah");
    closeSchoolModal();
  });
  function bindSquareLogoInput(inputEl, storageKey) {
    inputEl?.addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f || !f.type.startsWith("image/") || f.size > MAX_IMG_BYTES) return;
      var r = new FileReader();
      r.onload = function (ev) {
        var im = new Image();
        im.onload = function () {
          var srcW = Math.max(1, im.width), srcH = Math.max(1, im.height);
          var tmp = document.createElement("canvas");
          tmp.width = srcW; tmp.height = srcH;
          var tCtx = tmp.getContext("2d");
          tCtx.drawImage(im, 0, 0, srcW, srcH);
          var minX = 0, minY = 0, maxX = srcW - 1, maxY = srcH - 1;
          try {
            var px = tCtx.getImageData(0, 0, srcW, srcH).data;
            minX = srcW; minY = srcH; maxX = -1; maxY = -1;
            for (var y = 0; y < srcH; y++) {
              for (var x = 0; x < srcW; x++) {
                var idx = (y * srcW + x) * 4;
                if (px[idx + 3] > 20) {
                  if (x < minX) minX = x; if (x > maxX) maxX = x;
                  if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
              }
            }
            if (maxX < minX || maxY < minY) { minX = 0; minY = 0; maxX = srcW - 1; maxY = srcH - 1; }
          } catch (errPx) {}
          var cw = Math.max(1, maxX - minX + 1), ch = Math.max(1, maxY - minY + 1);
          var sz = 192, pad = 6, maxDraw = sz - pad * 2;
          var scale = Math.min(maxDraw / cw, maxDraw / ch);
          var dw = Math.max(1, Math.round(cw * scale)), dh = Math.max(1, Math.round(ch * scale));
          var dx = Math.round((sz - dw) / 2), dy = Math.round((sz - dh) / 2);
          var c = document.createElement("canvas"); c.width = sz; c.height = sz;
          c.getContext("2d").drawImage(tmp, minX, minY, cw, ch, dx, dy, dw, dh);
          try { localStorage.setItem(storageKey, c.toDataURL("image/png")); } catch (err) {}
          refreshSchoolIdentity();
          if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === "function") global.UnifiedBridge.notifyExternalChange("logos");
        };
        im.src = String(ev.target.result);
      };
      r.readAsDataURL(f);
    });
  }
  bindSquareLogoInput(document.getElementById("inputSchoolLogo"), S.SCHOOL_LOGO_KEY);
  bindSquareLogoInput(document.getElementById("inputKabLogo"), S.SCHOOL_KAB_LOGO_KEY);
  document.getElementById("removeSchoolLogoBtn")?.addEventListener("click", function () {
    try { localStorage.removeItem(S.SCHOOL_LOGO_KEY); } catch (e) {}
    refreshSchoolIdentity();
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === "function") global.UnifiedBridge.notifyExternalChange("logos");
  });
  document.getElementById("removeKabLogoBtn")?.addEventListener("click", function () {
    try { localStorage.removeItem(S.SCHOOL_KAB_LOGO_KEY); } catch (e) {}
    refreshSchoolIdentity();
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === "function") global.UnifiedBridge.notifyExternalChange("logos");
  });

  // =========================================================================
  // 5-ROLE PORTAL HUB & 49 COMPLETE INTERACTIVE MENU CATALOG
  // =========================================================================
  var PORTALS = [
    { id: "ADMIN", ico: "shield", title: "Portal Admin Lembaga", shortLabel: "Admin", desc: "Kelola PIN 5 portal, Otoritas Peran, Kode Pemulihan, Audit Log, Kesehatan Data & Tutup Tahun.", requiresPin: true, filterCat: "Portal & Tata Kelola", ws: "governance", sub: "otoritas" },
    { id: "KEPALA_SEKOLAH", ico: "graduation", title: "Portal Kepala Sekolah", shortLabel: "Kepsek", desc: "Otoritas pengesahan SK/Supervisi/8 SNP, PUK darurat, dan dasbor supervisi eksekutif (Baca).", requiresPin: true, filterCat: "Portal & Tata Kelola", ws: "governance", sub: "otoritas" },
    { id: "TAS", ico: "briefcase", title: "Portal TAS / Tata Usaha", shortLabel: "TAS / TU", desc: "Direktori GTK, Buku Induk, surat resmi/disposisi, sarpras, kas BOS & kartu QR.", requiresPin: true, filterCat: "Operasional & TU", ws: "tu_ops", sub: "gtk" },
    { id: "GURU", ico: "book", title: "Portal Guru & Wali Kelas", shortLabel: "Guru", desc: "RPP+, LKPD, buku nilai, katrol, koreksi LJK, CBT, presensi QR & 7 Kebiasaan.", requiresPin: false, filterCat: "Pembelajaran & AI", ws: "rpp", sub: "editor" },
    { id: "SISWA_ORTU", ico: "users", title: "Portal Siswa & Orang Tua", shortLabel: "Siswa / Ortu", desc: "Cek nilai, kehadiran, 7 Kebiasaan & kirim izin/sakit online (NIS + Tgl Lahir).", requiresPin: false, studentLogin: true, filterCat: "Absensi Wajah & QR", ws: "governance", sub: "ortu" }
  ];

  var MENU_CATEGORIES = ["Semua", "Portal & Tata Kelola", "Absensi Wajah & QR", "Pembelajaran & AI", "Asesmen, LJK & CBT", "Kesiswaan & Wali", "Operasional & TU"];
  var portalState = S.safeParse(S.PORTAL_KEY, { activeRole: "GURU", pins: {} });
  if (!portalState.pins) portalState.pins = {};
  var activeCat = "Semua";
  var modalRole = null, pinBuf = "", isPinSetup = false;

  async function sha256Hex(txt) {
    if (window.crypto && crypto.subtle) {
      var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
      return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    }
    return txt;
  }
  global.SimHashSha256Hex = sha256Hex;

  var TOPBAR_ROLE_MAP = {
    ADMIN: { label: "Admin", key: "admin" },
    KEPALA_SEKOLAH: { label: "Kepsek", key: "kepsek" },
    TAS: { label: "TAS", key: "tas" },
    GURU: { label: "Guru", key: "guru" },
    SISWA_ORTU: { label: "Siswa", key: "siswa" }
  };

  function updateTopbarRoleBadge() {
    var btn = document.getElementById("topbarRoleBadge");
    if (!btn) return;
    var actId = portalState.activeRole || "GURU";
    var actObj = PORTALS.find(function (p) { return p.id === actId; }) || PORTALS[3];
    var meta = TOPBAR_ROLE_MAP[actObj.id] || { label: actObj.shortLabel || "Guru", key: "guru" };
    var lbl = document.getElementById("topbarRoleLabel");
    if (lbl) lbl.textContent = meta.label;
    else btn.textContent = meta.label;
    btn.setAttribute("data-role", meta.key);
    btn.title = "Portal Aktif: " + actObj.title + " — Klik untuk ganti portal";
    btn.setAttribute("aria-label", "Portal Aktif " + actObj.shortLabel);
  }

  document.getElementById("topbarRoleBadge")?.addEventListener("click", function () {
    syncNavigationUi({ anchor: "#portal-akses", iconCls: "ph-shield-check" });
    var sec = document.getElementById("portal-akses");
    if (sec && typeof sec.scrollIntoView === "function") sec.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function renderPortals() {
    var grid = document.getElementById("portalCardsGrid");
    var badge = document.getElementById("activePortalBadgeText");
    var actObj = PORTALS.find(function (p) { return p.id === portalState.activeRole; }) || PORTALS[3];
    if (badge) badge.textContent = "Portal Aktif: " + actObj.shortLabel;
    updateTopbarRoleBadge();
    if (!grid) return;

    grid.innerHTML = PORTALS.map(function (p) {
      var isAct = p.id === portalState.activeRole;
      var hasPin = !!portalState.pins[p.id];
      var pol = typeof S.getAuthorityPolicy === "function" ? S.getAuthorityPolicy() : {};
      var needPin = Boolean(p.requiresPin || (p.id === "GURU" && pol.requirePinForGuru));
      var bTxt = p.studentLogin ? "NIS + Tgl Lahir" : (hasPin ? "PIN Aktif" : (needPin ? "Atur PIN" : "Akses Langsung"));
      var bCls = p.studentLogin || (!hasPin && !needPin) ? "portal-lock-badge open" : "portal-lock-badge";
      return '<button type="button" class="portal-card ' + (isAct ? "is-active" : "") + '" data-portal-id="' + p.id + '">' +
        '<div class="portal-card-top"><div class="portal-icon">' + I.get(p.ico, 20) + '</div><span class="' + bCls + '">' + bTxt + '</span></div>' +
        '<h3>' + S.esc(p.title) + '</h3><p>' + S.esc(p.desc) + '</p></button>';
    }).join("");

    grid.querySelectorAll("[data-portal-id]").forEach(function (btn) {
      btn.addEventListener("click", function () { openPortalModal(btn.getAttribute("data-portal-id")); });
    });
  }

  function renderMenuTabs() {
    var tabs = document.getElementById("menuCategoryTabs");
    if (!tabs) return;
    tabs.innerHTML = MENU_CATEGORIES.map(function (cat) {
      return '<button type="button" class="menu-tab-btn ' + (cat === activeCat ? "is-active" : "") + '" data-cat="' + S.esc(cat) + '">' + S.esc(cat) + '</button>';
    }).join("");
    tabs.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () { activeCat = b.getAttribute("data-cat"); renderMenuTabs(); renderAllMenus(); });
    });
  }

  function renderAllMenus() {
    var grid = document.getElementById("allMenusGrid");
    var qInp = document.getElementById("menuSearchInput");
    var cLbl = document.getElementById("menuCountLabel");
    if (!grid) return;
    var q = (qInp ? qInp.value : "").trim().toLowerCase();
    var role = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    var enforced = typeof S.isAuthorityEnforced === "function" ? S.isAuthorityEnforced() : false;
    var filtered = Ops.ALL_MENUS.filter(function (m) {
      if (enforced && role !== "ADMIN") {
        if (m.action === "school" && !S.canRole("manageSchoolIdentity")) return false;
        if (m.ws && typeof S.canAccessWorkspace === "function" && !S.canAccessWorkspace(m.ws, m.sub, role)) return false;
        if (role === "SISWA_ORTU" && m.ws !== "governance" && m.href !== "ujian.html" && m.href !== "cek.html") return false;
      }
      var matchC = activeCat === "Semua" || m.cat === activeCat;
      var hay = (m.name + " " + m.cat + " " + m.desc + " " + m.badge).toLowerCase();
      return matchC && (!q || hay.indexOf(q) >= 0);
    });
    if (cLbl) cLbl.textContent = "Menampilkan " + filtered.length + " dari " + Ops.ALL_MENUS.length + " menu aktif";
    if (!filtered.length) {
      grid.innerHTML = '<div class="sub-card" style="grid-column:1/-1;text-align:center;">Tidak ada menu cocok dengan kata kunci "' + S.esc(q) + '".</div>';
      return;
    }
    grid.innerHTML = filtered.map(function (m) {
      var idx = Ops.ALL_MENUS.indexOf(m);
      var isExt = m.href && /^https?:\/\//i.test(m.href);
      var targetHref = (isExt && m.href.indexOf("siadmin-bi-smp.vercel.app") >= 0 && global.UnifiedBridge && typeof global.UnifiedBridge.getSiAdminAutoConnectUrl === "function")
        ? global.UnifiedBridge.getSiAdminAutoConnectUrl()
        : m.href;
      var btn = m.href
        ? '<a class="menu-item-btn" href="' + S.esc(targetHref) + '"' + (isExt ? ' target="_blank" rel="noopener"' : '') + '>Buka Fitur ' + I.get("arrowRight", 13) + '</a>'
        : (m.action === "school"
          ? '<button type="button" class="menu-item-btn" data-menu-school="1">Atur Sekolah ' + I.get("arrowRight", 13) + '</button>'
          : '<button type="button" class="menu-item-btn" data-launch-menu="' + idx + '">Buka Menu ' + I.get("arrowRight", 13) + '</button>');
      return '<article class="menu-item-card">' +
        '<div class="menu-item-head"><div class="menu-item-ico">' + I.get(m.ico, 18) + '</div><span class="menu-item-badge ' + (m.isNew ? "new" : "") + '">' + S.esc(m.badge) + '</span></div>' +
        '<div class="menu-item-cat">' + S.esc(m.cat) + '</div>' +
        '<h3>' + S.esc(m.name) + '</h3><p>' + S.esc(m.desc) + '</p>' + btn + '</article>';
    }).join("");

    grid.querySelectorAll("[data-menu-school]").forEach(function (b) {
      b.addEventListener("click", function () { syncNavigationUi({ iconCls: "ph-gear-six" }); openSchoolModal(); });
    });
    grid.querySelectorAll("[data-launch-menu]").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = Ops.ALL_MENUS[Number(b.getAttribute("data-launch-menu"))];
        if (m && m.ws) openWorkspace(m.ws, m.sub || null, true);
      });
    });
    grid.querySelectorAll('a.menu-item-btn[href^="#"]').forEach(function (lnk) {
      lnk.addEventListener("click", function () {
        syncNavigationUi({ anchor: lnk.getAttribute("href") });
      });
    });
  }

  document.getElementById("menuSearchInput")?.addEventListener("input", renderAllMenus);

  // Portal PIN + 2-Step Student/Ortu (Wajah + WA) + Guru WA Gate Modal
  var portalBackdrop = document.getElementById("portalModalBackdrop");
  var portalPinArea = document.getElementById("portalPinArea");
  var portalPinDots = document.getElementById("portalPinDots");
  var portalPinErr = document.getElementById("portalPinError");
  var portalPinPad = document.getElementById("portalPinPad");
  var portalStudentForm = document.getElementById("portalStudentForm");
  var portalTeacherGate = document.getElementById("portalTeacherGate");

  var stuStep1Area = document.getElementById("stuStep1Area");
  var stuStep2Area = document.getElementById("stuStep2Area");
  var stuStep2Banner = document.getElementById("stuStep2Banner");
  var stuFaceStatusBadge = document.getElementById("stuFaceStatusBadge");
  var stuFaceStatusDesc = document.getElementById("stuFaceStatusDesc");
  var btnStuOpenFaceCam = document.getElementById("btnStuOpenFaceCam");
  var stuFaceFileFallback = document.getElementById("stuFaceFileFallback");
  var stuFaceCamWrap = document.getElementById("stuFaceCamWrap");
  var stuFaceVideo = document.getElementById("stuFaceVideo");
  var btnStuCaptureFace = document.getElementById("btnStuCaptureFace");
  var btnStuCloseFaceCam = document.getElementById("btnStuCloseFaceCam");
  var stuAccessMethodSel = document.getElementById("stuAccessMethodSel");
  var stuExistingWaNote = document.getElementById("stuExistingWaNote");
  var btnStuUseExistingWa = document.getElementById("btnStuUseExistingWa");
  var btnStuEditNewWa = document.getElementById("btnStuEditNewWa");
  var btnStuTestWa = document.getElementById("btnStuTestWa");
  var stuWaFreshnessBadge = document.getElementById("stuWaFreshnessBadge");
  var stuActiveWaInp = document.getElementById("stuActiveWaInp");
  var btnStuProceedPortal = document.getElementById("btnStuProceedPortal");

  var pgGateGtkWrap = document.getElementById("pgGateGtkWrap");
  var pgGateGtkSel = document.getElementById("pgGateGtkSel");
  var pgGateName = document.getElementById("pgGateName");
  var pgGateNip = document.getElementById("pgGateNip");
  var pgGateExistingWaNote = document.getElementById("pgGateExistingWaNote");
  var btnPgUseExistingWa = document.getElementById("btnPgUseExistingWa");
  var btnPgEditNewWa = document.getElementById("btnPgEditNewWa");
  var btnPgTestWa = document.getElementById("btnPgTestWa");
  var pgGateFreshnessBadge = document.getElementById("pgGateFreshnessBadge");
  var pgGateWa = document.getElementById("pgGateWa");
  var pgGateError = document.getElementById("pgGateError");
  var pgGateProceedBtn = document.getElementById("pgGateProceedBtn");

  var stuGateStudent = null;
  var stuGateStream = null;
  var stuGateCapturedHash = "";
  var stuGateCapturedDescs = [];
  var stuGateCapturedThumb = "";
  var stuGateCapturedEngine = "";
  var stuGateExistingWa = "";
  var portalTeacherTarget = null;
  var pgGateExistingWa = "";

  var pinResetAuthBox = document.getElementById("pinResetAuthBox");
  var pinResetAuthHint = document.getElementById("pinResetAuthHint");
  var pinResetAuthInp = document.getElementById("pinResetAuthInput");
  var pinResetAuthVerifyBtn = document.getElementById("pinResetAuthVerifyBtn");
  var pinResetAuthCancelBtn = document.getElementById("pinResetAuthCancelBtn");

  function stopStuFaceCam() {
    if (stuGateStream) {
      try { stuGateStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      stuGateStream = null;
    }
    if (stuFaceVideo) stuFaceVideo.srcObject = null;
    if (stuFaceCamWrap) stuFaceCamWrap.style.display = "none";
  }

  function refreshStudentStep2Ui() {
    if (!stuGateStudent) return;
    var hasFaceNow = Boolean(stuGateStudent.faceEnrolled || stuGateStudent.faceTemplateHash || stuGateStudent.faceTemplateJson || stuGateCapturedHash || stuGateCapturedDescs.length);
    var previewWrap = document.getElementById("stuFacePreviewWrap");
    var previewImg = document.getElementById("stuFacePreviewImg");
    var poseLbl = document.getElementById("stuFacePoseLabel");
    var activeThumb = stuGateCapturedThumb || stuGateStudent.faceThumb || "";
    var poseCount = stuGateCapturedDescs.length || (Array.isArray(stuGateStudent.faceDescriptors) ? stuGateStudent.faceDescriptors.length : (Array.isArray(stuGateStudent.faceDescriptor) && stuGateStudent.faceDescriptor.length ? 1 : 0));
    if (stuFaceStatusBadge) {
      stuFaceStatusBadge.textContent = hasFaceNow ? "Wajah Anda sudah tersimpan ✓" : "Belum pernah melakukan verifikasi wajah";
      stuFaceStatusBadge.style.background = hasFaceNow ? "rgba(15,118,110,0.14)" : "var(--warn-soft)";
      stuFaceStatusBadge.style.color = hasFaceNow ? "var(--accent)" : "#b45309";
    }
    if (previewWrap && previewImg) {
      if (hasFaceNow && activeThumb) {
        previewImg.src = activeThumb;
        previewWrap.style.display = "flex";
        if (poseLbl) poseLbl.textContent = "Wajah tersimpan (" + Math.max(1, poseCount) + "/2 pose biometrik)" + (stuGateCapturedDescs.length ? " • Baru diperbarui" : "");
      } else {
        previewWrap.style.display = "none";
      }
    }
    if (btnStuOpenFaceCam) {
      btnStuOpenFaceCam.textContent = hasFaceNow ? "Edit / Rekam Ulang Wajah" : "Rekam Wajah Sekarang";
    }
    if (stuFaceStatusDesc) {
      stuFaceStatusDesc.textContent = hasFaceNow
        ? (stuGateCapturedHash
          ? "Foto & ciri wajah baru berhasil direkam (" + Math.max(1, poseCount) + "/2 pose). Klik 'Simpan & Lanjut' atau tambah pose ke-2 agar makin akurat di gerbang pagi."
          : "Tersimpan pada " + (stuGateStudent.faceEnrolledAt || "Buku Induk") + ". Anda bisa langsung lanjut ke langkah berikutnya atau pilih Edit / Rekam Ulang Wajah.")
        : "Wajah belum pernah direkam di sekolah. Klik 'Rekam Wajah Sekarang' / 'Kamera HP', atau pilih Akses Alternatif (Selain Verifikasi Wajah).";
    }
    var waVal = stuActiveWaInp ? stuActiveWaInp.value : "";
    var waValid = typeof S.isValidWaNumber === "function" ? S.isValidWaNumber(waVal) : Boolean(waVal.trim());
    if (btnStuTestWa) btnStuTestWa.disabled = !waValid;
    var method = stuAccessMethodSel ? stuAccessMethodSel.value : "alt";
    var okAccess = method === "alt" || hasFaceNow;
    if (btnStuProceedPortal) btnStuProceedPortal.disabled = !(waValid && okAccess);
  }

  function populateStudentStep2(stu) {
    stuGateStudent = stu;
    stuGateCapturedHash = "";
    stuGateCapturedDescs = [];
    stuGateCapturedThumb = "";
    stuGateCapturedEngine = "";
    stopStuFaceCam();
    if (stuStep1Area) stuStep1Area.style.display = "none";
    if (stuStep2Area) stuStep2Area.style.display = "flex";
    var errEl = document.getElementById("stuLoginError");
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
    if (stuStep2Banner) {
      stuStep2Banner.innerHTML = '<strong>' + S.esc(stu.name || "-") + '</strong> &bull; Kelas ' + S.esc(stu.className || "-") + ' &bull; NIS ' + S.esc(stu.nis || "-");
    }
    var hasFace = Boolean(stu.faceEnrolled || stu.faceTemplateHash || stu.faceTemplateJson);
    if (stuAccessMethodSel) stuAccessMethodSel.value = hasFace ? "face" : "alt";
    var rawExisting = typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(stu.parentPhone || "") : String(stu.parentPhone || "").trim();
    var validExisting = typeof S.isValidWaNumber === "function" ? S.isValidWaNumber(rawExisting) : Boolean(rawExisting);
    var waInfo = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(rawExisting, stu.parentPhoneUpdatedAt) : { status: validExisting ? "fresh" : "missing", isStale: false, shortLabel: validExisting ? "WA Aktif" : "Belum WA", label: "" };
    stuGateExistingWa = validExisting ? rawExisting : "";
    if (stuWaFreshnessBadge) {
      stuWaFreshnessBadge.textContent = waInfo.shortLabel;
      stuWaFreshnessBadge.style.background = waInfo.status === "fresh" ? "rgba(15,118,110,0.14)" : (waInfo.status === "stale" ? "var(--warn-soft)" : "rgba(220,38,38,0.12)");
      stuWaFreshnessBadge.style.color = waInfo.status === "fresh" ? "var(--accent)" : (waInfo.status === "stale" ? "#b45309" : "var(--danger)");
    }
    if (stuExistingWaNote) {
      stuExistingWaNote.innerHTML = validExisting
        ? ('No. WA tersimpan: <strong>' + S.esc(stuGateExistingWa) + '</strong>' + (stu.parentPhoneUpdatedAt ? ' (update ' + S.esc(stu.parentPhoneUpdatedAt) + ')' : '') +
          (waInfo.isStale ? '<br><span style="color:#b45309;font-weight:700;">⚠ ' + S.esc(waInfo.label) + ' — mohon klik Simpan Ulang atau Update Nomor Baru.</span>' : '. Pastikan nomor masih aktif.'))
        : 'Belum ada No. WA aktif yang tersimpan. Wajib masukkan No. WA aktif orang tua/siswa (10–15 digit) sebelum dapat melanjutkan.';
    }
    if (btnStuUseExistingWa) btnStuUseExistingWa.style.display = validExisting ? "inline-flex" : "none";
    if (stuActiveWaInp) {
      stuActiveWaInp.readOnly = false;
      stuActiveWaInp.value = validExisting ? stuGateExistingWa : "";
    }
    refreshStudentStep2Ui();
  }

  function refreshTeacherGateUi() {
    var nm = pgGateName ? pgGateName.value.trim() : "";
    var waVal = pgGateWa ? pgGateWa.value.trim() : "";
    var waValid = typeof S.isValidWaNumber === "function" ? S.isValidWaNumber(waVal) : waVal.length >= 10;
    if (btnPgTestWa) btnPgTestWa.disabled = !waValid;
    if (!pgGateProceedBtn) return;
    pgGateProceedBtn.disabled = !(nm.length >= 2 && waValid);
  }

  function updateTeacherGateExistingWa(rawWa, updatedAt) {
    var norm = typeof S.normalizeWaNumber === "function" ? S.normalizeWaNumber(rawWa || "") : String(rawWa || "").trim();
    var valid = typeof S.isValidWaNumber === "function" ? S.isValidWaNumber(norm) : Boolean(norm);
    var waInfo = typeof S.getWaFreshnessInfo === "function" ? S.getWaFreshnessInfo(norm, updatedAt) : { status: valid ? "fresh" : "missing", isStale: false, shortLabel: valid ? "WA Aktif" : "Belum WA", label: "" };
    pgGateExistingWa = valid ? norm : "";
    if (pgGateFreshnessBadge) {
      pgGateFreshnessBadge.textContent = waInfo.shortLabel;
      pgGateFreshnessBadge.style.background = waInfo.status === "fresh" ? "rgba(15,118,110,0.14)" : (waInfo.status === "stale" ? "var(--warn-soft)" : "rgba(220,38,38,0.12)");
      pgGateFreshnessBadge.style.color = waInfo.status === "fresh" ? "var(--accent)" : (waInfo.status === "stale" ? "#b45309" : "var(--danger)");
    }
    if (pgGateExistingWaNote) {
      pgGateExistingWaNote.innerHTML = valid
        ? ('No. WA tersimpan: <strong>' + S.esc(pgGateExistingWa) + '</strong>' + (updatedAt ? ' (update ' + S.esc(updatedAt) + ')' : '') +
          (waInfo.isStale ? '<br><span style="color:#b45309;font-weight:700;">⚠ ' + S.esc(waInfo.label) + ' — mohon konfirmasi ulang nomor Anda.</span>' : '. Pilih simpan yang sudah ada atau update nomor baru.'))
        : 'Belum ada No. WA aktif yang valid tersimpan untuk guru ini. Wajib isi No. WA aktif untuk melanjutkan.';
    }
    if (btnPgUseExistingWa) btnPgUseExistingWa.style.display = valid ? "inline-flex" : "none";
    if (pgGateWa) {
      pgGateWa.readOnly = false;
      pgGateWa.value = valid ? pgGateExistingWa : "";
    }
    refreshTeacherGateUi();
  }

  function openTeacherGate(targetPortal) {
    portalTeacherTarget = targetPortal || PORTALS.find(function (x) { return x.id === "GURU"; }) || modalRole;
    modalRole = portalTeacherTarget;
    if (portalPinArea) portalPinArea.style.display = "none";
    if (portalStudentForm) portalStudentForm.style.display = "none";
    if (portalTeacherGate) portalTeacherGate.style.display = "flex";
    if (pgGateError) { pgGateError.style.display = "none"; pgGateError.textContent = ""; }
    var titleEl = document.getElementById("portalModalTitle");
    var descEl = document.getElementById("portalModalDesc");
    if (titleEl) titleEl.textContent = "Konfirmasi Data Guru & No. WA Aktif";
    if (descEl) descEl.textContent = "Wajib melengkapi identitas guru dan No. WA aktif sebelum mengakses Portal Guru.";
    var staffList = (S.getState().staff || []).filter(function (m) { return !/kepala sekolah/i.test(String(m.role || "")); });
    var tRec = typeof S.getActiveTeacherRecord === "function" ? S.getActiveTeacherRecord() : { staffId: "", name: "", nip: "", phone: "", phoneUpdatedAt: "" };
    if (pgGateGtkWrap && pgGateGtkSel) {
      if (staffList.length) {
        pgGateGtkWrap.style.display = "flex";
        pgGateGtkSel.innerHTML = '<option value="">-- Pilih Nama Anda dari Daftar GTK (' + staffList.length + ') --</option>' +
          staffList.map(function (m) {
            var sel = (tRec.staffId && tRec.staffId === m.id) || (tRec.name && m.name && tRec.name.toLowerCase() === m.name.toLowerCase());
            return '<option value="' + S.esc(m.id) + '"' + (sel ? ' selected' : '') + '>' + S.esc(m.name) + (m.subject ? ' • ' + S.esc(m.subject) : '') + '</option>';
          }).join("");
      } else {
        pgGateGtkWrap.style.display = "none";
        pgGateGtkSel.innerHTML = "";
      }
    }
    if (pgGateName) pgGateName.value = tRec.name || "";
    if (pgGateNip) pgGateNip.value = tRec.nip || "";
    updateTeacherGateExistingWa(tRec.phone, tRec.phoneUpdatedAt);
    if (portalBackdrop) portalBackdrop.classList.add("is-open");
  }

  function hidePinResetAuth() {
    if (pinResetAuthBox) pinResetAuthBox.style.display = "none";
    if (pinResetAuthInp) pinResetAuthInp.value = "";
  }

  function closePortalModal() {
    stopStuFaceCam();
    stuGateStudent = null;
    stuGateCapturedHash = "";
    portalTeacherTarget = null;
    portalBackdrop?.classList.remove("is-open");
    hidePinResetAuth();
    modalRole = null;
    pinBuf = "";
  }
  function updatePinDots() {
    if (!portalPinDots) return;
    var h = "";
    for (var i = 0; i < 6; i++) h += '<span class="pin-dot ' + (i < pinBuf.length ? "filled" : "") + '"></span>';
    portalPinDots.innerHTML = h;
  }

  function activatePortalRole(p) {
    if (p.id !== "SISWA_ORTU" && typeof S.clearVerifiedStudentSession === "function") {
      S.clearVerifiedStudentSession();
    }
    portalState.activeRole = p.id;
    try { localStorage.setItem(S.PORTAL_KEY, JSON.stringify(portalState)); } catch (e) {}
    activeCat = p.filterCat;
    renderPortals();
    renderMenuTabs();
    renderAllMenus();
    renderAgendas();
    updateWsSyncStatusPill();
    openWorkspace(p.ws, p.sub, true);
  }

  function openPortalModal(roleId, opts) {
    opts = opts || {};
    var p = PORTALS.find(function (x) { return x.id === roleId; });
    if (!p || !portalBackdrop) return;
    stopStuFaceCam();
    stuGateStudent = null;
    stuGateCapturedHash = "";
    portalTeacherTarget = null;
    modalRole = p; pinBuf = "";
    hidePinResetAuth();
    document.getElementById("portalModalTitle").textContent = p.title;
    if (portalPinErr) portalPinErr.textContent = "";
    var stuErr = document.getElementById("stuLoginError");
    if (stuErr) { stuErr.style.display = "none"; stuErr.textContent = ""; }
    if (pgGateError) { pgGateError.style.display = "none"; pgGateError.textContent = ""; }
    if (portalTeacherGate) portalTeacherGate.style.display = "none";
    var portalGasBox = document.getElementById("portalGasBox");
    var portalGasForm = document.getElementById("portalGasForm");
    var pgErr = document.getElementById("pgError");
    var pgPass = document.getElementById("pgPass");
    var pgUser = document.getElementById("pgUser");
    var btnToggleGas = document.getElementById("btnTogglePortalGas");
    if (portalGasBox) portalGasBox.style.display = "block";
    if (portalGasForm) portalGasForm.style.display = "none";
    if (pgErr) { pgErr.style.display = "none"; pgErr.textContent = ""; }
    if (pgPass) pgPass.value = "";
    if (pgUser) pgUser.placeholder = p.studentLogin ? "Username CBT / NISN GAS" : "Username / NIP GAS";
    if (btnToggleGas) btnToggleGas.textContent = p.studentLogin ? "Atau Masuk Pakai Akun Cloud GAS Siswa (Server Sekolah)" : "Atau Masuk Pakai Akun Cloud GAS (Server Sekolah)";
    if (p.studentLogin) {
      document.getElementById("portalModalDesc").textContent = "Masuk menggunakan NIS/NISN & Tanggal Lahir, lalu cek status wajah & konfirmasi No. WA aktif.";
      portalPinArea.style.display = "none";
      portalStudentForm.style.display = "flex";
      var curSess = opts.directStep2 && typeof S.getVerifiedStudentSession === "function" ? S.getVerifiedStudentSession() : null;
      var curStu = curSess ? (S.getState().students || []).find(function (x) { return x.id === curSess.studentId; }) : null;
      if (curStu) {
        populateStudentStep2(curStu);
      } else {
        if (stuStep1Area) stuStep1Area.style.display = "flex";
        if (stuStep2Area) stuStep2Area.style.display = "none";
      }
    } else {
      var pol = typeof S.getAuthorityPolicy === "function" ? S.getAuthorityPolicy() : {};
      var needPin = Boolean(p.requiresPin || (p.id === "GURU" && pol.requirePinForGuru));
      var hasPin = !!portalState.pins[p.id];
      if (!hasPin && !needPin) {
        if (p.id === "GURU" && typeof S.isTeacherAccessComplete === "function" && (!S.isTeacherAccessComplete() || opts.openGate)) {
          openTeacherGate(p);
          return;
        }
        activatePortalRole(p);
        return;
      }
      isPinSetup = !hasPin;
      document.getElementById("portalModalDesc").textContent = isPinSetup
        ? "Buat PIN keamanan 6 digit untuk " + p.shortLabel + " (hash SHA-256)."
        : "Masukkan 6 digit PIN untuk masuk ke " + p.title + ".";
      portalStudentForm.style.display = "none";
      portalPinArea.style.display = "block";
      var resetBtnEl = document.getElementById("portalPinResetBtn");
      if (resetBtnEl) resetBtnEl.style.display = isPinSetup ? "none" : "block";
      updatePinDots();
    }
    portalBackdrop.classList.add("is-open");
  }
  global.SimOpenPortalModal = openPortalModal;

  // Auto-Lock Layar saat Idle (khusus peran berhak tinggi: ADMIN / KEPALA_SEKOLAH / TAS)
  var _idleTimer = null;
  function getIdleLimitMs() {
    var m = typeof S.getSecurityMeta === "function" ? S.getSecurityMeta().autoLockMinutes : 15;
    return m > 0 ? m * 60 * 1000 : 0;
  }
  function isPrivilegedIdleRole(role) {
    return role === "ADMIN" || role === "KEPALA_SEKOLAH" || role === "TAS";
  }
  function hideIdleLockOverlay() {
    var ov = document.getElementById("idleLockOverlay");
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }
  function triggerIdleLock(force) {
    var curRole = portalState.activeRole || "GURU";
    if (!force && (!isPrivilegedIdleRole(curRole) || !portalState.pins[curRole])) return;
    if (document.getElementById("idleLockOverlay")) return;
    var ov = document.createElement("div");
    ov.id = "idleLockOverlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.style.cssText = "position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,0.88);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;";
    ov.innerHTML = '<div style="max-width:380px;width:100%;background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:18px;padding:24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.4);border:1px solid var(--border,#cbd5e1);">' +
      '<div style="font-size:2rem;margin-bottom:6px;">🔒</div>' +
      '<h3 style="margin:0 0 6px;">Layar Dikunci Otomatis</h3>' +
      '<p style="font-size:0.84rem;color:var(--text-muted,#64748b);margin:0 0 16px;">Sesi <strong>' + S.esc(S.roleDisplayLabel ? S.roleDisplayLabel(curRole) : curRole) + '</strong> dikunci karena tidak ada aktivitas demi keamanan data sekolah.</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
      '<button type="button" id="idleUnlockBtn" class="btn-primary" style="width:100%;">Buka Kunci dengan PIN</button>' +
      '<button type="button" id="idleSwitchGuruBtn" class="btn-outline" style="width:100%;">Turunkan ke Mode Guru</button>' +
      '</div></div>';
    document.body.appendChild(ov);
    var uBtn = document.getElementById("idleUnlockBtn");
    if (uBtn) uBtn.addEventListener("click", function () {
      hideIdleLockOverlay();
      var pObj = PORTALS.find(function (p) { return p.id === curRole; }) || PORTALS[0];
      openPortalModal(pObj);
    });
    var gBtn = document.getElementById("idleSwitchGuruBtn");
    if (gBtn) gBtn.addEventListener("click", function () {
      hideIdleLockOverlay();
      var gObj = PORTALS.find(function (p) { return p.id === "GURU"; });
      if (gObj) activatePortalRole(gObj);
    });
  }
  function resetIdleTimer() {
    if (_idleTimer) clearTimeout(_idleTimer);
    var limit = getIdleLimitMs();
    if (!limit) return;
    _idleTimer = setTimeout(function () { triggerIdleLock(false); }, limit);
  }
  ["click", "keydown", "touchstart", "mousemove"].forEach(function (ev) {
    if (typeof document.addEventListener === "function") {
      document.addEventListener(ev, resetIdleTimer, { passive: true });
    }
  });
  resetIdleTimer();
  global.SimTriggerIdleLock = triggerIdleLock;
  global.SimResetIdleTimer = resetIdleTimer;

  if (portalPinPad) {
    ["1","2","3","4","5","6","7","8","9","C","0","←"].forEach(function (k) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "pin-key-btn"; btn.textContent = k;
      btn.addEventListener("click", async function () {
        if (!modalRole) return;
        if (k === "C") { pinBuf = ""; if (portalPinErr) portalPinErr.textContent = ""; updatePinDots(); return; }
        if (k === "←") { pinBuf = pinBuf.slice(0, -1); updatePinDots(); return; }
        if (pinBuf.length >= 6) return;
        pinBuf += k; updatePinDots();
        if (pinBuf.length === 6) {
          var lockSt = typeof S.getPinLockoutState === "function" ? S.getPinLockoutState(modalRole.id) : { locked: false, remainingSec: 0 };
          if (!isPinSetup && lockSt.locked) {
            if (portalPinErr) portalPinErr.textContent = "Terlalu banyak percobaan salah. Coba lagi dalam " + lockSt.remainingSec + " detik.";
            pinBuf = ""; updatePinDots();
            return;
          }
          if (isPinSetup) {
            var hashedNew = typeof S.hashPinPbkdf2 === "function"
              ? await S.hashPinPbkdf2(modalRole.id, pinBuf)
              : await sha256Hex("SIM:" + modalRole.id + ":" + pinBuf);
            portalState.pins[modalRole.id] = hashedNew;
            if (typeof S.clearPinFailure === "function") S.clearPinFailure(modalRole.id);
            var target = modalRole;
            if (target.id === "ADMIN" && typeof S.getAuthorityPolicy === "function") {
              S.mutate(function (s) {
                if (!s.authorityPolicy) s.authorityPolicy = S.getAuthorityPolicy();
                s.authorityPolicy.strictConfigured = true;
              }, "Aktifkan PIN & Otoritas Admin");
            }
            if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === "function") global.UnifiedBridge.notifyExternalChange("portal_pins");
            if (target.id === "GURU" && typeof S.isTeacherAccessComplete === "function" && !S.isTeacherAccessComplete()) {
              openTeacherGate(target);
              return;
            }
            closePortalModal();
            activatePortalRole(target);
          } else {
            var chkPin = typeof S.verifyPinStored === "function"
              ? await S.verifyPinStored(modalRole.id, pinBuf, portalState.pins[modalRole.id])
              : { ok: portalState.pins[modalRole.id] === (await sha256Hex("SIM:" + modalRole.id + ":" + pinBuf)), needsUpgrade: false };
            if (chkPin.ok) {
              if (typeof S.clearPinFailure === "function") S.clearPinFailure(modalRole.id);
              if (chkPin.needsUpgrade && typeof S.hashPinPbkdf2 === "function") {
                portalState.pins[modalRole.id] = await S.hashPinPbkdf2(modalRole.id, pinBuf);
                try { localStorage.setItem(S.PORTAL_KEY, JSON.stringify(portalState)); } catch (e) {}
              }
              var target2 = modalRole;
              if (target2.id === "GURU" && typeof S.isTeacherAccessComplete === "function" && !S.isTeacherAccessComplete()) {
                openTeacherGate(target2);
                return;
              }
              closePortalModal();
              activatePortalRole(target2);
            } else {
              var failSt = typeof S.recordPinFailure === "function" ? S.recordPinFailure(modalRole.id) : { locked: false, fails: 1, maxAttempts: 5, remainingSec: 0 };
              if (portalPinErr) {
                portalPinErr.textContent = failSt.locked
                  ? ("PIN salah 5x! Portal dikunci " + failSt.remainingSec + " detik.")
                  : ("PIN salah (" + failSt.fails + "/" + failSt.maxAttempts + "). Coba lagi.");
              }
              pinBuf = ""; updatePinDots();
            }
          }
        }
      });
      portalPinPad.appendChild(btn);
    });
  }

  document.getElementById("portalPinResetBtn")?.addEventListener("click", function () {
    if (!modalRole) return;
    if (portalPinErr) portalPinErr.textContent = "";
    var hasAdminPin = Boolean(portalState.pins.ADMIN);
    var pol = typeof S.getAuthorityPolicy === "function" ? S.getAuthorityPolicy() : {};
    var pukHash = String(pol.recoveryPukHash || "");
    var sess = (global.UnifiedBridge && global.UnifiedBridge.getCloudSession) ? global.UnifiedBridge.getCloudSession() : null;
    var isAdminCloud = Boolean(sess && sess.token && sess.user && sess.user.role === "ADMIN");
    var isSyncedLocked = Boolean(global.UnifiedBridge && global.UnifiedBridge.isMasterLockedOnThisDevice && global.UnifiedBridge.isMasterLockedOnThisDevice());

    if (isAdminCloud) {
      isPinSetup = true; pinBuf = "";
      hidePinResetAuth();
      document.getElementById("portalModalDesc").textContent = "Terverifikasi Sesi Admin GAS — masukkan 6 digit PIN baru untuk " + modalRole.shortLabel + ".";
      updatePinDots();
      return;
    }

    if (hasAdminPin || pukHash || isSyncedLocked) {
      if (!hasAdminPin && !pukHash && isSyncedLocked) {
        if (portalPinErr) portalPinErr.textContent = "Otoritas ditolak: reset PIN terkunci di perangkat Guru/TU. Minta Admin mengatur PIN/PUK.";
        return;
      }
      if (pinResetAuthBox && pinResetAuthInp) {
        if (pinResetAuthHint) {
          pinResetAuthHint.textContent = "Reset PIN " + modalRole.shortLabel + " membutuhkan otoritas Admin / Kepala Sekolah. Masukkan PIN Admin saat ini atau Kode Pemulihan (PUK).";
        }
        pinResetAuthBox.style.display = "block";
        pinResetAuthInp.value = "";
        pinResetAuthInp.focus();
      }
      return;
    }

    isPinSetup = true; pinBuf = "";
    document.getElementById("portalModalDesc").textContent = "Masukkan 6 digit PIN baru untuk " + modalRole.shortLabel + ".";
    updatePinDots();
  });

  pinResetAuthCancelBtn?.addEventListener("click", hidePinResetAuth);
  pinResetAuthVerifyBtn?.addEventListener("click", async function () {
    if (!modalRole || !pinResetAuthInp) return;
    var val = String(pinResetAuthInp.value || "").trim();
    if (!val) {
      if (portalPinErr) portalPinErr.textContent = "Masukkan PIN Admin atau Kode Pemulihan (PUK).";
      return;
    }
    var pol = typeof S.getAuthorityPolicy === "function" ? S.getAuthorityPolicy() : {};
    var okAdminPin = Boolean(portalState.pins.ADMIN && (await sha256Hex("SIM:ADMIN:" + val)) === portalState.pins.ADMIN);
    var okPuk = Boolean(pol.recoveryPukHash && (await sha256Hex("SIM:PUK:" + val.toUpperCase())) === pol.recoveryPukHash);
    if (!okAdminPin && !okPuk) {
      if (portalPinErr) portalPinErr.textContent = "Otoritas ditolak: PIN Admin atau Kode Pemulihan (PUK) salah.";
      return;
    }
    hidePinResetAuth();
    if (portalPinErr) portalPinErr.textContent = "";
    isPinSetup = true; pinBuf = "";
    document.getElementById("portalModalDesc").textContent = "Otoritas terverifikasi! Masukkan 6 digit PIN baru untuk " + modalRole.shortLabel + ".";
    updatePinDots();
  });
  document.getElementById("portalModalClose")?.addEventListener("click", closePortalModal);
  document.getElementById("btnTogglePortalGas")?.addEventListener("click", function () {
    var gf = document.getElementById("portalGasForm");
    var pe = document.getElementById("pgError");
    if (!gf) return;
    var show = gf.style.display === "none" || !gf.style.display;
    gf.style.display = show ? "flex" : "none";
    if (pe) { pe.style.display = "none"; pe.textContent = ""; }
    if (show) {
      var uInp = document.getElementById("pgUser");
      if (uInp) setTimeout(function () { try { uInp.focus(); } catch (e) {} }, 40);
    }
  });
  document.getElementById("portalGasForm")?.addEventListener("submit", function (e) {
    e.preventDefault();
    var uInp = document.getElementById("pgUser");
    var pInp = document.getElementById("pgPass");
    var errEl = document.getElementById("pgError");
    var subBtn = document.getElementById("pgSubmitBtn");
    var u = uInp ? uInp.value.trim() : "";
    var pw = pInp ? pInp.value : "";
    if (!u || !pw) return;
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
    if (!global.SEApi || !global.SEApi.hasServer || !global.SEApi.hasServer()) {
      if (errEl) { errEl.textContent = "URL Web App Cloud GAS (/exec) belum diatur oleh Admin. Masuk Tata Kelola → Cloud GAS terlebih dahulu."; errEl.style.display = "block"; }
      return;
    }
    var origTxt = subBtn ? subBtn.textContent : "Login ke Server Cloud GAS";
    if (subBtn) { subBtn.disabled = true; subBtn.textContent = "Memverifikasi..."; }
    var doneReset = function () { if (subBtn) { subBtn.disabled = false; subBtn.textContent = origTxt; } };
    var targetModal = modalRole;
    if (targetModal && targetModal.studentLogin) {
      global.SEApi.call(null, "studentLogin", { username: u, password: pw }).then(function (data) {
        doneReset();
        var userObj = (data && data.user) || {};
        var st = S.getState();
        var matchedStu = (st.students || []).find(function (s) {
          return (userObj.nis && String(s.nis || "").trim() === String(userObj.nis).trim()) ||
                 (userObj.name && String(s.name || "").trim().toLowerCase() === String(userObj.name).trim().toLowerCase());
        });
        if (matchedStu) {
          populateStudentStep2(matchedStu);
          showToast("CLOUD GAS", "Akun GAS Terverifikasi", "Lanjutkan cek status wajah & No. WA aktif orang tua.");
          return;
        }
        closePortalModal();
        activatePortalRole(targetModal);
        showToast("CLOUD GAS", "Login Siswa Berhasil", "Selamat datang, " + (userObj.name || u) + ".");
      }).catch(function (err) {
        doneReset();
        if (errEl) { errEl.textContent = (err && err.message) || "Login siswa Cloud GAS gagal."; errEl.style.display = "block"; }
      });
    } else if (global.UnifiedBridge && typeof global.UnifiedBridge.loginCloudGas === "function") {
      global.UnifiedBridge.loginCloudGas(u, pw).then(function (stored) {
        doneReset();
        var usr = (stored && stored.user) || {};
        var gRole = String(usr.role || "GURU").toUpperCase();
        var mappedId = gRole === "ADMIN" ? "ADMIN" : (gRole === "KEPSEK" ? "KEPALA_SEKOLAH" : (gRole === "TAS" ? "TAS" : (targetModal && targetModal.id === "TAS" ? "TAS" : "GURU")));
        var targetRole = PORTALS.find(function (x) { return x.id === mappedId; }) || targetModal || PORTALS[3];
        if (global.UnifiedBridge && typeof global.UnifiedBridge.checkAndPullCloudSnapshot === "function") {
          global.UnifiedBridge.checkAndPullCloudSnapshot({ force: true }).catch(function () {});
        }
        if (targetRole.id === "GURU" && typeof S.isTeacherAccessComplete === "function" && !S.isTeacherAccessComplete()) {
          openTeacherGate(targetRole);
          showToast("CLOUD GAS", "Login Cloud Berhasil", "Lengkapi No. WA Aktif guru sebelum melanjutkan.");
          return;
        }
        closePortalModal();
        activatePortalRole(targetRole);
        showToast("CLOUD GAS", "Login Cloud Berhasil", "Terhubung sebagai " + (usr.name || u) + " (" + gRole + ").");
      }).catch(function (err) {
        doneReset();
        if (errEl) { errEl.textContent = (err && err.message) || "Login Cloud GAS gagal."; errEl.style.display = "block"; }
      });
    } else {
      doneReset();
      if (errEl) { errEl.textContent = "Modul Cloud GAS Bridge belum siap."; errEl.style.display = "block"; }
    }
  });

  function runStudentStep1Check() {
    var nisEl = document.getElementById("stuLoginNis");
    var dobEl = document.getElementById("stuLoginDob");
    var errEl = document.getElementById("stuLoginError");
    if (!nisEl || !dobEl || typeof S.verifyStudentCredentials !== "function") return;
    var res = S.verifyStudentCredentials(nisEl.value, dobEl.value);
    if (!res.ok) {
      if (errEl) { errEl.textContent = res.error; errEl.style.display = "block"; }
      return;
    }
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
    var matchedStu = (S.getState().students || []).find(function (x) { return x.id === res.student.id; }) || res.student;
    populateStudentStep2(matchedStu);
  }

  document.getElementById("btnStuCheckId")?.addEventListener("click", runStudentStep1Check);
  document.getElementById("btnStuBackStep1")?.addEventListener("click", function () {
    stopStuFaceCam();
    stuGateStudent = null;
    if (stuStep2Area) stuStep2Area.style.display = "none";
    if (stuStep1Area) stuStep1Area.style.display = "flex";
    var errEl = document.getElementById("stuLoginError");
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
  });
  stuAccessMethodSel?.addEventListener("change", refreshStudentStep2Ui);
  stuActiveWaInp?.addEventListener("input", refreshStudentStep2Ui);
  btnStuUseExistingWa?.addEventListener("click", function () {
    if (!stuGateExistingWa || !stuActiveWaInp) return;
    stuActiveWaInp.value = stuGateExistingWa;
    stuActiveWaInp.readOnly = true;
    var errEl = document.getElementById("stuLoginError");
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
    refreshStudentStep2Ui();
    showToast("WA ORTU", "Nomor WA Lama Dipilih", "Nomor " + stuGateExistingWa + " siap disimpan & dilanjutkan.");
  });
  btnStuEditNewWa?.addEventListener("click", function () {
    if (!stuActiveWaInp) return;
    stuActiveWaInp.readOnly = false;
    stuActiveWaInp.value = "";
    stuActiveWaInp.focus();
    refreshStudentStep2Ui();
  });
  function openWaTestLink(rawPhone, label) {
    var digits = typeof S.formatWaMeDigits === "function" ? S.formatWaMeDigits(rawPhone) : "";
    if (!digits) return;
    var scName = (S.getState().school && S.getState().school.schoolName) || "SIM Sekolah Pro";
    var msg = "Tes konfirmasi nomor WhatsApp aktif untuk " + label + " di " + scName + ".";
    var url = "https://wa.me/" + digits + "?text=" + encodeURIComponent(msg);
    try { window.open(url, "_blank", "noopener,noreferrer"); } catch (e) {}
    showToast("TES WHATSAPP", "Membuka WhatsApp", "Pastikan pesan tes menuju " + rawPhone + " tampil aktif di WhatsApp Anda.");
  }
  btnStuTestWa?.addEventListener("click", function () {
    if (!stuActiveWaInp || !S.isValidWaNumber(stuActiveWaInp.value)) return;
    openWaTestLink(S.normalizeWaNumber(stuActiveWaInp.value), (stuGateStudent && stuGateStudent.name) || "Portal Siswa/Ortu");
  });
  btnPgTestWa?.addEventListener("click", function () {
    if (!pgGateWa || !S.isValidWaNumber(pgGateWa.value)) return;
    openWaTestLink(S.normalizeWaNumber(pgGateWa.value), (pgGateName && pgGateName.value.trim()) || "Portal Guru");
  });
  btnStuOpenFaceCam?.addEventListener("click", function () {
    var errEl = document.getElementById("stuLoginError");
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (errEl) { errEl.textContent = "Kamera browser tidak tersedia pada perangkat ini. Gunakan 'Kamera HP / Foto' atau pilih Akses Alternatif."; errEl.style.display = "block"; }
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }).then(function (stream) {
      stuGateStream = stream;
      if (stuFaceVideo) {
        stuFaceVideo.srcObject = stream;
        if (typeof stuFaceVideo.play === "function") stuFaceVideo.play().catch(function () {});
      }
      if (stuFaceCamWrap) stuFaceCamWrap.style.display = "block";
    }).catch(function () {
      if (errEl) { errEl.textContent = "Izin kamera ditolak atau sedang dipakai aplikasi lain. Silakan pakai 'Kamera HP / Foto' atau jalur Akses Alternatif."; errEl.style.display = "block"; }
    });
  });
  btnStuCloseFaceCam?.addEventListener("click", stopStuFaceCam);
  btnStuCaptureFace?.addEventListener("click", async function () {
    if (!stuFaceVideo) return;
    var cvs = document.createElement("canvas");
    cvs.width = stuFaceVideo.videoWidth || 320;
    cvs.height = stuFaceVideo.videoHeight || 240;
    var ctx2d = cvs.getContext("2d");
    if (ctx2d) ctx2d.drawImage(stuFaceVideo, 0, 0, cvs.width, cvs.height);
    var dataUrl = cvs.toDataURL("image/jpeg", 0.55);
    var extracted = (global.SimGateScanner && typeof global.SimGateScanner.extractFaceFromCanvas === "function")
      ? await global.SimGateScanner.extractFaceFromCanvas(cvs)
      : null;
    if (extracted && Array.isArray(extracted.descriptor)) {
      if (stuGateCapturedDescs.length >= 2) stuGateCapturedDescs.shift();
      stuGateCapturedDescs.push(extracted.descriptor);
      stuGateCapturedThumb = extracted.thumb || dataUrl;
      stuGateCapturedEngine = extracted.engine || "local96d";
    }
    stuGateCapturedHash = (await sha256Hex("FACE:" + dataUrl.slice(0, 1200) + ":" + Date.now())).slice(0, 24);
    stopStuFaceCam();
    if (stuAccessMethodSel) stuAccessMethodSel.value = "face";
    refreshStudentStep2Ui();
    showToast("VERIFIKASI WAJAH", "Wajah Tersimpan (" + Math.max(1, stuGateCapturedDescs.length) + "/2 pose)", "Ciri wajah siap dicocokkan saat absensi gerbang pagi.");
  });
  stuFaceFileFallback?.addEventListener("change", async function (e) {
    var file = e.target && e.target.files && e.target.files[0];
    if (!file) return;
    var extracted = null;
    if (global.SimGateScanner && typeof global.SimGateScanner.extractFaceFromImageFile === "function") {
      try { extracted = await global.SimGateScanner.extractFaceFromImageFile(file); } catch (err) { extracted = null; }
    }
    if (extracted && Array.isArray(extracted.descriptor)) {
      if (stuGateCapturedDescs.length >= 2) stuGateCapturedDescs.shift();
      stuGateCapturedDescs.push(extracted.descriptor);
      stuGateCapturedThumb = extracted.thumb || "";
      stuGateCapturedEngine = extracted.engine || "local96d";
    }
    stuGateCapturedHash = (await sha256Hex("FACEFILE:" + file.name + ":" + file.size + ":" + Date.now())).slice(0, 24);
    if (stuAccessMethodSel) stuAccessMethodSel.value = "face";
    refreshStudentStep2Ui();
    showToast("VERIFIKASI WAJAH", "Foto Wajah Tersimpan", "Wajah siap dipakai absen gerbang pagi & bisa diedit kapan saja.");
    e.target.value = "";
  });

  portalStudentForm?.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!stuGateStudent) {
      runStudentStep1Check();
      return;
    }
    var p = PORTALS.find(function (x) { return x.id === "SISWA_ORTU"; });
    var errEl = document.getElementById("stuLoginError");
    var res = typeof S.completeStudentPortalAccess === "function"
      ? S.completeStudentPortalAccess(stuGateStudent.id, {
          waNumber: stuActiveWaInp ? stuActiveWaInp.value : "",
          accessMethod: stuAccessMethodSel ? stuAccessMethodSel.value : "alt",
          faceCaptured: Boolean(stuGateCapturedHash || stuGateCapturedDescs.length),
          faceTemplateHash: stuGateCapturedHash,
          faceDescriptor: stuGateCapturedDescs.length ? stuGateCapturedDescs[stuGateCapturedDescs.length - 1] : null,
          faceDescriptors: stuGateCapturedDescs.slice(0, 2),
          faceThumb: stuGateCapturedThumb,
          faceEngine: stuGateCapturedEngine
        })
      : { ok: false, error: "Modul validasi akses siswa tidak tersedia." };
    if (!res.ok) {
      if (errEl) { errEl.textContent = res.error; errEl.style.display = "block"; }
      return;
    }
    if (errEl) { errEl.style.display = "none"; errEl.textContent = ""; }
    var nisEl = document.getElementById("stuLoginNis");
    var dobEl = document.getElementById("stuLoginDob");
    if (nisEl) nisEl.value = "";
    if (dobEl) dobEl.value = "";
    closePortalModal();
    activatePortalRole(p);
    showToast("PORTAL SISWA & ORTU", "Akses & No. WA Tersimpan", "Nomor WA aktif " + res.student.parentPhone + " tersimpan & disinkronkan.");
  });

  pgGateGtkSel?.addEventListener("change", function () {
    var chosen = (S.getState().staff || []).find(function (m) { return m.id === pgGateGtkSel.value; });
    if (!chosen) return;
    if (pgGateName) pgGateName.value = chosen.name || "";
    if (pgGateNip) pgGateNip.value = chosen.nip || "";
    updateTeacherGateExistingWa(chosen.phone || "", chosen.phoneUpdatedAt || "");
  });
  [pgGateName, pgGateWa].filter(Boolean).forEach(function (inp) {
    inp.addEventListener("input", refreshTeacherGateUi);
  });
  btnPgUseExistingWa?.addEventListener("click", function () {
    if (!pgGateExistingWa || !pgGateWa) return;
    pgGateWa.value = pgGateExistingWa;
    pgGateWa.readOnly = true;
    if (pgGateError) { pgGateError.style.display = "none"; pgGateError.textContent = ""; }
    refreshTeacherGateUi();
  });
  btnPgEditNewWa?.addEventListener("click", function () {
    if (!pgGateWa) return;
    pgGateWa.readOnly = false;
    pgGateWa.value = "";
    pgGateWa.focus();
    refreshTeacherGateUi();
  });
  portalTeacherGate?.addEventListener("submit", function (e) {
    e.preventDefault();
    var res = typeof S.completeTeacherPortalAccess === "function"
      ? S.completeTeacherPortalAccess({
          staffId: pgGateGtkSel ? pgGateGtkSel.value : "",
          teacherName: pgGateName ? pgGateName.value : "",
          teacherNip: pgGateNip ? pgGateNip.value : "",
          waNumber: pgGateWa ? pgGateWa.value : ""
        })
      : { ok: false, error: "Modul validasi data guru tidak tersedia." };
    if (!res.ok) {
      if (pgGateError) { pgGateError.textContent = res.error; pgGateError.style.display = "block"; }
      return;
    }
    var target = portalTeacherTarget || PORTALS.find(function (x) { return x.id === "GURU"; });
    closePortalModal();
    activatePortalRole(target);
    showToast("PORTAL GURU", "Data & No. WA Guru Tersimpan", "Selamat bertugas, " + res.teacher.name + " (WA: " + res.teacher.phone + ").");
  });

  // =========================================================================
  // INTERACTIVE CALENDAR + AGENDA
  // =========================================================================
  var monthNames = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  var today = new Date(), viewY = today.getFullYear(), viewM = today.getMonth(), selectedIso = S.todayIso();
  var agendas = Array.isArray(S.getState().agendas) ? S.getState().agendas.slice() : S.safeParse(S.AGENDA_KEY, []);
  function refreshPeriodAgendasFromStore() {
    var stAg = S.getState().agendas;
    agendas = Array.isArray(stAg) ? stAg.slice() : [];
    try { localStorage.setItem(S.AGENDA_KEY, JSON.stringify(agendas)); } catch (e) {}
    if (typeof renderCalendar === "function") renderCalendar();
    if (typeof renderAgendas === "function") renderAgendas();
  }
  global.SimRefreshPeriodAgendas = refreshPeriodAgendasFromStore;
  var editAgendaId = null;

  function saveAgendas() {
    try { localStorage.setItem(S.AGENDA_KEY, JSON.stringify(agendas)); } catch (e) {}
    if (typeof S.mutate === "function") {
      S.mutate(function (s) { s.agendas = agendas.slice(); }, "Sinkron Agenda Kalender", agendas.length + " agenda");
    }
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === "function") global.UnifiedBridge.notifyExternalChange("agendas");
  }
  var calMainFilter = "all";
  function getMergedCalendarItems() {
    var out = agendas.map(function (a) {
      return Object.assign({}, a, { source: "sim", kind: a.type === "pengumuman" ? "pengumuman" : "agenda" });
    });
    try {
      var bridgeRaw = localStorage.getItem("sim_pip_public_notifs_v1");
      var bridge = bridgeRaw ? JSON.parse(bridgeRaw) : null;
      if (bridge && Array.isArray(bridge.items)) {
        bridge.items.forEach(function (pi) {
          if (!pi || !pi.title || !pi.date) return;
          out.push({
            id: "pip:" + (pi.id || pi.title),
            date: String(pi.date).slice(0, 10),
            type: "pip",
            kind: "pip",
            source: "pip",
            title: String(pi.title),
            note: String(pi.body || "")
          });
        });
      }
    } catch (e) {}
    return out;
  }
  function getSimCountdownBadge(isoStr) {
    var tMs = Date.parse(String(isoStr || "").slice(0, 10) + "T00:00:00Z");
    var nMs = Date.parse(S.todayIso() + "T00:00:00Z");
    if (isNaN(tMs) || isNaN(nMs)) return null;
    var diff = Math.round((tMs - nMs) / 86400000);
    if (diff === 0) return { label: "HARI INI", cls: "cd-today" };
    if (diff === 1) return { label: "BESOK", cls: "cd-soon" };
    if (diff > 1 && diff <= 14) return { label: "H-" + diff, cls: diff <= 3 ? "cd-soon" : "cd-upcoming" };
    return null;
  }
  function renderCalendar() {
    var titleEl = document.getElementById("calMonthTitle"), grid = document.getElementById("calDaysGrid");
    if (!titleEl || !grid) return;
    titleEl.textContent = monthNames[viewM] + " " + viewY;
    grid.innerHTML = "";
    var allItems = getMergedCalendarItems().filter(function (it) { return calMainFilter === "all" || it.kind === calMainFilter; });
    var byDate = {};
    allItems.forEach(function (it) {
      if (!byDate[it.date]) byDate[it.date] = [];
      if (byDate[it.date].indexOf(it.kind) < 0) byDate[it.date].push(it.kind);
    });
    var firstDay = new Date(viewY, viewM, 1).getDay(), daysInM = new Date(viewY, viewM + 1, 0).getDate();
    var todayIso = S.todayIso();
    for (var i = 0; i < firstDay; i++) { var emp = document.createElement("div"); emp.className = "cal-day-btn is-empty"; grid.appendChild(emp); }
    for (var d = 1; d <= daysInM; d++) {
      (function (dayNum) {
        var iso = viewY + "-" + String(viewM + 1).padStart(2, "0") + "-" + String(dayNum).padStart(2, "0");
        var isSun = new Date(viewY, viewM, dayNum).getDay() === 0;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cal-day-btn" + (isSun ? " is-sunday" : "") + (iso === todayIso ? " is-today" : "") + (iso === selectedIso ? " is-selected" : "");
        btn.textContent = String(dayNum);
        var kinds = byDate[iso];
        if (kinds && kinds.length) {
          var rowDots = document.createElement("span");
          rowDots.className = "cal-dots-row";
          kinds.slice(0, 3).forEach(function (k) {
            var dot = document.createElement("i");
            dot.className = "cal-event-dot" + (k === "pengumuman" ? " is-pengumuman" : (k === "pip" ? " is-pip" : ""));
            rowDots.appendChild(dot);
          });
          btn.appendChild(rowDots);
        }
        btn.addEventListener("click", function () { selectedIso = iso; renderCalendar(); renderAgendas(); });
        grid.appendChild(btn);
      })(d);
    }
  }
  var agendaFormOpen = false;
  function renderTodaySummaryStrip() {
    var host = document.getElementById("todaySummaryStrip");
    if (!host || !S || typeof S.getState !== "function") return;
    var st = S.getState() || {};
    var sch = st.school || {};
    var today = S.todayIso();
    var stuTotal = Array.isArray(st.students) ? st.students.length : 0;
    var attToday = (Array.isArray(st.attendance) ? st.attendance : []).filter(function (a) { return a && a.date === today; });
    var hadirCnt = attToday.filter(function (a) { return String(a.status || "").toUpperCase() === "H"; }).length;
    var staffTotal = Array.isArray(st.staff) ? st.staff.length : 0;
    var gtkAttToday = (Array.isArray(st.staffAttendance) ? st.staffAttendance : []).filter(function (a) { return a && a.date === today && a.checkInTime; }).length;
    var gtkPlgToday = (Array.isArray(st.staffAttendance) ? st.staffAttendance : []).filter(function (a) { return a && a.date === today && a.checkOutTime; }).length;
    var tatibCnt = (Array.isArray(st.bkPoints) ? st.bkPoints : []).filter(function (p) { return p && p.type !== "PRESTASI"; }).length;
    var dispCnt = (Array.isArray(st.dispositions) ? st.dispositions : []).filter(function (d) { return d && String(d.status || "").toLowerCase() !== "selesai"; }).length;
    var agItems = typeof getMergedCalendarItems === "function" ? getMergedCalendarItems() : [];
    var agToday = agItems.filter(function (it) { return it && it.date === today; }).length;
    var schedInfo = (typeof S.getMyDistributedSchedule === "function") ? S.getMyDistributedSchedule() : null;
    var schedTodayCnt = (schedInfo && Array.isArray(schedInfo.today)) ? schedInfo.today.length : 0;
    var revTxt = (global.UnifiedBridge && typeof global.UnifiedBridge.getLastRemoteRev === "function") ? ("Rev #" + (global.UnifiedBridge.getLastRemoteRev() || 0)) : "Mode Lokal";
    var lastBkIso = "";
    try { lastBkIso = localStorage.getItem("sim_last_backup_at") || (typeof S.getSecurityMeta === "function" ? (S.getSecurityMeta().lastBackupAt || "") : ""); } catch (e) {}
    var bkDays = lastBkIso ? Math.floor((Date.now() - new Date(lastBkIso).getTime()) / 86400000) : 99;
    var bkWarn = !lastBkIso || (isFinite(bkDays) && bkDays >= 7);
    var bkLabel = bkWarn ? "⚠ Backup >7 hari" : ("Backup: " + String(lastBkIso).slice(0, 10));
    var roleLbl = S.roleDisplayLabel ? S.roleDisplayLabel() : S.getActiveRole();
    var cards = [
      { cls: "is-accent", ws: "waka", kicker: "Jadwal Hari Ini", val: schedTodayCnt ? (schedTodayCnt + " Sesi") : "Lihat Jadwal", sub: (schedInfo && schedInfo.teacherName ? schedInfo.teacherName : roleLbl) + " • " + today },
      { cls: "is-ok", ws: "attendance", kicker: "Presensi Siswa", val: attToday.length ? (hadirCnt + " / " + attToday.length + " H") : "Belum Diisi", sub: stuTotal ? ("Total " + stuTotal + " peserta didik terdaftar") : "Buka modul Presensi & QR" },
      { cls: "is-accent", act: "staffAtt", kicker: "GTK Hadir Hari Ini", val: staffTotal ? (gtkAttToday + " / " + staffTotal + " GTK") : "Data GTK Kosong", sub: gtkAttToday ? (gtkPlgToday + " sudah pulang • Klik rekap QR") : "Klik untuk scan QR Guru / Rekap" },
      { cls: "is-warn", ws: "habits_wali", kicker: "Perlu Tindak Lanjut", val: (agToday + tatibCnt + dispCnt) + " Item", sub: agToday + " agenda • " + tatibCnt + " tatib • " + dispCnt + " disposisi" },
      { cls: bkWarn ? "is-warn" : "is-sky", ws: "governance", kicker: "Cloud & Periode Aktif", val: (sch.semester || "Ganjil") + " " + (sch.academicYear || "2026/2027"), sub: revTxt + " • " + bkLabel }
    ];
    host.innerHTML = cards.map(function (c) {
      return '<div class="ts-card ' + c.cls + '" role="button" tabindex="0" data-ts-ws="' + S.esc(c.ws || "") + '" data-ts-act="' + S.esc(c.act || "") + '">' +
        '<span class="ts-kicker">' + S.esc(c.kicker) + '</span>' +
        '<strong class="ts-value">' + S.esc(c.val) + '</strong>' +
        '<span class="ts-sub">' + S.esc(c.sub) + '</span></div>';
    }).join("");
    host.querySelectorAll("[data-ts-ws]").forEach(function (el) {
      var go = function () {
        var act = el.getAttribute("data-ts-act");
        if (act === "staffAtt" && global.SimQrAddons && typeof global.SimQrAddons.openStaffAttendanceRecapModal === "function") {
          global.SimQrAddons.openStaffAttendanceRecapModal();
          return;
        }
        var target = el.getAttribute("data-ts-ws");
        if (target && typeof openWorkspace === "function") openWorkspace(target, null, true);
      };
      el.addEventListener("click", go);
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  function openTvDisplayOverlay() {
    var existing = document.getElementById("tvDisplayOverlay");
    if (existing) existing.remove();
    var ov = document.createElement("div");
    ov.id = "tvDisplayOverlay";
    ov.className = "tv-display-overlay";
    var st = (S && typeof S.getState === "function") ? S.getState() : {};
    var sch = st.school || {};
    var items = typeof getMergedCalendarItems === "function" ? getMergedCalendarItems() : [];
    var today = S.todayIso();
    var todayList = items.filter(function (x) { return x && x.date === today; });
    var upcomingList = items.filter(function (x) { return x && x.date > today; }).sort(function (a, b) { return a.date.localeCompare(b.date); }).slice(0, 6);
    var renderItems = function (arr, emptyMsg) {
      if (!arr.length) return '<div style="opacity:.65;font-size:0.95rem;">' + S.esc(emptyMsg) + '</div>';
      return arr.map(function (it) {
        var cCls = it.source === "pip" ? " is-pip" : (it.kind === "pengumuman" ? " is-pengumuman" : "");
        return '<div class="tv-item' + cCls + '"><div style="font-size:0.78rem;opacity:.75;margin-bottom:2px;">' + S.esc((it.source === "pip" ? "INFO PIP" : String(it.type || "AGENDA").toUpperCase()) + " • " + it.date) + '</div>' +
          '<div style="font-size:1.1rem;font-weight:800;">' + S.esc(it.title) + '</div>' +
          (it.note ? '<div style="font-size:0.9rem;opacity:.82;margin-top:3px;">' + S.esc(it.note) + '</div>' : '') + '</div>';
      }).join("");
    };
    ov.innerHTML =
      '<div class="tv-display-top">' +
      '<div><div style="font-size:0.85rem;letter-spacing:.1em;color:#5eead4;font-weight:800;text-transform:uppercase;">' + S.esc(sch.schoolName || "SIM Sekolah Pro") + ' • Mode Display TV Informasi</div>' +
      '<div id="tvDateLabel" style="font-size:1.15rem;opacity:.88;margin-top:4px;"></div></div>' +
      '<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">' +
      '<div id="tvClockLabel" class="tv-clock">--:--:--</div>' +
      '<button type="button" id="btnCloseTvDisplay" class="btn-outline" style="color:#fff;border-color:rgba(255,255,255,.35);">Tutup Display TV (Esc)</button>' +
      '</div></div>' +
      '<div class="tv-display-grid">' +
      '<div class="tv-panel"><h3 style="margin:0;color:#5eead4;">Agenda &amp; Pengumuman Hari Ini</h3>' + renderItems(todayList, "Tidak ada agenda terjadwal khusus hari ini.") + '</div>' +
      '<div class="tv-panel"><h3 style="margin:0;color:#fbbf24;">Agenda Mendatang</h3>' + renderItems(upcomingList, "Belum ada agenda mendatang.") + '</div>' +
      '</div>' +
      '<div style="text-align:center;font-size:0.82rem;opacity:.62;">TP ' + S.esc(sch.academicYear || "2026/2027") + ' • Semester ' + S.esc(sch.semester || "Ganjil") + ' • Diperbarui otomatis dari Kalender Akademik &amp; Pengumuman</div>';
    document.body.appendChild(ov);
    var days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    var months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    var tick = function () {
      var now = new Date();
      var ck = ov.querySelector("#tvClockLabel");
      var dt = ov.querySelector("#tvDateLabel");
      if (ck) ck.textContent = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0") + ":" + String(now.getSeconds()).padStart(2, "0") + " WIB";
      if (dt) dt.textContent = days[now.getDay()] + ", " + now.getDate() + " " + months[now.getMonth()] + " " + now.getFullYear();
    };
    tick();
    var tvTimer = setInterval(tick, 1000);
    var closeTv = function () {
      clearInterval(tvTimer);
      document.removeEventListener("keydown", onEsc);
      if (ov.parentNode) ov.remove();
    };
    var onEsc = function (e) { if (e.key === "Escape") closeTv(); };
    document.addEventListener("keydown", onEsc);
    ov.querySelector("#btnCloseTvDisplay")?.addEventListener("click", closeTv);
  }

  function renderAgendas() {
    var lbl = document.getElementById("selectedDateLabel"), list = document.getElementById("agendaList"), cnt = document.getElementById("statAgendaCount");
    var canAnn = typeof S.canRole === "function" ? S.canRole("manageAnnouncements") : true;
    var agForm = document.getElementById("agendaForm");
    var agToggle = document.getElementById("btnToggleAgendaForm");
    if (agToggle) {
      agToggle.style.display = canAnn ? "inline-flex" : "none";
      agToggle.textContent = agendaFormOpen ? "Tutup Form" : "+ Tambah Agenda";
    }
    if (agForm) agForm.style.display = (canAnn && agendaFormOpen) ? "flex" : "none";
    if (typeof renderTodaySummaryStrip === "function") renderTodaySummaryStrip();
    if (typeof refreshWaNotifications === "function") refreshWaNotifications({ announceNew: false });
    if (lbl) lbl.textContent = selectedIso;
    var merged = getMergedCalendarItems();
    if (cnt) cnt.textContent = String(merged.length);
    if (!list) return;
    list.innerHTML = "";
    if (!canAnn) {
      var notice = document.createElement("p");
      notice.style.cssText = "font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;";
      notice.textContent = "Mode baca agenda (" + (S.roleDisplayLabel ? S.roleDisplayLabel() : "Peran Terbatas") + "). Penambahan/edit agenda dikelola Admin, Kepala Sekolah, atau TAS.";
      list.appendChild(notice);
    }
    var visible = merged.filter(function (it) { return calMainFilter === "all" || it.kind === calMainFilter; });
    if (!visible.length) {
      list.innerHTML += '<p style="font-size:0.84rem;color:var(--text-muted);">Belum ada agenda kategori ini. Pilih tanggal dan tambahkan catatan.</p>';
      return;
    }
    visible.slice().sort(function (a, b) { return a.date === selectedIso ? -1 : b.date === selectedIso ? 1 : a.date.localeCompare(b.date); }).forEach(function (item) {
      var row = document.createElement("div");
      var isPip = item.source === "pip";
      row.className = "agenda-item" + (item.kind === "pengumuman" ? " is-pengumuman" : (isPip ? " is-pip" : ""));
      var cd = getSimCountdownBadge(item.date);
      var cdHtml = cd ? '<span class="agenda-badge ' + cd.cls + '">' + S.esc(cd.label) + '</span>' : '';
      var shareMsg = "*" + (isPip ? "INFO PIP" : item.kind.toUpperCase()) + "*\n" + item.title + "\nTanggal: " + item.date + (item.note ? "\n" + item.note : "");
      row.innerHTML = '<div>' + cdHtml + '<span class="agenda-badge ' + S.esc(item.kind) + '">' + S.esc(isPip ? "PIP" : item.type) + '</span>' +
        '<div style="font-weight:700;font-size:0.88rem;">' + S.esc(item.title) + '</div>' +
        '<div style="font-size:0.76rem;color:var(--text-muted);">' + S.esc(item.date + (item.note ? " • " + item.note : "")) + '</div></div>' +
        (isPip
          ? '<div class="action-row"><a class="btn-outline btn-sm" href="pip/index.html#dashboard">Buka PIP</a><a class="btn-outline btn-sm" href="https://wa.me/?text=' + encodeURIComponent(shareMsg) + '" target="_blank" rel="noopener">WA</a></div>'
          : (canAnn ? '<div class="action-row"><a class="btn-outline btn-sm" href="https://wa.me/?text=' + encodeURIComponent(shareMsg) + '" target="_blank" rel="noopener">WA</a><button type="button" class="btn-outline btn-sm" data-ag-edit="1">Edit</button><button type="button" class="btn-danger btn-sm" data-ag-del="1">Hapus</button></div>' : ''));
      var editBtn = row.querySelector("[data-ag-edit]");
      if (editBtn) editBtn.addEventListener("click", function () {
        if (!S.canRole("manageAnnouncements")) return;
        SimUI.openEditModal({
          title: "Edit Agenda / Pengumuman",
          fields: [
            { id: "date", label: "Tanggal", type: "date", value: item.date, required: true },
            { id: "type", label: "Jenis", type: "select", value: item.type, options: [["agenda", "Agenda"], ["pengumuman", "Pengumuman"]] },
            { id: "title", label: "Judul Agenda", value: item.title, required: true, full: true },
            { id: "note", label: "Keterangan Singkat", type: "textarea", value: item.note || "", full: true }
          ],
          onSave: function (v) {
            agendas = agendas.map(function (a) {
              return a.id === item.id ? { id: a.id, date: v.date || item.date, type: v.type, title: v.title, note: v.note } : a;
            });
            selectedIso = v.date || selectedIso;
            saveAgendas(); renderCalendar(); renderAgendas();
            SimUI.toast("Agenda Diperbarui", v.title);
          }
        });
      });
      var delBtn = row.querySelector("[data-ag-del]");
      if (delBtn) delBtn.addEventListener("click", function () {
        if (!S.canRole("manageAnnouncements")) return;
        SimUI.confirm("Hapus Agenda?", "Pastikan Anda yakin ingin menghapus agenda \"" + item.title + "\" (" + item.date + ")?", function () {
          var backupItem = Object.assign({}, item);
          agendas = agendas.filter(function (a) { return a.id !== item.id; });
          if (editAgendaId === item.id) editAgendaId = null;
          saveAgendas(); renderCalendar(); renderAgendas();
          SimUI.toastUndo("Agenda Dihapus", item.title, function () {
            agendas.unshift(backupItem);
            saveAgendas(); renderCalendar(); renderAgendas();
            SimUI.toast("Agenda Dipulihkan", backupItem.title, "UNDO");
          }, 10000);
        });
      });
      list.appendChild(row);
    });
  }
  document.getElementById("calTodayBtn")?.addEventListener("click", function () {
    var now = new Date(); viewY = now.getFullYear(); viewM = now.getMonth(); selectedIso = S.todayIso(); renderCalendar(); renderAgendas();
  });
  document.querySelectorAll("[data-cal-main-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      calMainFilter = btn.getAttribute("data-cal-main-filter") || "all";
      document.querySelectorAll("[data-cal-main-filter]").forEach(function (x) { x.classList.toggle("is-active", x === btn); });
      renderCalendar(); renderAgendas();
    });
  });
  document.getElementById("prevMonthBtn")?.addEventListener("click", function () { viewM--; if (viewM < 0) { viewM = 11; viewY--; } renderCalendar(); });
  document.getElementById("nextMonthBtn")?.addEventListener("click", function () { viewM++; if (viewM > 11) { viewM = 0; viewY++; } renderCalendar(); });
  document.getElementById("agendaForm")?.addEventListener("submit", function (e) {
    e.preventDefault();
    if (typeof S.canRole === "function" && !S.canRole("manageAnnouncements")) {
      showToast(APP_SERIES, "Akses Dibatasi", "Hanya Admin, Kepala Sekolah, atau TAS yang berhak mengubah agenda.");
      return;
    }
    var tInp = document.getElementById("agendaTitleInput"), nInp = document.getElementById("agendaNoteInput"), ty = document.getElementById("agendaTypeSelect");
    var t = tInp.value.trim(); if (!t) return;
    if (editAgendaId) {
      agendas = agendas.map(function (a) { return a.id === editAgendaId ? { id: a.id, date: selectedIso, type: ty.value, title: t, note: nInp.value.trim() } : a; });
      editAgendaId = null;
      var subBtn = document.querySelector("#agendaForm button[type=submit]");
      if (subBtn) subBtn.textContent = "Simpan Agenda";
    } else {
      agendas.push({ id: S.uid("evt"), date: selectedIso, type: ty.value, title: t, note: nInp.value.trim() });
    }
    saveAgendas(); tInp.value = ""; nInp.value = ""; renderCalendar(); renderAgendas();
    if (typeof refreshWaNotifications === "function") refreshWaNotifications({ announceNew: true });
  });

  // =========================================================================
  // DRAGGABLE FLOATING WHATSAPP ADMIN (+628315882350) + NOTIFIKASI AGENDA/PENGUMUMAN
  // =========================================================================
  var _waToastSeenMap = {};

  function playNotifChime() {
    if (S && typeof S.isNotifMuted === "function" && S.isNotifMuted()) return;
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      var ac = new AudioCtx();
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ac.currentTime + 0.14);
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ac.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.3);
      setTimeout(function () { try { ac.close(); } catch (e) {} }, 400);
    } catch (e) {}
  }

  function openWaBroadcastPicker() {
    if (!S || typeof S.buildWaBroadcastList !== "function") return;
    var classes = (typeof S.STANDARD_CLASSES_SMP !== "undefined" && Array.isArray(S.STANDARD_CLASSES_SMP))
      ? S.STANDARD_CLASSES_SMP
      : ["VII-A", "VII-B", "VIII-A", "VIII-B", "IX-A", "IX-B"];
    var opts = [["ALL_GTK", "Semua GTK (Guru & TAS)"], ["ALL_STU", "Semua Orang Tua Siswa"]].concat(
      classes.map(function (c) { return [c, "Ortu Kelas " + c]; })
    );
    if (typeof SimUI !== "undefined" && typeof SimUI.openEditModal === "function") {
      SimUI.openEditModal({
        title: "Salin Daftar Nomor WA Massal (+628...)",
        fields: [
          { id: "target", label: "Pilih Grup Tujuan Broadcast WA / Fonnte", type: "select", value: "ALL_GTK", options: opts, full: true }
        ],
        onSave: function (vals) {
          var res = S.buildWaBroadcastList(vals.target || "ALL_GTK");
          if (!res.count) {
            showToast("WA KOSONG", "Belum Ada Nomor WA Valid", "Lengkapi No. WA +628... pada grup " + vals.target + " terlebih dahulu.");
            return;
          }
          if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === "function") {
            global.navigator.clipboard.writeText(res.text).catch(function () {});
          }
          showToast("DISALIN", res.count + " Nomor WA (+628...) Disalin", "Siap ditempel ke WhatsApp Broadcast atau Fonnte (" + vals.target + ").");
        }
      });
    }
  }
  global.SimOpenWaBroadcastPicker = openWaBroadcastPicker;

  function refreshWaNotifications(opts) {
    opts = opts || {};
    var badgeEl = document.getElementById("waNotifBadge");
    var topBadgeEl = document.getElementById("topbarNotifBadge");
    var topBtnEl = document.getElementById("topbarNotifBtn");
    var secEl = document.getElementById("waNotifSection");
    if (!S || typeof S.getActiveNotifications !== "function") return null;
    var info = S.getActiveNotifications({ daysAhead: 30 });
    var muted = typeof S.isNotifMuted === "function" ? S.isNotifMuted() : false;
    // Tampilkan angka jumlah Agenda/Pengumuman aktif secara jelas & berkedip (1=1, 2=2, dst)
    var badgeCount = info.items.length;
    var badgeTxt = badgeCount > 9 ? "9+" : String(badgeCount);
    var badgeTitle = badgeCount + " Agenda / Pengumuman aktif" + (info.unreadCount > 0 ? (" (" + info.unreadCount + " belum dibaca)") : "");
    [badgeEl, topBadgeEl].forEach(function (el) {
      if (!el) return;
      if (badgeCount > 0) {
        el.style.display = "inline-flex";
        el.textContent = badgeTxt;
        el.title = badgeTitle;
        el.classList.add("is-blinking");
      } else {
        el.style.display = "none";
        el.textContent = "0";
        el.classList.remove("is-blinking");
      }
    });
    if (topBtnEl) {
      topBtnEl.classList.toggle("has-notifs", badgeCount > 0);
      topBtnEl.title = badgeCount > 0 ? badgeTitle : "Belum ada agenda/pengumuman aktif";
    }
    var isNotifOnly = Boolean(waWidget && waWidget.classList.contains("is-notif-only"));
    var canManageAnn = Boolean(S && typeof S.canRole === "function" && S.canRole("manageAnnouncements"));
    var readOnlyNotif = isNotifOnly || !canManageAnn;
    var waTitleEl = document.getElementById("waBubbleTitle");
    var waSubEl = document.getElementById("waBubbleSubtitle");
    if (waTitleEl) waTitleEl.textContent = isNotifOnly ? "Agenda & Pengumuman" : "Admin SIM Sekolah";
    if (waSubEl) {
      waSubEl.textContent = isNotifOnly ? "Informasi aktif sekolah" : "Online • Layanan GTK & TAS";
      waSubEl.style.color = isNotifOnly ? "var(--text-muted)" : "#16a34a";
    }
    if (secEl) {
      if (!info.items.length) {
        if (isNotifOnly) {
          secEl.style.display = "block";
          secEl.innerHTML = '<div class="wa-notif-empty">Belum ada agenda atau pengumuman aktif saat ini.</div>';
        } else {
          secEl.style.display = "none";
          secEl.innerHTML = "";
        }
      } else {
        var topItems = readOnlyNotif ? info.items.slice(0, 25) : info.items.slice(0, 4);
        var shareText = "INFO SEKOLAH (" + ((S.getState().school && S.getState().school.schoolName) || "SIM Sekolah Pro") + "):\n" +
          topItems.map(function (it, i) { return (i + 1) + ". [" + it.kind + "] " + it.title + " (" + it.date + ")" + (it.body ? " — " + it.body.slice(0, 120) : ""); }).join("\n");
        var headToolsHtml = readOnlyNotif ? "" : (
          '<div style="display:flex;align-items:center;gap:4px;">' +
            '<button type="button" id="waNotifMuteBtn" class="wa-mute-btn" title="' + (muted ? "Nyalakan suara notifikasi" : "Bisukan suara notifikasi") + '">' + (muted ? "🔇" : "🔔") + '</button>' +
            (info.unreadCount > 0 ? '<button type="button" id="waNotifMarkAllBtn">Tandai Dibaca</button>' : '<span style="color:var(--ok);font-size:0.68rem;font-weight:700;">Terbaca</span>') +
          '</div>'
        );
        var itemsHtml = topItems.map(function (it) {
          var tagCls = it.urgency === "urgent" ? " is-urgent" : (it.urgency === "today" ? " is-today" : (it.urgency === "important" || it.urgency === "soon" ? " is-soon" : (it.target === "ann" ? " is-ann" : "")));
          var rowCls = (!readOnlyNotif && !it.isRead ? " is-unread" : "") + (it.urgency === "urgent" ? " is-urgent-row" : "") + (readOnlyNotif ? " is-readonly" : "");
          var inner =
            '<div><span class="wa-notif-tag' + tagCls + '">' + S.esc(it.kind) + '</span><small style="color:var(--text-muted);font-size:0.66rem;">' + S.esc(it.date) + (it.expiresAt ? ' • s.d. ' + S.esc(it.expiresAt) : '') + '</small></div>' +
            '<div style="font-size:0.8rem;font-weight:700;margin-top:3px;">' + S.esc(it.title) + '</div>' +
            (it.body ? '<div class="wa-notif-body">' + S.esc(it.body) + '</div>' : '');
          if (readOnlyNotif) {
            return '<div class="wa-notif-item' + rowCls + '">' + inner + '</div>';
          }
          return '<button type="button" class="wa-notif-item' + rowCls + '" data-wa-notif-id="' + S.esc(it.id) + '" data-wa-notif-target="' + S.esc(it.target) + '">' + inner + '</button>';
        }).join("");
        var actionsHtml = readOnlyNotif ? "" : (
          '<div class="wa-notif-actions">' +
            '<button type="button" id="waNotifOpenAllBtn">Lihat Semua</button>' +
            '<button type="button" id="waNotifCopyBcastBtn">Salin WA +62</button>' +
            '<a href="https://wa.me/?text=' + encodeURIComponent(shareText) + '" target="_blank" rel="noopener noreferrer">Bagikan WA</a>' +
          '</div>'
        );
        secEl.style.display = "block";
        secEl.innerHTML =
          '<div class="wa-notif-head">' +
            '<strong>Agenda &amp; Pengumuman (' + info.items.length + ')</strong>' +
            headToolsHtml +
          '</div>' +
          itemsHtml +
          actionsHtml;
        if (!readOnlyNotif) {
          secEl.querySelector("#waNotifMuteBtn")?.addEventListener("click", function () {
            if (typeof S.setNotifMuted === "function") S.setNotifMuted(!muted);
            refreshWaNotifications({ announceNew: false });
          });
          secEl.querySelector("#waNotifCopyBcastBtn")?.addEventListener("click", openWaBroadcastPicker);
          secEl.querySelector("#waNotifMarkAllBtn")?.addEventListener("click", function () {
            S.markAllNotificationsRead();
            refreshWaNotifications({ announceNew: false });
          });
          secEl.querySelector("#waNotifOpenAllBtn")?.addEventListener("click", function () {
            waWidget?.classList.remove("is-open", "is-notif-only");
            var hasAnn = info.items.some(function (x) { return x.target === "ann"; });
            var allPip = info.items.length > 0 && info.items.every(function (x) { return x.target === "pip"; });
            if (allPip) {
              var activeRolePip = (S && typeof S.getActiveRole === "function" ? S.getActiveRole() : "") === "SISWA_ORTU";
              window.location.href = activeRolePip ? "pip/index.html?mode=lapor" : "pip/index.html#dashboard";
            } else if (hasAnn) openWorkspace("governance", "pengumuman", true);
            else {
              var kalEl = document.getElementById("kalender");
              if (kalEl && kalEl.scrollIntoView) kalEl.scrollIntoView({ behavior: "smooth" });
            }
          });
          secEl.querySelectorAll("[data-wa-notif-id]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var nid = btn.getAttribute("data-wa-notif-id");
              var tgt = btn.getAttribute("data-wa-notif-target");
              S.markNotificationRead(nid);
              waWidget?.classList.remove("is-open", "is-notif-only");
              refreshWaNotifications({ announceNew: false });
              if (tgt === "pip") {
                var isStudentPip = (S && typeof S.getActiveRole === "function" ? S.getActiveRole() : "") === "SISWA_ORTU";
                window.location.href = isStudentPip ? "pip/index.html?mode=lapor" : "pip/index.html#dashboard";
              } else if (tgt === "ann") openWorkspace("governance", "pengumuman", true);
              else {
                var kalEl = document.getElementById("kalender");
                if (kalEl && kalEl.scrollIntoView) kalEl.scrollIntoView({ behavior: "smooth" });
              }
            });
          });
        }
      }
    }
    if (opts.announceNew && info.unreadCount > 0) {
      var fresh = info.unread.filter(function (x) { return !_waToastSeenMap[x.id]; });
      if (fresh.length) {
        fresh.forEach(function (x) { _waToastSeenMap[x.id] = 1; });
        var first = fresh[0];
        var lbl = first.urgency === "urgent" ? "DARURAT" : (first.urgency === "today" ? "AGENDA HARI INI" : (first.urgency === "soon" ? "AGENDA BESOK" : first.kind));
        var extra = fresh.length > 1 ? (" (+ " + (fresh.length - 1) + " info lain di gelembung WA)") : " (Cek gelembung WA)";
        showToast(lbl, first.title, (first.body ? first.body.slice(0, 70) + " " : "") + first.date + extra);
        if (first.urgency === "urgent" || first.urgency === "important" || first.urgency === "today") {
          playNotifChime();
          try {
            if (typeof global.Notification === "function" && global.Notification.permission === "granted" && !muted) {
              new global.Notification(lbl + ": " + first.title, { body: first.body || first.date });
            }
          } catch (e) {}
        }
      }
    }
    return info;
  }
  global.SimRefreshWaNotif = refreshWaNotifications;

  document.getElementById("topbarNotifBtn")?.addEventListener("click", function () {
    if (waWidget) {
      var alreadyNotifOpen = waWidget.classList.contains("is-open") && waWidget.classList.contains("is-notif-only");
      if (alreadyNotifOpen) {
        waWidget.classList.remove("is-open", "is-notif-only");
        refreshWaNotifications({ announceNew: false });
      } else {
        waWidget.classList.add("is-notif-only", "is-open");
        refreshWaNotifications({ announceNew: false });
        updateWaOrient();
      }
    } else {
      var agSec = document.getElementById("agenda");
      if (agSec && agSec.scrollIntoView) agSec.scrollIntoView({ behavior: "smooth" });
    }
  });
  var waWidget = document.getElementById("waWidget"), waFabWrap = document.getElementById("waFabWrap"), waFabBtn = document.getElementById("waFabBtn");
  var waOX = 0, waOY = 0, dragWa = false, movedWa = false, spX = 0, spY = 0, soX = 0, soY = 0;
  function updateWaOrient() {
    if (!waFabWrap || !waWidget) return;
    var r = waFabWrap.getBoundingClientRect();
    waWidget.classList.toggle("is-left", r.left < 250);
    waWidget.classList.toggle("is-below", r.top < 270);
  }
  waFabBtn?.addEventListener("pointerdown", function (e) {
    dragWa = true; movedWa = false; spX = e.clientX; spY = e.clientY; soX = waOX; soY = waOY;
    waFabBtn.setPointerCapture(e.pointerId);
  });
  waFabBtn?.addEventListener("pointermove", function (e) {
    if (!dragWa) return;
    var dx = e.clientX - spX, dy = e.clientY - spY;
    if (!movedWa && Math.hypot(dx, dy) > 6) movedWa = true;
    if (movedWa) {
      waOX = Math.min(10, Math.max(-(window.innerWidth - 80), soX + dx));
      waOY = Math.min(10, Math.max(-(window.innerHeight - 90), soY + dy));
      waWidget.style.transform = "translate3d(" + waOX + "px," + waOY + "px,0)";
      updateWaOrient();
    }
  });
  function endWa(e) {
    dragWa = false;
    if (e && e.pointerId != null && waFabBtn.hasPointerCapture(e.pointerId)) waFabBtn.releasePointerCapture(e.pointerId);
  }
  waFabBtn?.addEventListener("pointerup", endWa);
  waFabBtn?.addEventListener("pointercancel", endWa);
  waFabBtn?.addEventListener("click", function (e) {
    if (movedWa) { movedWa = false; e.preventDefault(); return; }
    if (waWidget.classList.contains("is-notif-only")) {
      waWidget.classList.remove("is-notif-only");
      waWidget.classList.add("is-open");
    } else {
      waWidget.classList.toggle("is-open");
    }
    refreshWaNotifications({ announceNew: false });
    updateWaOrient();
  });
  document.getElementById("waCloseBtn")?.addEventListener("click", function () {
    waWidget?.classList.remove("is-open", "is-notif-only");
    refreshWaNotifications({ announceNew: false });
  });

  // =========================================================================
  // UNIVERSAL MODALS (EDIT + CONFIRM + TOAST) — ANTI-ALERT SANDBOX SAFE
  // =========================================================================
  var toastTimer = null;
  var updateToast = document.getElementById("updateToast");
  var toastStack = document.getElementById("toastStack");
  function showToast(badge, title, msg) {
    var bTxt = badge || APP_SERIES;
    var tTxt = title || "Info";
    var mTxt = msg || "";
    var bEl = document.getElementById("updateToastBadge");
    var tEl = document.getElementById("updateToastTitle");
    var mEl = document.getElementById("updateToastMsg");
    if (bEl) bEl.textContent = bTxt;
    if (tEl) tEl.textContent = tTxt;
    if (mEl) mEl.textContent = mTxt;

    if (toastStack && document.createElement) {
      while (toastStack.children && toastStack.children.length >= 4) {
        var firstToast = toastStack.firstElementChild || toastStack.children[0];
        if (!firstToast) break;
        if (typeof firstToast.remove === "function") firstToast.remove();
        else if (typeof toastStack.removeChild === "function") toastStack.removeChild(firstToast);
        else break;
      }
      var card = document.createElement("div");
      card.className = "toast-item";
      card.innerHTML =
        '<div class="toast-head"><span class="badge">' + S.esc(bTxt) + '</span><strong>' + S.esc(tTxt) + '</strong>' +
        '<button type="button" class="toast-close" aria-label="Tutup">&times;</button></div>' +
        (mTxt ? '<div class="toast-msg">' + S.esc(mTxt) + '</div>' : '');
      var closeBtn = card.querySelector(".toast-close");
      var removeCard = function () {
        if (!card.parentNode) return;
        card.classList.add("is-leaving");
        setTimeout(function () {
          if (typeof card.remove === "function") card.remove();
          else if (card.parentNode && typeof card.parentNode.removeChild === "function") card.parentNode.removeChild(card);
        }, 180);
      };
      if (closeBtn) closeBtn.addEventListener("click", removeCard);
      toastStack.appendChild(card);
      setTimeout(removeCard, 4600);
      return;
    }

    if (!updateToast) return;
    updateToast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { updateToast.classList.remove("is-visible"); }, 5000);
  }

  var crudBackdrop = document.getElementById("crudEditModalBackdrop");
  var crudFieldsEl = document.getElementById("crudEditFields");
  var crudErrorEl = document.getElementById("crudEditError");
  var crudFormEl = document.getElementById("crudEditForm");
  var crudSaveHandler = null;

  function closeEditModal() {
    if (crudBackdrop) crudBackdrop.classList.remove("is-open");
    if (crudErrorEl) { crudErrorEl.style.display = "none"; crudErrorEl.textContent = ""; }
    crudSaveHandler = null;
  }

  document.getElementById("crudEditModalClose")?.addEventListener("click", closeEditModal);
  document.getElementById("crudEditCancelBtn")?.addEventListener("click", closeEditModal);
  crudBackdrop?.addEventListener("click", function (e) { if (e.target === crudBackdrop) closeEditModal(); });
  crudFormEl?.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!crudSaveHandler) return;
    var vals = {};
    crudFieldsEl.querySelectorAll("[data-cf-id]").forEach(function (inp) {
      var fid = inp.getAttribute("data-cf-id");
      vals[fid] = inp.type === "checkbox" ? !!inp.checked : inp.value.trim();
    });
    function setErr(msg) {
      if (crudErrorEl) { crudErrorEl.textContent = msg; crudErrorEl.style.display = "block"; }
    }
    var res = crudSaveHandler(vals, setErr);
    if (res !== false) closeEditModal();
  });

  var confBackdrop = document.getElementById("confirmModalBackdrop");
  var confCallback = null;
  function closeConfirmModal() {
    if (confBackdrop) confBackdrop.classList.remove("is-open");
    confCallback = null;
  }
  document.getElementById("confirmModalClose")?.addEventListener("click", closeConfirmModal);
  document.getElementById("confirmCancelBtn")?.addEventListener("click", closeConfirmModal);
  confBackdrop?.addEventListener("click", function (e) { if (e.target === confBackdrop) closeConfirmModal(); });
  document.getElementById("confirmOkBtn")?.addEventListener("click", function () {
    var cb = confCallback;
    closeConfirmModal();
    if (typeof cb === "function") cb();
  });

  function showToastUndo(title, msg, onUndo, durationMs) {
    var ms = durationMs || 10000;
    if (toastStack && document.createElement) {
      while (toastStack.children && toastStack.children.length >= 4) {
        var firstToast = toastStack.firstElementChild || toastStack.children[0];
        if (!firstToast) break;
        if (typeof firstToast.remove === "function") firstToast.remove();
        else break;
      }
      var card = document.createElement("div");
      card.className = "toast-item";
      card.innerHTML =
        '<div class="toast-head"><span class="badge">HAPUS • UNDO</span><strong>' + S.esc(title || "Dihapus") + '</strong>' +
        '<button type="button" class="toast-close" aria-label="Tutup">&times;</button></div>' +
        (msg ? '<div class="toast-msg">' + S.esc(msg) + '</div>' : '') +
        '<button type="button" class="toast-undo-btn">Urungkan (' + Math.round(ms / 1000) + ' dtk)</button>';
      var undone = false;
      var removeCard = function () {
        if (!card.parentNode) return;
        card.classList.add("is-leaving");
        setTimeout(function () { if (typeof card.remove === "function") card.remove(); }, 180);
      };
      var timer = setTimeout(removeCard, ms);
      var closeBtn = card.querySelector(".toast-close");
      if (closeBtn) closeBtn.addEventListener("click", function () { clearTimeout(timer); removeCard(); });
      var undoBtn = card.querySelector(".toast-undo-btn");
      if (undoBtn) undoBtn.addEventListener("click", function () {
        if (undone) return;
        undone = true;
        clearTimeout(timer);
        if (typeof onUndo === "function") onUndo();
        removeCard();
      });
      toastStack.appendChild(card);
      return;
    }
    showToast("HAPUS", title, msg);
  }

  var SimUI = {
    toast: function (title, msg, badge) {
      showToast(badge || APP_SERIES, title, msg);
    },
    toastUndo: function (title, msg, onUndo, durationMs) {
      showToastUndo(title, msg, onUndo, durationMs);
    },
    confirm: function (title, msg, onOk, okLabel) {
      if (!confBackdrop) {
        if (typeof confirm !== "function" || confirm(msg || title)) onOk();
        return;
      }
      document.getElementById("confirmModalTitle").textContent = title || "Konfirmasi";
      document.getElementById("confirmModalMsg").textContent = msg || "";
      var okBtn = document.getElementById("confirmOkBtn");
      if (okBtn) okBtn.textContent = okLabel || "Ya, Lanjutkan";
      confCallback = onOk;
      confBackdrop.classList.add("is-open");
    },
    openEditModal: function (opts) {
      if (!crudBackdrop || !crudFieldsEl) return;
      document.getElementById("crudEditModalTitle").textContent = (opts && opts.title) || "Edit Data";
      if (crudErrorEl) { crudErrorEl.style.display = "none"; crudErrorEl.textContent = ""; }
      var html = (opts.fields || []).map(function (f) {
        var wrapCls = "school-form-field" + (f.full ? " full" : "");
        var ctrl = "";
        if (f.type === "select") {
          ctrl = '<select class="select" data-cf-id="' + S.esc(f.id) + '">' +
            (f.options || []).map(function (opt) {
              var ov = Array.isArray(opt) ? opt[0] : opt;
              var ol = Array.isArray(opt) ? opt[1] : opt;
              return '<option value="' + S.esc(ov) + '" ' + (String(f.value) === String(ov) ? "selected" : "") + '>' + S.esc(ol) + '</option>';
            }).join("") + '</select>';
        } else if (f.type === "textarea") {
          ctrl = '<textarea class="textarea" rows="3" data-cf-id="' + S.esc(f.id) + '" ' + (f.required ? "required" : "") + ' placeholder="' + S.esc(f.placeholder || "") + '">' + S.esc(f.value || "") + '</textarea>';
        } else if (f.type === "checkbox") {
          ctrl = '<label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;padding:8px 0;cursor:pointer;"><input type="checkbox" data-cf-id="' + S.esc(f.id) + '" ' + (f.value ? "checked" : "") + ' /> <span>' + S.esc(f.checkLabel || f.label) + '</span></label>';
        } else {
          ctrl = '<input class="input" type="' + S.esc(f.type || "text") + '" data-cf-id="' + S.esc(f.id) + '" value="' + S.esc(f.value != null ? f.value : "") + '"' +
            (f.required ? " required" : "") +
            (f.min != null ? ' min="' + f.min + '"' : "") +
            (f.max != null ? ' max="' + f.max + '"' : "") +
            (f.placeholder ? ' placeholder="' + S.esc(f.placeholder) + '"' : "") + ' />';
        }
        return '<div class="' + wrapCls + '">' + (f.type === "checkbox" ? "" : '<label>' + S.esc(f.label) + '</label>') + ctrl + '</div>';
      }).join("");
      crudFieldsEl.innerHTML = html;
      crudSaveHandler = opts.onSave || null;
      crudBackdrop.classList.add("is-open");
      var firstInp = crudFieldsEl.querySelector("input, select, textarea");
      if (firstInp) setTimeout(function () { try { firstInp.focus(); } catch (e) {} }, 40);
    },
    openImportPreviewModal: function (opts) {
      opts = opts || {};
      var doc = global.document;
      if (!doc || !doc.body || !doc.createElement) return;
      var old = doc.getElementById("importPreviewBackdrop");
      if (old && old.parentNode) old.parentNode.removeChild(old);

      var rawRows = Array.isArray(opts.rawRows) ? opts.rawRows : [];
      var hdrIdx = typeof opts.headerIdx === "number" ? opts.headerIdx : -1;
      var maxCols = 0;
      rawRows.slice(0, 15).forEach(function (r) { if (Array.isArray(r) && r.length > maxCols) maxCols = r.length; });
      if (maxCols < 1) maxCols = 6;
      var hdrRow = hdrIdx >= 0 && Array.isArray(rawRows[hdrIdx]) ? rawRows[hdrIdx] : [];
      var curMap = Object.assign({}, opts.initialMap || {});
      var curMode = opts.mode || "append";
      var curDupPolicy = opts.dupPolicy || "skip";
      var lastParsed = opts.initialParsed || null;

      var backdrop = doc.createElement("div");
      backdrop.id = "importPreviewBackdrop";
      backdrop.className = "imp-preview-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      doc.body.appendChild(backdrop);

      function closeModal() {
        if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      }

      function colOptionsHtml(selectedIdx) {
        var out = '<option value="-1"' + (Number(selectedIdx) < 0 ? ' selected' : '') + '>-- Lewati --</option>';
        for (var i = 0; i < maxCols; i++) {
          var lbl = hdrRow[i] ? ("Kolom " + (i + 1) + ": " + String(hdrRow[i]).slice(0, 26)) : ("Kolom " + (i + 1));
          out += '<option value="' + i + '"' + (Number(selectedIdx) === i ? ' selected' : '') + '>' + S.esc(lbl) + '</option>';
        }
        return out;
      }

      function renderBody() {
        var parsed = typeof opts.reparse === "function" ? opts.reparse(curMap) : lastParsed;
        lastParsed = parsed;
        var items = (parsed && Array.isArray(parsed[opts.listKey || "items"])) ? parsed[opts.listKey || "items"] : [];
        var dupInfo = typeof opts.detectDuplicates === "function" ? opts.detectDuplicates(items) : { dupMap: {}, count: 0 };
        var issues = (parsed && Array.isArray(parsed.issues)) ? parsed.issues : [];
        var previewRows = items.slice(0, 8);
        var cols = opts.columns || [];

        backdrop.innerHTML =
          '<div class="imp-preview-modal">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<div><h3 style="margin:0;font-size:1.05rem;">' + S.esc(opts.title || "Pratinjau Impor CSV / Excel") + '</h3>' +
          '<div style="font-size:0.78rem;color:var(--text-muted);">Periksa pemetaan kolom &amp; pratinjau baris sebelum menyimpan ke data inti.</div></div>' +
          '<button type="button" class="btn-outline btn-sm" id="impPrevCloseBtn">&times; Tutup</button></div>' +
          '<div class="imp-stat-row">' +
          '<span class="badge badge-ok">Valid: ' + items.length + '</span>' +
          '<span class="badge ' + (dupInfo.count ? 'badge-warn' : '') + '">Duplikat: ' + dupInfo.count + '</span>' +
          '<span class="badge ' + (parsed && parsed.noWa ? 'badge-warn' : '') + '">WA Belum Valid: ' + ((parsed && parsed.noWa) || 0) + '</span>' +
          '<span class="badge">Dilewati: ' + ((parsed && parsed.skipped) || 0) + '</span>' +
          '</div>' +
          '<div class="sub-card" style="padding:10px 12px;">' +
          '<div style="font-size:0.76rem;font-weight:700;margin-bottom:6px;color:var(--text-muted);">Pemetaan Kolom (ubah bila kolom bergeser):</div>' +
          '<div class="imp-map-grid">' +
          (opts.fields || []).map(function (f) {
            return '<div class="imp-map-field"><label>' + S.esc(f.label) + '</label>' +
              '<select class="select" data-imp-map="' + S.esc(f.key) + '">' + colOptionsHtml(curMap[f.key] != null ? curMap[f.key] : -1) + '</select></div>';
          }).join("") +
          '</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:0.8rem;">' +
          '<label>Mode Impor: <select id="impPrevModeSel" class="select" style="width:170px;margin-left:4px;">' +
          '<option value="append"' + (curMode === "append" ? " selected" : "") + '>Tambah Baru</option>' +
          '<option value="replace"' + (curMode === "replace" ? " selected" : "") + '>Ganti Semua Data</option>' +
          '</select></label>' +
          '<label>Jika Duplikat: <select id="impPrevDupSel" class="select" style="width:195px;margin-left:4px;"' + (curMode === "replace" ? " disabled" : "") + '>' +
          '<option value="skip"' + (curDupPolicy === "skip" ? " selected" : "") + '>Lewati Duplikat</option>' +
          '<option value="update"' + (curDupPolicy === "update" ? " selected" : "") + '>Perbarui Data Lama</option>' +
          '<option value="add"' + (curDupPolicy === "add" ? " selected" : "") + '>Tetap Tambahkan</option>' +
          '</select></label>' +
          '</div>' +
          '<div class="table-wrap" style="max-height:260px;"><table class="data-table"><thead><tr><th>#</th>' +
          cols.map(function (c) { return '<th>' + S.esc(c.label) + '</th>'; }).join("") +
          '<th>Status</th></tr></thead><tbody>' +
          (previewRows.length ? previewRows.map(function (row, idx) {
            var isDup = Boolean(dupInfo.dupMap && dupInfo.dupMap[idx]);
            var waVal = row.phone || row.parentPhone || "";
            var waOk = typeof S.isValidWaNumber === "function" ? S.isValidWaNumber(waVal) : Boolean(waVal);
            var stBadge = isDup
              ? '<span class="badge badge-warn">Duplikat</span>'
              : (waOk ? '<span class="badge badge-ok">Baru</span>' : '<span class="badge">WA Kosong</span>');
            return '<tr><td>' + (idx + 1) + '</td>' +
              cols.map(function (c) { return '<td>' + S.esc(row[c.key] || "-") + '</td>'; }).join("") +
              '<td>' + stBadge + '</td></tr>';
          }).join("") : '<tr><td colspan="' + (cols.length + 2) + '" style="text-align:center;padding:12px;color:var(--text-muted);">Tidak ada baris valid dengan pemetaan kolom saat ini.</td></tr>') +
          '</tbody></table></div>' +
          (items.length > previewRows.length ? '<div style="font-size:0.74rem;color:var(--text-muted);">Menampilkan 8 dari ' + items.length + ' baris valid.</div>' : '') +
          '<div class="imp-foot-row">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          ((issues.length || dupInfo.count)
            ? '<button type="button" class="btn-outline btn-sm" id="impPrevDlLogBtn">Unduh Log CSV Baris Bermasalah (' + (issues.length + dupInfo.count) + ')</button>'
            : '<span style="font-size:0.76rem;color:var(--ok);">Semua baris bersih &amp; siap disimpan.</span>') +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn-outline btn-sm" id="impPrevCancelBtn">Batal</button>' +
          '<button type="button" class="btn-primary btn-sm" id="impPrevConfirmBtn"' + (!items.length ? " disabled" : "") + '>Simpan Hasil Impor (' + items.length + ')</button>' +
          '</div></div></div>';

        backdrop.querySelector("#impPrevCloseBtn")?.addEventListener("click", closeModal);
        backdrop.querySelector("#impPrevCancelBtn")?.addEventListener("click", closeModal);
        backdrop.querySelector("#impPrevModeSel")?.addEventListener("change", function (ev) {
          curMode = ev.target.value;
          renderBody();
        });
        backdrop.querySelector("#impPrevDupSel")?.addEventListener("change", function (ev) {
          curDupPolicy = ev.target.value;
        });
        backdrop.querySelectorAll("[data-imp-map]").forEach(function (sel) {
          sel.addEventListener("change", function () {
            curMap[sel.getAttribute("data-imp-map")] = Number(sel.value);
            renderBody();
          });
        });
        backdrop.querySelector("#impPrevDlLogBtn")?.addEventListener("click", function () {
          var allIssues = issues.slice();
          if (dupInfo.dupMap) {
            Object.keys(dupInfo.dupMap).forEach(function (k) {
              var it = items[Number(k)];
              var mt = dupInfo.dupMap[k];
              if (it && mt) allIssues.push({ row: Number(k) + 1, name: it.name, reason: "Duplikat dengan data lama (" + mt.name + ")", raw: [it.nis || it.nip || "", it.name, it.phone || it.parentPhone || ""].join(" | ") });
            });
          }
          if (typeof S.buildImportIssueCsv === "function") {
            S.downloadBlob(opts.logFilename || "log_impor_bermasalah.csv", S.buildImportIssueCsv(allIssues), "text/csv;charset=utf-8");
          }
        });
        backdrop.querySelector("#impPrevConfirmBtn")?.addEventListener("click", function () {
          closeModal();
          if (typeof opts.onConfirm === "function") {
            opts.onConfirm({ parsed: lastParsed, mode: curMode, dupPolicy: curDupPolicy, colMap: curMap });
          }
        });
      }

      backdrop.addEventListener("click", function (ev) { if (ev.target === backdrop) closeModal(); });
      renderBody();
    }
  };
  global.SimUI = SimUI;

  // =========================================================================
  // PWA INSTALL, AUTO-UPDATE SW & VERSION TOAST
  // =========================================================================
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        if (reg && reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", function () {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              nw.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      }).catch(function () {});
    });
    navigator.serviceWorker.addEventListener("message", function (ev) {
      if (ev.data && ev.data.type === "SW_UPDATED") {
        showToast("v" + ev.data.version, "Pembaruan Siap", "Versi terbaru " + ev.data.version + " aktif.");
      }
    });
  }
  var deferredPrompt = window.__deferredInstallPrompt || null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    window.__deferredInstallPrompt = e;
  });
  var installBackdrop = document.getElementById("installModalBackdrop");
  function openInstall() {
    var ua = String(navigator.userAgent || "").toLowerCase();
    var isIos = /iphone|ipad|ipod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var isMac = /macintosh|mac os x/.test(ua) && !isIos;
    var isAndroid = /android/.test(ua);
    var osTxt = isIos ? "iPhone / iPad (Safari)" : (isMac ? "Mac (macOS)" : (isAndroid ? "HP / Tablet Android" : "PC / Laptop Windows & Linux"));
    var steps = document.getElementById("installModalSteps");
    if (steps) {
      steps.innerHTML = [
        "Perangkat Terdeteksi: " + osTxt + " — mendukung instalasi penuh multi-device.",
        "HP & Tablet Android (Chrome / Edge / Samsung Internet): Ketuk tombol 'Instal App' atau menu (⋮) → Instal aplikasi.",
        "iPhone & iPad (iOS / iPadOS Safari): Ketuk ikon Bagikan (Share ↑) → pilih 'Tambahkan ke Layar Utama (Add to Home Screen)'.",
        "Mac (macOS Chrome / Edge / Safari): Klik ikon Instal (+) di bilah alamat Chrome/Edge, atau menu File → Add to Dock di Safari.",
        "PC / Laptop Windows & Linux (Chrome / Edge): Klik ikon Instal App di kanan atas bilah alamat browser."
      ].map(function (t) { return "<li>" + S.esc(t) + "</li>"; }).join("");
    }
    installBackdrop?.classList.add("is-open");
  }
  [document.getElementById("installHeroBtn"), document.getElementById("installSectionBtn"), document.getElementById("overflowInstallBtn")].filter(Boolean).forEach(function (b) {
    b.addEventListener("click", async function () {
      var promptObj = deferredPrompt || window.__deferredInstallPrompt;
      if (promptObj) {
        promptObj.prompt();
        try { await promptObj.userChoice; } catch (e) {}
        deferredPrompt = null;
        window.__deferredInstallPrompt = null;
      } else {
        openInstall();
      }
    });
  });
  document.getElementById("installModalClose")?.addEventListener("click", function () { installBackdrop?.classList.remove("is-open"); });
  document.getElementById("installModalDone")?.addEventListener("click", function () { installBackdrop?.classList.remove("is-open"); });

  document.getElementById("updateToastCloseBtn")?.addEventListener("click", function () { updateToast?.classList.remove("is-visible"); });
  document.getElementById("footerVersionLabel").textContent = APP_SERIES;

  var _lastNotifiedRemoteVer = "";
  function forceReloadToLatestApp(targetKey) {
    try { if (targetKey) sessionStorage.setItem("sim_reloaded_ver", String(targetKey)); } catch (e) {}
    var finish = function () {
      try {
        var u = new URL(location.href);
        u.searchParams.set("_v", String(Date.now()));
        location.replace(u.toString());
      } catch (e) { location.reload(); }
    };
    if ("caches" in window && caches.keys) {
      caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }).catch(function () {}).then(function () {
        if ("serviceWorker" in navigator && navigator.serviceWorker.getRegistrations) {
          return navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) {
              return r.unregister().catch(function () {});
            }));
          }).catch(function () {});
        }
      }).then(finish);
    } else { finish(); }
  }
  function isNewerRemoteVersion(d) {
    if (!d || typeof d !== "object") return false;
    var rBuild = Number(d.build || 0);
    if (rBuild > APP_BUILD) return true;
    var rv = String(d.version || "").trim();
    if (!rv || rv === APP_VERSION) return false;
    var a = rv.split(".").map(function (n) { return parseInt(n, 10) || 0; });
    var b = APP_VERSION.split(".").map(function (n) { return parseInt(n, 10) || 0; });
    for (var i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] || 0) > (b[i] || 0)) return true;
      if ((a[i] || 0) < (b[i] || 0)) return false;
    }
    return false;
  }
  function showUpdateBannerPrompt(d) {
    if (global.AppUpdateNotifier && typeof global.AppUpdateNotifier.showCard === "function") {
      global.AppUpdateNotifier.showCard(d, { isRemoteNewer: true });
      return;
    }
    var verTag = "v" + (d.version || APP_VERSION) + (d.build ? " • Build " + d.build : "");
    var bEl = document.getElementById("updateToastBadge");
    var tEl = document.getElementById("updateToastTitle");
    var mEl = document.getElementById("updateToastMsg");
    var aEl = document.getElementById("updateToastActions");
    if (bEl) bEl.textContent = verTag;
    if (tEl) tEl.textContent = "Versi Baru Tersedia!";
    if (mEl) mEl.textContent = "Aplikasi telah diperbarui ke " + verTag + ". Klik tombol di bawah agar seluruh fitur & data memakai versi terbaru.";
    if (aEl) {
      aEl.style.display = "flex";
      aEl.style.gap = "8px";
      aEl.innerHTML = '<button type="button" class="btn-primary btn-sm" id="btnReloadNewVer">Muat Ulang ke Versi Baru</button>';
      var btn = document.getElementById("btnReloadNewVer");
      var key = (d.version || "") + "#" + (d.build || "");
      if (btn) btn.addEventListener("click", function () { forceReloadToLatestApp(key); });
    }
    if (updateToast) {
      clearTimeout(toastTimer);
      updateToast.classList.add("is-visible");
    }
  }
  function checkForAppUpdate(manual) {
    if (global.AppUpdateNotifier && typeof global.AppUpdateNotifier.check === "function") {
      global.AppUpdateNotifier.check(Boolean(manual));
      return;
    }
    if (!navigator.onLine && !manual) return;
    fetch("version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        if (isNewerRemoteVersion(d)) {
          var key = (d.version || "") + "#" + (d.build || "");
          var justReloaded = "";
          try { justReloaded = sessionStorage.getItem("sim_reloaded_ver") || ""; } catch (e) {}
          if (!manual && justReloaded === key) return;
          if (manual || _lastNotifiedRemoteVer !== key) {
            _lastNotifiedRemoteVer = key;
            showUpdateBannerPrompt(d);
          }
        } else {
          try { sessionStorage.removeItem("sim_reloaded_ver"); } catch (e) {}
          if (manual) {
            var aEl = document.getElementById("updateToastActions");
            if (aEl) aEl.style.display = "none";
            showToast("v" + (d.version || APP_VERSION), "Sudah Versi Terbaru ✓", d.notes || "Anda menjalankan " + APP_SERIES);
          }
        }
      })
      .catch(function () {
        if (manual) showToast(APP_SERIES, "Versi Aktif", "Aplikasi berjalan offline/lokal di " + APP_SERIES);
      });
  }
  document.getElementById("checkUpdateFooterBtn")?.addEventListener("click", function () { checkForAppUpdate(true); });
  document.getElementById("btnImportKaldikCal")?.addEventListener("click", function () {
    if (!S || typeof S.applyKaldikJatimPreset !== "function") return;
    var r = S.applyKaldikJatimPreset((S.getState().school && S.getState().school.academicYear) || "2026/2027", { includeAgendas: true });
    if (r && r.ok) {
      showToast("Kaldik Jatim", "Berhasil! " + r.addedAgendas + " agenda resmi + Master Minggu Efektif (Ganjil " + r.master.ganjil.effectiveCount + " / Genap " + r.master.genap.effectiveCount + " mgg) disinkronkan.", "OK");
      if (typeof renderCalendar === "function") renderCalendar();
      if (typeof refreshWhatsappNotifications === "function") refreshWhatsappNotifications();
    } else {
      showToast("Terkunci", (r && r.error) || "Master Minggu Efektif sedang dikunci.", "WARN");
    }
  });
  if (typeof location !== "undefined" && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    setTimeout(function () { checkForAppUpdate(false); }, 3500);
    setInterval(function () { checkForAppUpdate(false); }, 600000);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") checkForAppUpdate(false); });
  }

  // =========================================================================
  // DIRTY FORM GUARD, AUTO-SAVE DRAFT LOKAL & POST-SAVE SYNC
  // =========================================================================
  var _wsFormDirty = false;
  var _dirtyFormInfo = null;
  var _deferredWsSyncRender = false;
  var _lastLocalMutateMs = 0;
  var _draftSaveTimer = null;
  var _lastSyncToastRev = 0;
  var _lastDeferredToastRev = 0;
  var DRAFT_PREFIX = "sim_form_draft_v1:";
  try { _lastSyncToastRev = Number(sessionStorage.getItem("sim_last_sync_toast_rev") || 0) || 0; } catch (e) {}
  var FILTER_ID_RE = /^(?:stuSearchInp|stuClsFilter|stuReadyFilter|jrnFilter|gtkReadyFilter|attDatePick|attClsFilter|grdClsFilter|rekapMonthSel|menuSearchInput|cmdPaletteInput|gtkImportMode|stuImportMode|gtkCsvInput|stuCsvInput|wkImportFile|inpRestoreJson|inpRestoreAes|cbtResImport|tatibGlobalSearch|bkStuSearch|bkTblSearch|bkTblCls|bkTblType|tatibChartMode|tatibRefDay|tatibRefMonth)/i;

  var FRIENDLY_FORM_NAMES = {
    authorityPolicyForm: "Kebijakan Kewenangan",
    recoveryPukForm: "Kode PUK Darurat",
    bkForm: "Catat E-Poin TATIB",
    jurnalForm: "Jurnal Mengajar",
    studentForm: "Data Siswa",
    gtkForm: "Data GTK / Guru",
    schoolForm: "Profil Sekolah",
    financeForm: "Kas BOS",
    sarprasForm: "Sarpras",
    rppForm: "Studio RPP+",
    srForm: "Surat Resmi",
    agendaForm: "Agenda & Pengumuman",
    annForm: "Pengumuman Sekolah",
    dispForm: "E-Disposisi",
    leaveForm: "Izin / Cuti",
    habForm: "Jurnal 7 Kebiasaan",
    ewForm: "Minggu Efektif",
    wakaForm: "Jadwal Waka",
    partnerForm: "Mitra Pendidikan",
    qForm: "Bank Soal CBT"
  };

  function getReadableFormLabel(form) {
    if (!form) return "Formulir Aktif";
    var explicit = form.getAttribute && form.getAttribute("data-draft-label");
    if (explicit) return String(explicit).trim();
    if (form.id && FRIENDLY_FORM_NAMES[form.id]) return FRIENDLY_FORM_NAMES[form.id];
    var h = form.querySelector && form.querySelector("h4, h3, legend, .edit-banner span");
    if (h && h.textContent) {
      var txt = h.textContent.replace(/\s+/g, " ").trim();
      if (txt) return txt.length > 42 ? (txt.slice(0, 41) + "…") : txt;
    }
    var wt = document.getElementById("wsActiveTitle") || document.getElementById("wsTitle");
    if (wt && wt.textContent) return wt.textContent.trim();
    return form.id || "Formulir Aktif";
  }

  function getReadableFieldLabel(el, form) {
    if (!el) return "";
    var txt = "";
    try {
      if (el.id && form && form.querySelector) {
        var lf = form.querySelector('label[for="' + el.id + '"]');
        if (lf && lf.textContent) txt = lf.textContent;
      }
      if (!txt && el.closest) {
        var grp = el.closest(".field-group");
        var gl = grp && grp.querySelector(".field-label, label");
        if (gl && gl.textContent) txt = gl.textContent;
        if (!txt) {
          var lbl = el.closest("label");
          if (lbl && lbl.textContent) txt = lbl.textContent;
        }
      }
      if (!txt) txt = el.getAttribute("placeholder") || el.getAttribute("aria-label") || "";
    } catch (e) {}
    txt = String(txt || "").replace(/\s+/g, " ").replace(/[:*]+$/, "").trim();
    return txt.length > 32 ? (txt.slice(0, 31) + "…") : txt;
  }

  function recordDirtySource(form, targetEl) {
    var f = form || (targetEl && targetEl.closest && targetEl.closest("form")) || null;
    var fId = (f && f.id) || "";
    var secEl = targetEl && targetEl.closest ? targetEl.closest("[data-tatib-sec]") : null;
    var tatibSec = secEl ? secEl.getAttribute("data-tatib-sec") : (wsCtx.activeId === "habits_wali" && wsCtx.subTab === "bk" ? (wsCtx.tatibView || "") : "");
    _dirtyFormInfo = {
      formId: fId,
      label: getReadableFormLabel(f),
      fieldId: (targetEl && targetEl.id) || "",
      fieldLabel: getReadableFieldLabel(targetEl, f),
      wsId: wsCtx.activeId || "",
      subTab: wsCtx.subTab || "",
      tatibView: tatibSec || "",
      updatedAt: Date.now()
    };
  }

  function findSavedDraftMeta() {
    var best = null;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(DRAFT_PREFIX) !== 0) continue;
        var raw = localStorage.getItem(k);
        if (!raw) continue;
        var parsed = null;
        try { parsed = JSON.parse(raw); } catch (e) {}
        if (!parsed || typeof parsed !== "object") continue;
        var rest = k.slice(DRAFT_PREFIX.length);
        var parts = rest.split(":");
        var wsId = parts[0] || "";
        var subRaw = parts[1] || "";
        var formKey = parts.slice(2).join(":") || "";
        var ts = Number(parsed.savedAt || 0) || 0;
        if (!best || ts >= best.updatedAt) {
          var firstFieldId = "";
          if (parsed.fields && typeof parsed.fields === "object") {
            var fKeys = Object.keys(parsed.fields);
            for (var j = 0; j < fKeys.length; j++) {
              var fv = parsed.fields[fKeys[j]];
              if (fv && typeof fv === "object") { firstFieldId = fKeys[j]; break; }
              if (String(fv || "").trim()) { firstFieldId = fKeys[j]; break; }
            }
          }
          best = {
            draftKey: k,
            formId: /^f\d+$/.test(formKey) ? "" : formKey,
            label: (formKey && FRIENDLY_FORM_NAMES[formKey]) ? FRIENDLY_FORM_NAMES[formKey] : "",
            fieldId: firstFieldId,
            fieldLabel: "",
            wsId: wsId === "ws" ? "" : wsId,
            subTab: subRaw === "main" ? "" : subRaw,
            tatibView: "",
            updatedAt: ts
          };
        }
      }
    } catch (e) {}
    return best;
  }

  function resolveEffectiveDirtyInfo() {
    if (_dirtyFormInfo && (_dirtyFormInfo.formId || _dirtyFormInfo.fieldId || _dirtyFormInfo.wsId)) {
      return _dirtyFormInfo;
    }
    var restoreBar = document.querySelector("#wsBody .ws-draft-restore-bar");
    if (restoreBar && restoreBar.closest) {
      var rf = restoreBar.closest("form");
      if (rf) {
        recordDirtySource(rf, rf.querySelector("input:not([type='hidden']):not([type='file']), textarea, select"));
        return _dirtyFormInfo;
      }
    }
    var savedMeta = findSavedDraftMeta();
    if (savedMeta) {
      if (!savedMeta.label) savedMeta.label = savedMeta.formId || "Formulir Aktif";
      _dirtyFormInfo = savedMeta;
      return _dirtyFormInfo;
    }
    return _dirtyFormInfo;
  }

  function jumpToDirtyForm() {
    if (global.SimMenuTooltip && typeof global.SimMenuTooltip.hide === "function") {
      try { global.SimMenuTooltip.hide(); } catch (e) {}
    }
    var info = resolveEffectiveDirtyInfo();
    var highlightAndFocus = function (attempt) {
      if (info && info.tatibView && attempt === 0) {
        var tvBtn = document.querySelector('[data-tatib-view="' + info.tatibView + '"]');
        if (tvBtn && tvBtn.click) tvBtn.click();
      }
      var targetForm = (info && info.formId) ? document.getElementById(info.formId) : null;
      var targetField = (info && info.fieldId) ? document.getElementById(info.fieldId) : null;
      if (!targetForm) {
        var rBar = document.querySelector("#wsBody .ws-draft-restore-bar");
        if (rBar && rBar.closest) targetForm = rBar.closest("form");
      }
      if (!targetForm && targetField && targetField.closest) {
        targetForm = targetField.closest("form");
      }
      var scrollNode = targetForm || targetField;
      if (!scrollNode && attempt < 7) {
        setTimeout(function () { highlightAndFocus(attempt + 1); }, 70);
        return;
      }
      if (!scrollNode) {
        var fallbackForm = document.querySelector("#wsBody form");
        if (fallbackForm && _wsFormDirty) {
          scrollNode = fallbackForm;
          targetForm = fallbackForm;
        } else {
          _wsFormDirty = false;
          _dirtyFormInfo = null;
          updateDraftAndSyncBadges();
          if (typeof showToast === "function") {
            showToast("FORMULIR BERSIH", "Tidak Ada Draft Tertunda", "Seluruh perubahan formulir sudah tersimpan atau dibersihkan.");
          }
          return;
        }
      }
      if (scrollNode && typeof scrollNode.scrollIntoView === "function") {
        try { scrollNode.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { scrollNode.scrollIntoView(); }
      }
      if (targetForm && targetForm.classList) {
        targetForm.classList.remove("ws-dirty-jump-focus");
        void targetForm.offsetWidth;
        targetForm.classList.add("ws-dirty-jump-focus");
        setTimeout(function () { targetForm.classList.remove("ws-dirty-jump-focus"); }, 2800);
      }
      var focusEl = targetField || (targetForm && targetForm.querySelector && targetForm.querySelector("input:not([type='hidden']):not([type='file']):not([disabled]), textarea:not([disabled]), select:not([disabled])"));
      if (focusEl && typeof focusEl.focus === "function") {
        setTimeout(function () { try { focusEl.focus({ preventScroll: true }); } catch (e) { try { focusEl.focus(); } catch (e2) {} } }, 220);
      }
      if (typeof showToast === "function") {
        var lbl = (info && info.label) ? info.label : getReadableFormLabel(targetForm);
        showToast("AKSI CEPAT", "Menuju: " + lbl, (info && info.fieldLabel) ? ("Kolom terakhir diubah: " + info.fieldLabel) : "Periksa lalu klik Simpan agar perubahan aman.");
      }
    };
    if (!info) {
      var anyForm = document.querySelector("#wsBody form");
      if (anyForm) {
        recordDirtySource(anyForm, anyForm.querySelector("input:not([type='hidden']):not([type='file']), textarea, select"));
        info = _dirtyFormInfo;
        updateDraftAndSyncBadges();
        highlightAndFocus(0);
        return;
      }
      _wsFormDirty = false;
      _dirtyFormInfo = null;
      updateDraftAndSyncBadges();
      if (typeof showToast === "function") {
        showToast("FORMULIR BERSIH", "Tidak Ada Draft Tertunda", "Seluruh perubahan formulir sudah tersimpan atau dibersihkan.");
      }
      return;
    }
    var curSub = String(wsCtx.subTab || "");
    var wantSub = String(info.subTab || "");
    var needSwitch = Boolean(info.wsId && (wsCtx.activeId !== info.wsId || (wantSub && curSub !== wantSub)));
    if (needSwitch) {
      openWorkspace(info.wsId, wantSub || null, true);
      setTimeout(function () { highlightAndFocus(0); }, 120);
    } else {
      highlightAndFocus(0);
    }
  }

  function isDraftEligibleForm(form) {
    if (!form || !form.tagName || String(form.tagName).toUpperCase() !== "FORM") return false;
    if (form.getAttribute && form.getAttribute("data-no-draft") === "1") return false;
    var fid = String(form.id || "");
    if (/^(?:gasLoginForm|portalGasForm|authPolForm|pukForm|gasForm)$/i.test(fid)) return false;
    if (form.querySelector && form.querySelector("input[type='password']")) return false;
    return true;
  }

  function getFormDraftKey(form, fallbackIdx) {
    var fKey = (form && (form.id || (form.getAttribute && form.getAttribute("data-form-key")))) || ("f" + (fallbackIdx || 0));
    return DRAFT_PREFIX + (wsCtx.activeId || "ws") + ":" + (wsCtx.subTab || "main") + ":" + fKey;
  }

  function collectFormDraftData(form) {
    var fields = {};
    var jatt = [];
    var hasValue = false;
    if (!form || !form.querySelectorAll) return null;
    form.querySelectorAll("input, textarea, select").forEach(function (el) {
      if (FILTER_ID_RE.test(el.id || "")) return;
      var t = String(el.type || "").toLowerCase();
      if (t === "password" || t === "file" || t === "submit" || t === "button" || t === "hidden" || t === "reset") return;
      if (el.hasAttribute && el.hasAttribute("data-jatt-note")) return;
      var k = el.id || el.name;
      if (!k) return;
      if (t === "checkbox" || t === "radio") {
        fields[k] = { checked: Boolean(el.checked), type: t };
        hasValue = true;
      } else {
        fields[k] = String(el.value == null ? "" : el.value);
        if (fields[k].trim()) hasValue = true;
      }
    });
    if (form.id === "jurnalForm" && form.querySelectorAll) {
      form.querySelectorAll("[data-jatt-row]").forEach(function (tr) {
        var sid = tr.getAttribute("data-jatt-id") || "";
        var onBtn = tr.querySelector("[data-jatt-code][data-jatt-on='1']");
        var noteInp = tr.querySelector("[data-jatt-note]");
        var stCode = onBtn ? onBtn.getAttribute("data-jatt-code") : "H";
        var noteVal = noteInp ? String(noteInp.value || "") : "";
        if (sid && (stCode !== "H" || noteVal.trim())) {
          jatt.push({ id: sid, status: stCode, note: noteVal });
          hasValue = true;
        }
      });
    }
    if (!hasValue) return null;
    return { savedAt: Date.now(), fields: fields, jatt: jatt };
  }

  function saveFormDraftNow(form) {
    if (!isDraftEligibleForm(form)) return;
    if (form.id === "jurnalForm" && wsCtx.editJrnId) return;
    if (wsCtx.editingId) return;
    var key = getFormDraftKey(form, 0);
    var data = collectFormDraftData(form);
    try {
      if (!data) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {}
  }

  function scheduleFormDraftSave(form) {
    if (!isDraftEligibleForm(form)) return;
    if (_draftSaveTimer) clearTimeout(_draftSaveTimer);
    _draftSaveTimer = setTimeout(function () {
      _draftSaveTimer = null;
      saveFormDraftNow(form);
    }, 800);
  }

  function clearFormDraft(formOrKey) {
    if (_draftSaveTimer) { clearTimeout(_draftSaveTimer); _draftSaveTimer = null; }
    try {
      if (!formOrKey) {
        var prefix = DRAFT_PREFIX + (wsCtx.activeId || "ws") + ":" + (wsCtx.subTab || "main") + ":";
        var toDel = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(prefix) === 0) toDel.push(k);
        }
        toDel.forEach(function (k) { localStorage.removeItem(k); });
        return;
      }
      var targetKey = (typeof formOrKey === "string")
        ? (formOrKey.indexOf(DRAFT_PREFIX) === 0 ? formOrKey : (DRAFT_PREFIX + (wsCtx.activeId || "ws") + ":" + (wsCtx.subTab || "main") + ":" + formOrKey))
        : getFormDraftKey(formOrKey, 0);
      localStorage.removeItem(targetKey);
    } catch (e) {}
  }

  function formatDraftClock(ts) {
    try {
      var d = new Date(ts || Date.now());
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return hh + ":" + mm;
    } catch (e) { return "--:--"; }
  }

  function restoreWorkspaceDrafts(bodyEl) {
    if (!bodyEl || !bodyEl.querySelectorAll || wsCtx.editingId || wsCtx.editJrnId) return;
    var forms = bodyEl.querySelectorAll("form");
    if (!forms || !forms.length) return;
    forms.forEach(function (form, idx) {
      if (!isDraftEligibleForm(form)) return;
      var key = getFormDraftKey(form, idx);
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (e) {}
      if (!raw) return;
      var draft = null;
      try { draft = JSON.parse(raw); } catch (e) {}
      if (!draft || !draft.fields || typeof draft.fields !== "object") return;
      var applied = 0;
      Object.keys(draft.fields).forEach(function (fk) {
        var el = form.querySelector("#" + fk) || form.querySelector("[name='" + fk + "']");
        if (!el || FILTER_ID_RE.test(el.id || "")) return;
        var val = draft.fields[fk];
        if (val && typeof val === "object" && "checked" in val) {
          if (Boolean(el.checked) !== Boolean(val.checked)) {
            el.checked = Boolean(val.checked);
            applied++;
          }
        } else {
          var sVal = String(val == null ? "" : val);
          if (sVal && String(el.value || "") !== sVal) {
            el.value = sVal;
            applied++;
          }
        }
      });
      if (Array.isArray(draft.jatt) && draft.jatt.length && form.id === "jurnalForm") {
        draft.jatt.forEach(function (jr) {
          var tr = form.querySelector("[data-jatt-row][data-jatt-id='" + jr.id + "']");
          if (!tr) return;
          if (jr.status) {
            tr.querySelectorAll("[data-jatt-code]").forEach(function (b) {
              var on = b.getAttribute("data-jatt-code") === jr.status;
              b.setAttribute("data-jatt-on", on ? "1" : "0");
              b.classList.toggle("is-active", on);
            });
            applied++;
          }
          var noteInp = tr.querySelector("[data-jatt-note]");
          if (noteInp && jr.note) { noteInp.value = jr.note; applied++; }
        });
      }
      if (!applied) return;
      _wsFormDirty = true;
      var firstAppliedEl = null;
      Object.keys(draft.fields).some(function (fk) {
        var cand = form.querySelector("#" + fk) || form.querySelector("[name='" + fk + "']");
        if (cand && !FILTER_ID_RE.test(cand.id || "")) { firstAppliedEl = cand; return true; }
        return false;
      });
      recordDirtySource(form, firstAppliedEl);
      if (typeof document !== "undefined" && document.createElement && form.insertBefore) {
        var oldBar = form.querySelector(".ws-draft-restore-bar");
        if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
        var bar = document.createElement("div");
        bar.className = "ws-draft-restore-bar";
        bar.innerHTML = '<div><strong>Draft dipulihkan</strong> &bull; Ketikan terakhir Anda (pukul ' + S.esc(formatDraftClock(draft.savedAt)) + ') disimpan lokal agar tidak hilang.</div>' +
          '<button type="button" class="btn-outline btn-sm" data-discard-draft="1">Buang Draft</button>';
        form.insertBefore(bar, form.firstChild);
        var discBtn = bar.querySelector("[data-discard-draft]");
        if (discBtn && discBtn.addEventListener) {
          discBtn.addEventListener("click", function () {
            clearFormDraft(key);
            clearWsFormDirty({ flushCloud: true, render: true });
          });
        }
      }
    });
  }

  function updateDraftAndSyncBadges() {
    var draftBadge = document.getElementById("wsDraftStatusBadge");
    if (draftBadge) {
      if (_wsFormDirty && (!_dirtyFormInfo || !_dirtyFormInfo.label || _dirtyFormInfo.label === "Formulir Aktif")) {
        resolveEffectiveDirtyInfo();
      }
      draftBadge.style.display = _wsFormDirty ? "inline-flex" : "none";
      if (_wsFormDirty) {
        var dName = (_dirtyFormInfo && _dirtyFormInfo.label) ? _dirtyFormInfo.label : "Formulir Aktif";
        var fName = (_dirtyFormInfo && _dirtyFormInfo.fieldLabel) ? (" (" + _dirtyFormInfo.fieldLabel + ")") : "";
        draftBadge.textContent = "Belum disimpan: " + dName + " ↗";
        draftBadge.title = "Bagian belum disimpan: " + dName + fName + " — klik untuk langsung menuju formulir ini.";
        draftBadge.setAttribute("aria-label", draftBadge.title);
      }
    }
    var deferBar = document.getElementById("wsSyncDeferredBanner");
    if (!deferBar) return;
    var ub = global.UnifiedBridge;
    var meta = (ub && typeof ub.getPendingCloudPullMeta === "function") ? ub.getPendingCloudPullMeta() : null;
    if (!meta || !meta.remoteRev) {
      deferBar.style.display = "none";
      deferBar.innerHTML = "";
      return;
    }
    deferBar.style.display = "flex";
    deferBar.innerHTML =
      '<div><strong>Ada Update Admin (Rev #' + S.esc(String(meta.remoteRev)) + ')</strong> &bull; Diterapkan otomatis setelah Anda selesai menyimpan data agar ketikan tidak hilang.</div>' +
      '<button type="button" class="btn-primary btn-sm" id="btnApplyDeferredSync">Terapkan Sekarang</button>';
    var applyBtn = deferBar.querySelector("#btnApplyDeferredSync");
    if (applyBtn && applyBtn.addEventListener) {
      applyBtn.addEventListener("click", function () {
        if (isUserEditingWorkspace() && typeof global.confirm === "function") {
          var okApply = global.confirm("Terapkan Update Admin (Rev #" + meta.remoteRev + ") sekarang? Draft yang belum disimpan pada formulir aktif dapat ter-reset.");
          if (!okApply) return;
        }
        clearFormDraft();
        _wsFormDirty = false;
        updateDraftAndSyncBadges();
        if (ub && typeof ub.flushPendingCloudPull === "function") {
          ub.flushPendingCloudPull().catch(function () {});
        }
      });
    }
  }

  function isUserEditingWorkspace() {
    if (_wsFormDirty) return true;
    try {
      var wsEl = document.getElementById("wsBody");
      var ae = document.activeElement;
      if (wsEl && ae && wsEl.contains && wsEl.contains(ae)) {
        var tag = String(ae.tagName || "").toUpperCase();
        if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && !FILTER_ID_RE.test(ae.id || "")) {
          var t = String(ae.type || "").toLowerCase();
          if (t !== "search" && t !== "button" && t !== "submit") return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function clearWsFormDirty(opts) {
    opts = opts || {};
    _wsFormDirty = false;
    _dirtyFormInfo = null;
    if (opts.clearDraftId) clearFormDraft(opts.clearDraftId);
    if (_draftSaveTimer) { clearTimeout(_draftSaveTimer); _draftSaveTimer = null; }
    var hadDefer = _deferredWsSyncRender;
    _deferredWsSyncRender = false;
    updateDraftAndSyncBadges();
    var ub = global.UnifiedBridge;
    var hasPending = Boolean(ub && typeof ub.hasPendingCloudPull === "function" && ub.hasPendingCloudPull());
    if (opts.flushCloud !== false && ub && (hasPending || opts.afterSave)) {
      var doFlush = function () {
        if (isUserEditingWorkspace()) return;
        if (opts.afterSave && typeof ub.flushAfterUserSave === "function") {
          ub.flushAfterUserSave({ silent: true }).then(function () { updateDraftAndSyncBadges(); }).catch(function () {});
        } else if (typeof ub.flushPendingCloudPull === "function") {
          ub.flushPendingCloudPull().then(function () { updateDraftAndSyncBadges(); }).catch(function () {});
        }
      };
      setTimeout(doFlush, opts.afterSave ? 180 : 450);
      if (hasPending) return;
    }
    if (hadDefer && opts.render !== false) renderWorkspace();
  }

  (function bindDirtyFormGuard() {
    var wsEl = document.getElementById("wsBody");
    if (!wsEl || !wsEl.addEventListener) return;
    var markIfEntry = function (e) {
      var t = e && e.target;
      if (!t) return;
      if (FILTER_ID_RE.test(t.id || "")) return;
      if (t.closest && t.closest("#jrnPrintOptsPanel")) return;
      var tag = String(t.tagName || "").toUpperCase();
      var inpType = String(t.type || "").toLowerCase();
      if (inpType === "file" && t.id !== "jPhotoFile") return;
      var form = (t.closest && t.closest("form")) || null;
      if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && form) {
        _wsFormDirty = true;
        recordDirtySource(form, t);
        updateDraftAndSyncBadges();
        scheduleFormDraftSave(form);
      } else if (t.getAttribute && (t.getAttribute("data-jatt-code") || t.hasAttribute("data-jatt-note"))) {
        _wsFormDirty = true;
        var jf = document.getElementById("jurnalForm");
        recordDirtySource(jf, t);
        updateDraftAndSyncBadges();
        if (jf) scheduleFormDraftSave(jf);
      }
    };
    var draftBadgeBtn = document.getElementById("wsDraftStatusBadge");
    if (draftBadgeBtn && !draftBadgeBtn.dataset.jumpBound) {
      draftBadgeBtn.dataset.jumpBound = "1";
      draftBadgeBtn.addEventListener("click", jumpToDirtyForm);
    }
    wsEl.addEventListener("input", markIfEntry);
    wsEl.addEventListener("change", markIfEntry);
    wsEl.addEventListener("click", function (e) {
      var t = e && e.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-jatt-code]") || t.closest("#btnJrnAllHadir") || t.closest("[data-jrn-tp-idx]")) {
        _wsFormDirty = true;
        var jf = document.getElementById("jurnalForm");
        recordDirtySource(jf, t);
        updateDraftAndSyncBadges();
        if (jf) scheduleFormDraftSave(jf);
      }
      if (t.closest("#btnCancelEditJrn") || t.closest("#btnCancelEditStu") || t.closest("#btnCancelEditGtk") || t.closest("#btnCancelEditFin") || t.closest("#btnCancelEditSr")) {
        clearFormDraft();
        clearWsFormDirty({ flushCloud: true, render: false });
      }
    });
    wsEl.addEventListener("submit", function (e) {
      var submittedForm = (e && e.target && e.target.tagName === "FORM") ? e.target : null;
      var submitStartMs = Date.now();
      setTimeout(function () {
        if (_lastLocalMutateMs >= submitStartMs) {
          if (submittedForm) clearFormDraft(submittedForm);
          clearWsFormDirty({ afterSave: true, flushCloud: true, render: false });
        }
      }, 90);
    });
  })();

  global.SimIsUserEditingForm = isUserEditingWorkspace;
  global.SimClearWsFormDirty = clearWsFormDirty;
  global.SimClearFormDraft = clearFormDraft;
  global.SimUpdateSyncBadges = updateDraftAndSyncBadges;
  global.SimJumpToDirtyForm = jumpToDirtyForm;

  // =========================================================================
  // INTERACTIVE PARTNER MARQUEE & MODAL SEMUA MITRA (ROLE-AWARE)
  // =========================================================================
  function buildPartnerPillHtml(p, isClone) {
    var dot = '<span class="partner-dot" style="background:' + S.esc(p.color || "#0ea5e9") + ';color:' + S.esc(p.color || "#0ea5e9") + ';"></span>';
    var arrow = p.isExternal ? '<span class="partner-arrow" aria-hidden="true">&#8599;</span>' : '<span class="partner-arrow" aria-hidden="true">&#8594;</span>';
    var hiddenAttrs = isClone ? ' aria-hidden="true" tabindex="-1"' : '';
    var tip = S.esc((p.desc || p.label) + (p.isExternal ? " (Buka di tab baru)" : ""));
    if (p.isExternal && p.resolvedUrl) {
      return '<a class="partner-pill" data-ext-partner-id="' + S.esc(p.id) + '" href="' + S.esc(p.resolvedUrl) + '" target="_blank" rel="noopener noreferrer" title="' + tip + '"' + hiddenAttrs + '>' + dot + '<span>' + S.esc(p.label) + '</span>' + arrow + '</a>';
    }
    return '<button type="button" class="partner-pill" data-partner-id="' + S.esc(p.id) + '" title="' + tip + '"' + hiddenAttrs + '>' + dot + '<span>' + S.esc(p.label) + '</span>' + arrow + '</button>';
  }

  function handlePartnerClick(p) {
    if (!p) return;
    if (typeof S.recordPartnerClick === "function") S.recordPartnerClick(p.id);
    if (p.id === "sekolah" || p.mode === "school") {
      if (p.resolvedUrl) {
        window.open(p.resolvedUrl, "_blank", "noopener,noreferrer");
      } else if (typeof S.canRole === "function" && S.canRole("manageSchoolIdentity")) {
        openSchoolModal();
        showToast("WEBSITE SEKOLAH", "Isi Website Resmi Sekolah", "Tambahkan URL website sekolah agar kartu ini langsung membuka situs resmi sekolah.");
      } else {
        showToast("WEBSITE SEKOLAH", "Belum Diatur Admin", "Admin sekolah dapat menambahkan URL website resmi melalui menu Atur Sekolah.");
      }
      return;
    }
    if (p.isInternal && p.ws) {
      openWorkspace(p.ws, p.sub || null, true);
      return;
    }
    if (p.resolvedUrl) {
      window.open(p.resolvedUrl, "_blank", "noopener,noreferrer");
    }
  }

  function ensureMitraFxLayer() {
    var sec = document.getElementById("mitra");
    if (!sec) return;
    if (!sec.querySelector(".mitra-fx-layer")) {
      var fx = document.createElement("div");
      fx.className = "mitra-fx-layer";
      fx.setAttribute("aria-hidden", "true");
      var starCls = ["s1", "star-8 s2", "s3", "star-8 s4", "s5", "star-8 s6", "s7", "star-8 s8", "star-8 s9", "s10", "star-8 s11", "s12"];
      fx.innerHTML =
        '<span class="fw-beam fw-beam-1"></span><span class="fw-beam fw-beam-2"></span>' +
        ["b1", "b2", "b3", "b4", "b5", "b6", "b7"].map(function (k) { return '<span class="fw-burst fw-' + k + '"></span>'; }).join("") +
        starCls.map(function (k) {
          var parts = k.split(" ");
          return '<span class="fw-star ' + (parts.length > 1 ? 'fw-' + parts[0] + ' fw-' + parts[1] : 'fw-' + parts[0]) + '"></span>';
        }).join("") +
        ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"].map(function (k) { return '<span class="fw-ember fw-' + k + '"></span>'; }).join("");
      sec.insertBefore(fx, sec.firstChild);
    }
    if (!sec.querySelector(".fw-logo-stage")) {
      var stage = document.createElement("div");
      stage.className = "fw-logo-stage";
      stage.setAttribute("aria-hidden", "true");
      stage.innerHTML =
        '<span class="fw-logo-glide fw-lg-1"><img src="assets/logos/kab-mojokerto.png" alt="Logo Kabupaten Mojokerto" decoding="async" /></span>' +
        '<span class="fw-logo-glide fw-lg-2"><img src="assets/logos/dies-natalis-44.png" alt="Logo Dies Natalis ke-44 SMPN 1 Gondang" decoding="async" /></span>' +
        '<span class="fw-logo-glide fw-lg-3"><img src="assets/logos/smpn1-gondang.png" alt="Logo SMPN 1 Gondang" decoding="async" /></span>' +
        '<span id="fwTeacherGlide" class="fw-logo-glide fw-lg-4 fw-logo-teacher" style="display:none;"><img id="fwTeacherGlideImg" src="" alt="Foto Guru" decoding="async" /></span>' +
        '<span class="fw-star-interlude fw-si1"></span>' +
        '<span class="fw-star-interlude fw-si2"></span>' +
        '<span class="fw-star-interlude fw-si3"></span>' +
        '<span class="fw-star-interlude fw-si4" style="display:none;"></span>';
      var mw = sec.querySelector(".marquee-wrap");
      sec.insertBefore(stage, mw || null);
    }
    syncTeacherPhotoInMitraStage();
  }

  function renderPartnerMarquee() {
    ensureMitraFxLayer();
    var track = document.getElementById("partnerMarqueeTrack");
    if (!track || typeof S.getVisiblePartnerLinks !== "function") return;
    var items = S.getVisiblePartnerLinks();
    if (!items.length) return;
    var pass1 = items.map(function (p) { return buildPartnerPillHtml(p, false); }).join("");
    var pass2 = items.map(function (p) { return buildPartnerPillHtml(p, true); }).join("");
    track.innerHTML = pass1 + pass2;
    track.querySelectorAll("[data-partner-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pid = btn.getAttribute("data-partner-id");
        var chosen = items.find(function (x) { return x.id === pid; });
        handlePartnerClick(chosen);
      });
    });
    track.querySelectorAll("a[data-ext-partner-id]").forEach(function (lnk) {
      lnk.addEventListener("click", function () {
        if (typeof S.recordPartnerClick === "function") S.recordPartnerClick(lnk.getAttribute("data-ext-partner-id"));
      });
    });
  }

  function openAllPartnersModal() {
    if (typeof S.getVisiblePartnerLinks !== "function") return;
    var doc = global.document;
    if (!doc || !doc.body || !doc.createElement) return;
    var old = doc.getElementById("allPartnersBackdrop");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var items = S.getVisiblePartnerLinks();
    var roleLbl = typeof S.roleDisplayLabel === "function" ? S.roleDisplayLabel() : "Pengguna";
    var roleNow = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
    var backdrop = doc.createElement("div");
    backdrop.id = "allPartnersBackdrop";
    backdrop.className = "imp-preview-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    var aiItems = items.filter(function (p) { return p.category === "AI Gratis 2026"; });
    var eduItems = items.filter(function (p) { return p.category !== "AI Gratis 2026"; });
    var renderModalCards = function (filterMode) {
      var list = filterMode === "ai" ? aiItems : (filterMode === "edu" ? eduItems : items);
      return list.map(function (p) {
        var hasFeat = Array.isArray(p.features) && p.features.length > 0;
        var isAi = p.category === "AI Gratis 2026";
        var featHtml = hasFeat
          ? '<details class="partner-features"><summary>Petunjuk Fitur (' + p.features.length + ')</summary><ul>' +
            p.features.map(function (f) { return '<li>' + S.esc(f) + '</li>'; }).join("") +
            '</ul></details>'
          : '';
        var badgeHtml = '<span class="badge' + (isAi ? ' partner-badge-ai' : '') + '">' + S.esc(p.category || "Mitra") + '</span>';
        var footBtn = (p.isExternal && p.resolvedUrl)
          ? (hasFeat
            ? '<a class="btn-primary btn-sm" data-modal-ext-id="' + S.esc(p.id) + '" href="' + S.esc(p.resolvedUrl) + '" target="_blank" rel="noopener noreferrer">Buka &#8599;</a>'
            : '<span style="color:var(--accent);font-weight:700;">Buka &#8599;</span>')
          : '<span style="color:var(--accent);font-weight:700;">' + (p.isInternal ? "Buka Modul &#8594;" : (p.resolvedUrl ? "Buka &#8599;" : "Atur URL")) + '</span>';
        var inner = '<div><strong><span class="partner-dot" style="background:' + S.esc(p.color || "#0ea5e9") + ';color:' + S.esc(p.color || "#0ea5e9") + ';"></span>' + S.esc(p.label) + '</strong><p style="margin-top:5px;">' + S.esc(p.desc || "") + '</p>' + featHtml + '</div>' +
          '<div class="partner-card-foot">' + badgeHtml + footBtn + '</div>';
        if (p.isExternal && p.resolvedUrl) {
          if (hasFeat) return '<div class="partner-card-tile">' + inner + '</div>';
          return '<a class="partner-card-tile" data-modal-ext-id="' + S.esc(p.id) + '" href="' + S.esc(p.resolvedUrl) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>';
        }
        return '<button type="button" class="partner-card-tile" style="text-align:left;cursor:pointer;" data-modal-partner-id="' + S.esc(p.id) + '">' + inner + '</button>';
      }).join("");
    };
    var bindModalCardEvents = function () {
      backdrop.querySelectorAll("[data-modal-partner-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var pid = btn.getAttribute("data-modal-partner-id");
          var chosen = items.find(function (x) { return x.id === pid; });
          closeM();
          handlePartnerClick(chosen);
        });
      });
      backdrop.querySelectorAll("a[data-modal-ext-id]").forEach(function (lnk) {
        lnk.addEventListener("click", function () {
          if (typeof S.recordPartnerClick === "function") S.recordPartnerClick(lnk.getAttribute("data-modal-ext-id"));
        });
      });
    };
    backdrop.innerHTML =
      '<div class="imp-preview-modal">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<div><h3 style="margin:0;font-size:1.05rem;">Mitra, Tautan Pendidikan &amp; Alat AI Gratis 2026 (' + items.length + ')</h3>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);">Ditampilkan sesuai peran aktif: <strong>' + S.esc(roleLbl) + '</strong>' + (roleNow === "SISWA_ORTU" ? " (fokus belajar, cek NISN, SIPINTAR PIP, verifikasi rapor &amp; AI belajar)." : ".") + '</div></div>' +
        '<button type="button" class="btn-outline btn-sm" id="allPartnersCloseBtn">&times; Tutup</button>' +
      '</div>' +
      (aiItems.length
        ? '<div class="partner-filter-bar" role="tablist" aria-label="Filter kategori mitra">' +
            '<button type="button" class="partner-filter-chip is-active" data-pm-filter="all">Semua (' + items.length + ')</button>' +
            '<button type="button" class="partner-filter-chip" data-pm-filter="edu">Resmi &amp; Pendidikan (' + eduItems.length + ')</button>' +
            '<button type="button" class="partner-filter-chip" data-pm-filter="ai">Alat AI Gratis 2026 (' + aiItems.length + ')</button>' +
          '</div>'
        : '') +
      '<div class="partner-cards-grid" id="allPartnersGrid">' + renderModalCards("all") + '</div>' +
      '<div class="imp-foot-row">' +
        '<button type="button" class="btn-outline btn-sm" id="allPartnersManageBtn">Buka Daftar Lengkap / Kelola Mitra</button>' +
        '<button type="button" class="btn-primary btn-sm" id="allPartnersDoneBtn">Selesai</button>' +
      '</div></div>';
    doc.body.appendChild(backdrop);
    var closeM = function () { if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop); };
    backdrop.addEventListener("click", function (ev) { if (ev.target === backdrop) closeM(); });
    backdrop.querySelector("#allPartnersCloseBtn")?.addEventListener("click", closeM);
    backdrop.querySelector("#allPartnersDoneBtn")?.addEventListener("click", closeM);
    backdrop.querySelector("#allPartnersManageBtn")?.addEventListener("click", function () { closeM(); openWorkspace("governance", "mitra", true); });
    backdrop.querySelectorAll("[data-pm-filter]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var mode = chip.getAttribute("data-pm-filter") || "all";
        backdrop.querySelectorAll("[data-pm-filter]").forEach(function (c) { c.classList.toggle("is-active", c === chip); });
        var grid = backdrop.querySelector("#allPartnersGrid");
        if (grid) { grid.innerHTML = renderModalCards(mode); bindModalCardEvents(); }
      });
    });
    bindModalCardEvents();
  }
  document.getElementById("btnOpenAllPartners")?.addEventListener("click", openAllPartnersModal);
  global.SimRenderPartners = renderPartnerMarquee;
  global.SimOpenAllPartners = openAllPartnersModal;

  // =========================================================================
  // REACTIVE SUBSCRIPTION, HEADER / OVERFLOW / HASH SYNC & BOOT
  // =========================================================================
  S.subscribe(function () {
    if (!global._simApplyingCloudPull) _lastLocalMutateMs = Date.now();
    refreshSchoolIdentity();
    updateWsSyncStatusPill();
    if (typeof renderPartnerMarquee === "function") renderPartnerMarquee();
    if (typeof refreshWaNotifications === "function") refreshWaNotifications({ announceNew: false });
    if (global._simApplyingCloudPull && isUserEditingWorkspace() && !global.SimForceWorkspaceRender) {
      _deferredWsSyncRender = true;
      return;
    }
    renderWorkspace();
  });

  document.querySelectorAll("[data-jump-ws]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openWorkspace(btn.getAttribute("data-jump-ws"), btn.getAttribute("data-jump-sub") || null, true);
    });
  });

  document.querySelectorAll('.topbar-primary-links a.nav-link[href^="#"], #navOverflowMenu a.overflow-item[href^="#"]').forEach(function (lnk) {
    lnk.addEventListener("click", function () {
      var h = lnk.getAttribute("href") || "";
      if (h === "#workspace-aktif") {
        syncNavigationUi({ ws: wsCtx.activeId, sub: wsCtx.subTab });
      } else {
        syncNavigationUi({ anchor: h });
      }
    });
  });

  document.querySelectorAll('[data-open-drawer="1"]').forEach(function (b) {
    b.addEventListener("click", function () {
      if (global.SimPhosphorGallery && typeof global.SimPhosphorGallery.openDrawer === "function") {
        global.SimPhosphorGallery.openDrawer({ onNavigate: navigateByTarget });
      }
    });
  });

  if (global.SimPhosphorGallery && document.getElementById("simDockNavHost")) {
    global.SimPhosphorGallery.render(document.getElementById("simDockNavHost"), {
      variant: "fixed",
      initialIcon: "ph-house",
      onNavigate: navigateByTarget
    });
  }

  global.SimAppOnCloudSyncDeferred = function (meta) {
    updateDraftAndSyncBadges();
    var rev = Number((meta && meta.remoteRev) || 0);
    if (rev > 0 && rev > _lastDeferredToastRev) {
      _lastDeferredToastRev = rev;
      showToast("SINKRON DITUNDA", "Update Admin Tersedia (Rev #" + rev + ")", "Data Anda aman. Update otomatis diterapkan setelah Anda menekan Simpan.");
    }
  };

  global.SimAppOnCloudSyncApplied = function (info) {
    portalState = S.safeParse(S.PORTAL_KEY, { activeRole: portalState.activeRole || "GURU", pins: {} }) || { activeRole: "GURU", pins: {} };
    if (!portalState.pins) portalState.pins = {};
    agendas = Array.isArray(S.getState().agendas) ? S.getState().agendas.slice() : [];
    try { localStorage.setItem(S.AGENDA_KEY, JSON.stringify(agendas)); } catch (e) {}
    refreshSchoolIdentity();
    updateWsSyncStatusPill();
    renderPortals();
    renderCalendar();
    renderAgendas();
    renderAllMenus();
    if (typeof renderPartnerMarquee === "function") renderPartnerMarquee();
    if (typeof refreshWaNotifications === "function") refreshWaNotifications({ announceNew: true });
    if (isUserEditingWorkspace()) {
      _deferredWsSyncRender = true;
      if (info && !info.pushed && info.rev && Number(info.rev) > _lastSyncToastRev) {
        _lastSyncToastRev = Number(info.rev);
        try { sessionStorage.setItem("sim_last_sync_toast_rev", String(_lastSyncToastRev)); } catch (e) {}
        showToast("SINKRON DITUNDA", "Update Admin Tersedia (Rev #" + info.rev + ")", "Menunggu Anda selesai menyimpan entri data agar ketikan tidak hilang.");
      }
      updateDraftAndSyncBadges();
      return;
    }
    renderWorkspace();
    updateDraftAndSyncBadges();
    if (info && !info.pushed && info.rev && Number(info.rev) > _lastSyncToastRev) {
      _lastSyncToastRev = Number(info.rev);
      try { sessionStorage.setItem("sim_last_sync_toast_rev", String(_lastSyncToastRev)); } catch (e) {}
      showToast("v" + APP_VERSION, "Data Tersinkron dari Admin (Rev #" + info.rev + ")", (info.schoolName || "Sekolah") + " diperbarui otomatis.");
    }
  };

  // =========================================================================
  // ENTERPRISE SIDEBAR TOGGLE & COMMAND PALETTE (CTRL+K)
  // =========================================================================
  (function initShellEnhancements() {
    var sbCol = false;
    try { sbCol = localStorage.getItem("sim_sb_collapsed") === "1"; } catch (e) {}
    syncSidebarCollapseState(sbCol);
    document.getElementById("sidebarCollapseBtn")?.addEventListener("click", function () {
      var next = !document.documentElement.classList.contains("is-sidebar-collapsed");
      syncSidebarCollapseState(next);
      try { localStorage.setItem("sim_sb_collapsed", next ? "1" : "0"); } catch (e) {}
    });

    var cmdBack = document.getElementById("cmdPaletteBackdrop");
    var cmdInp = document.getElementById("cmdPaletteInput");
    var cmdRes = document.getElementById("cmdPaletteResults");
    var cmdClose = document.getElementById("cmdPaletteClose");
    var cmdMatches = [];
    var cmdSelIdx = 0;

    function buildCmdEntries() {
      var role = typeof S.getActiveRole === "function" ? S.getActiveRole() : "GURU";
      var enforced = typeof S.isAuthorityEnforced === "function" ? S.isAuthorityEnforced() : false;
      var st = S.getState();
      var list = [];

      WS_TABS.forEach(function (t) {
        if (enforced && role !== "ADMIN" && typeof S.canAccessWorkspace === "function" && !S.canAccessWorkspace(t.id, null, role)) return;
        list.push({
          kind: "MODUL", title: t.label, sub: "Buka ruang kerja utama " + t.label,
          run: function () { openWorkspace(t.id, null, true); }
        });
      });

      (Ops.ALL_MENUS || []).forEach(function (m) {
        if (enforced && role !== "ADMIN") {
          if (m.action === "school" && !S.canRole("manageSchoolIdentity")) return;
          if (m.ws && typeof S.canAccessWorkspace === "function" && !S.canAccessWorkspace(m.ws, m.sub, role)) return;
          if (role === "SISWA_ORTU" && m.ws !== "governance" && m.href !== "ujian.html" && m.href !== "cek.html") return;
        }
        list.push({
          kind: "MENU", title: m.name, sub: m.cat + " — " + m.desc,
          run: function () {
            if (m.href) global.location.href = m.href;
            else if (m.action === "school") openSchoolModal();
            else if (m.ws) openWorkspace(m.ws, m.sub || null, true);
          }
        });
      });

      list.push({
        kind: "AKSI", title: "Buka Mode Kiosk Piket Ruang Guru (Live)", sub: "Layar pantau KBM berjalan per kelas, bel otomatis & daftar guru pengganti",
        run: function () { if (global.SimProAddons && typeof global.SimProAddons.openKiosk === "function") global.SimProAddons.openKiosk(); }
      });
      list.push({
        kind: "AKSI", title: "Toggle Mode Ringkas Harian (Fokus Guru/TU)", sub: "Sederhanakan tab workspace ke 4–5 menu inti harian & pintasan cepat",
        run: function () { if (global.SimUxAddons && typeof global.SimUxAddons.toggleSimpleMode === "function") global.SimUxAddons.toggleSimpleMode(); }
      });
      list.push({
        kind: "AKSI", title: "Checklist Siap Semester Baru (5 Langkah)", sub: "Cek kesiapan Identitas, Kaldik Jatim, Minggu Efektif, Jadwal Waka & Cloud GAS",
        run: function () { if (global.SimUxAddons && typeof global.SimUxAddons.openSemesterChecklistModal === "function") global.SimUxAddons.openSemesterChecklistModal(); }
      });
      list.push({
        kind: "AKSI", title: "Validasi Data Pra-Cetak (Rapor & Supervisi)", sub: "Audit otomatis No. WA siswa, nilai KKTP, perangkat ajar & status |SAH: Kepsek",
        run: function () { if (global.SimUxAddons && typeof global.SimUxAddons.openPrePrintValidationModal === "function") global.SimUxAddons.openPrePrintValidationModal(); }
      });
      list.push({
        kind: "AKSI", title: "Rekap Presensi QR Guru / GTK (Datang & Pulang)", sub: "Lihat statistik kehadiran GTK harian, rekap bulanan PDF/Excel & ekspor CSV",
        run: function () { if (global.SimQrAddons && typeof global.SimQrAddons.openStaffAttendanceRecapModal === "function") global.SimQrAddons.openStaffAttendanceRecapModal(); }
      });
      list.push({
        kind: "AKSI", title: "Cetak Poster QR Pos Gerbang (A4/A3)", sub: "Poster panduan 3 langkah absensi wajah/QR & verifikasi cek.html siap tempel",
        run: function () { if (global.SimQrAddons && typeof global.SimQrAddons.openGatePosterPrint === "function") global.SimQrAddons.openGatePosterPrint(); }
      });
      list.push({
        kind: "MODUL", title: "Bel Sekolah Otomatis & Pengingat Guru", sub: "Nada bel harmonis (Westminster/Harp/Piano) + suara bilingual ID & EN (Wanita/Pria merdu) + pengingat mengajar",
        run: function () { openWorkspace("waka", "bel", true); }
      });
      list.push({
        kind: "MODUL", title: "Rekap Kehadiran Mengajar Guru (Jurnal vs Jadwal)", sub: "Audit otomatis kepatuhan isi jurnal per guru terhadap beban JTM Waka",
        run: function () { openWorkspace("waka", "rekapguru", true); }
      });
      list.push({
        kind: "MODUL", title: "Buku Induk Alumni & Cetak SKL Lintas Tahun", sub: "Arsip lulusan otomatis, mutasi keluar, seri ijazah & cetak SKL ber-QR",
        run: function () { openWorkspace("students", "alumni", true); }
      });
      list.push({
        kind: "MODUL", title: "Transkrip Nilai Gabungan Lintas Semester (1–6)", sub: "Rekap otomatis nilai siswa/alumni lintas semester & cetak nilai ijazah PDF",
        run: function () { openWorkspace("gradebook", "transkrip", true); }
      });
      list.push({
        kind: "AKSI", title: "Ganti Portal / Login 5 Peran", sub: "Buka pilihan Portal Admin, Kepsek, TAS, Guru & Siswa",
        run: function () {
          var el = document.getElementById("portal-akses");
          if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
      list.push({
        kind: "AKSI", title: "Ubah Mode Gelap / Terang", sub: "Ganti tema tampilan antarmuka siang/malam",
        run: function () { applyTheme(htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark"); }
      });

      if (role !== "SISWA_ORTU") {
        (st.students || []).slice(0, 60).forEach(function (stu) {
          list.push({
            kind: "SISWA", title: stu.name + " (" + (stu.className || "-") + ")",
            sub: "NIS " + (stu.nis || "-") + (stu.nisn ? " • NISN " + stu.nisn : ""),
            run: function () { wsCtx.stuQuery = stu.nis || stu.name; openWorkspace("students", "main", true); }
          });
        });
        (st.staff || []).slice(0, 40).forEach(function (g) {
          list.push({
            kind: "GTK", title: g.name, sub: (g.role || "Guru") + (g.nip ? " • NIP " + g.nip : ""),
            run: function () { openWorkspace("tu_ops", "gtk", true); }
          });
        });
      }
      return list;
    }

    function renderCmdResults() {
      if (!cmdRes) return;
      var q = String((cmdInp && cmdInp.value) || "").trim().toLowerCase();
      var all = buildCmdEntries();
      cmdMatches = (q ? all.filter(function (x) {
        return (x.title + " " + x.sub + " " + x.kind).toLowerCase().indexOf(q) >= 0;
      }) : all).slice(0, 14);
      if (cmdSelIdx >= cmdMatches.length) cmdSelIdx = 0;

      if (!cmdMatches.length) {
        cmdRes.innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.84rem;">Tidak ada hasil untuk "' + S.esc(q) + '".</div>';
        return;
      }
      cmdRes.innerHTML = cmdMatches.map(function (it, idx) {
        return '<button type="button" class="cmd-item ' + (idx === cmdSelIdx ? "is-selected" : "") + '" data-cmd-idx="' + idx + '">' +
          '<div><strong>' + S.esc(it.title) + '</strong><span>' + S.esc(it.sub) + '</span></div>' +
          '<span class="cmd-kind">' + S.esc(it.kind) + '</span></button>';
      }).join("");
      cmdRes.querySelectorAll("[data-cmd-idx]").forEach(function (b) {
        b.addEventListener("click", function () {
          var item = cmdMatches[Number(b.getAttribute("data-cmd-idx"))];
          closeCmdPalette();
          if (item && item.run) item.run();
        });
      });
    }

    function openCmdPalette() {
      if (!cmdBack) return;
      cmdSelIdx = 0;
      if (cmdInp) cmdInp.value = "";
      cmdBack.classList.add("is-open");
      renderCmdResults();
      if (cmdInp) setTimeout(function () { try { cmdInp.focus(); } catch (e) {} }, 30);
    }
    function closeCmdPalette() {
      if (cmdBack) cmdBack.classList.remove("is-open");
    }
    global.SimOpenCmdPalette = openCmdPalette;

    [document.getElementById("topbarCmdBtn"), document.getElementById("sbCmdBtn")].filter(Boolean).forEach(function (b) {
      b.addEventListener("click", openCmdPalette);
    });
    if (cmdClose) cmdClose.addEventListener("click", closeCmdPalette);
    if (cmdBack) cmdBack.addEventListener("click", function (e) { if (e.target === cmdBack) closeCmdPalette(); });
    if (cmdInp) cmdInp.addEventListener("input", function () { cmdSelIdx = 0; renderCmdResults(); });

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || "").toLowerCase() === "k") {
        e.preventDefault();
        if (cmdBack && cmdBack.classList.contains("is-open")) closeCmdPalette();
        else openCmdPalette();
        return;
      }
      if (!cmdBack || !cmdBack.classList.contains("is-open")) return;
      if (e.key === "Escape") { closeCmdPalette(); return; }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (cmdMatches.length) { cmdSelIdx = (cmdSelIdx + 1) % cmdMatches.length; renderCmdResults(); }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (cmdMatches.length) { cmdSelIdx = (cmdSelIdx - 1 + cmdMatches.length) % cmdMatches.length; renderCmdResults(); }
      } else if (e.key === "Enter") {
        e.preventDefault();
        var picked = cmdMatches[cmdSelIdx];
        if (picked) { closeCmdPalette(); picked.run(); }
      }
    });
  })();

  var wsKioskBtn = document.getElementById("wsKioskBtn");
  if (wsKioskBtn) wsKioskBtn.addEventListener("click", function () {
    if (global.SimProAddons && typeof global.SimProAddons.openKiosk === "function") {
      global.SimProAddons.openKiosk();
    }
  });

  refreshSchoolIdentity();
  updateWsSyncStatusPill();
  renderPortals();
  renderMenuTabs();
  renderAllMenus();
  document.getElementById("btnToggleAgendaForm")?.addEventListener("click", function () {
    agendaFormOpen = !agendaFormOpen;
    renderAgendas();
    if (agendaFormOpen) document.getElementById("agendaTitleInput")?.focus();
  });
  document.getElementById("btnOpenTvDisplay")?.addEventListener("click", openTvDisplayOverlay);
  document.getElementById("wsTabPrev")?.addEventListener("click", function () {
    var s = document.getElementById("wsNavStrip"); if (s && s.scrollBy) s.scrollBy({ left: -260, behavior: "smooth" });
  });
  document.getElementById("wsTabNext")?.addEventListener("click", function () {
    var s = document.getElementById("wsNavStrip"); if (s && s.scrollBy) s.scrollBy({ left: 260, behavior: "smooth" });
  });
  renderCalendar();
  renderAgendas();
  renderTodaySummaryStrip();
  if (typeof renderPartnerMarquee === "function") renderPartnerMarquee();
  if (typeof refreshWaNotifications === "function") refreshWaNotifications({ announceNew: true });

  if (typeof S.hydrateVaultFromIdb === "function") {
    S.hydrateVaultFromIdb().then(function (hydrated) {
      if (hydrated) renderPeriodControls();
    }).catch(function () {});
  }

  var bootHash = String((global.location && global.location.hash) || "");
  var bootInviteNav = (global.UnifiedBridge && typeof global.UnifiedBridge.consumePendingInviteNav === "function")
    ? global.UnifiedBridge.consumePendingInviteNav()
    : null;
  if (bootInviteNav && bootInviteNav.tid && global.UnifiedBridge && typeof global.UnifiedBridge.applyTeacherIdFromInvite === "function") {
    global.UnifiedBridge.applyTeacherIdFromInvite(bootInviteNav.tid);
  }
  // =========================================================================
  // SMART FLOATING MENU TOOLTIP ENGINE (Hover Guide for All Menus)
  // =========================================================================
  (function initSmartMenuTooltips() {
    var TIP_STORE_KEY = "sim_menu_tooltip_v1";
    var enabled = true;
    try {
      var saved = localStorage.getItem(TIP_STORE_KEY);
      if (saved === "0") enabled = false;
    } catch (e) {}

    var WS_TIPS = {
      rpp: ["RPP+ & Perangkat Ajar", "Susun Modul Ajar, LKPD, Prota/Promes JP otomatis, bank 267 perangkat (14 mapel VII–IX), Template Sampul (1–6), dan impor PDF/DOCX/Excel."],
      students: ["Siswa & Buku Induk", "Kelola data induk siswa (aktif/PPDB/alumni), impor CSV/Excel dengan pratinjau, cetak Kartu Pelajar QR, & surat mutasi."],
      attendance: ["Presensi Harian & QR", "Absensi H/T/I/S/A per kelas, Mode Kiosk QR dengan suara TTS, matriks kehadiran 1–31 + WA, serta persetujuan izin online ortu."],
      gradebook: ["Nilai, Katrol & LJK", "Input nilai harian/formatif, rekap ketuntasan KKTP, 5 metode katrol nilai, koreksi LJK kamera OMR, & analisis remedial."],
      questionbank: ["Bank Soal & CBT", "Kelola bank soal rahasia guru/admin, paket ujian CBT online, ekspor/impor soal, dan analisis butir soal."],
      habits_wali: ["7 Kebiasaan, TATIB & Wali", "Jurnal 7 Kebiasaan Anak Indonesia Hebat, Jurnal Mengajar SKP, E-Poin TATIB (9 menu + grafik + surat ortu), Label & Tanda Terima Rapor."],
      waka: ["Waka Akademik", "Kelola jadwal pelajaran, preset bel (Senin–Kamis/Jumat/Ramadan), Auto-Solver bebas bentrok, minggu efektif, & SK JTM PDF."],
      tu_ops: ["GTK, Surat, BOS & PIP", "Direktori Guru/TAS + Kartu Pegawai KTP, 10 template persuratan resmi & E-Disposisi, Kas BOS/BKU, Sarpras, dan Hub Laporan PIP."],
      toolkit: ["Alat Kelas Interaktif", "Roda acak nama siswa, timer pembelajaran layar penuh, pembagi kelompok otomatis, serta galeri ikon navigasi."],
      governance: ["Tata Kelola & Backup", "Dasbor Eksekutif 8 SNP, Otoritas & Pengesahan Kepsek, Cloud GAS & AI Gemini, Portal Ortu, Pengumuman, Mitra/AI Gratis, & Backup AES-256."],
      guide: ["Petunjuk Peran", "Panduan langkah demi langkah penggunaan aplikasi sesuai peran aktif (Admin, Kepsek, TAS, Guru, atau Siswa/Orang Tua)."]
    };

    var SUB_TIPS = {
      editor: ["Studio RPP+ / LKPD / KKA", "Buat dan sunting RPP Deep Learning, LKPD, atau modul Koding & AI dengan pratinjau siap cetak."],
      bin: ["Bank Perangkat Semua Mapel", "Pustaka lengkap 267 dokumen (14 mapel kelas VII–IX: CP, ATP, Prota, Promes, KKTP, Modul Ajar) + generator JP otomatis."],
      sampul: ["Template Sampul (1–6)", "Pilih 6 desain sampul resmi lengkap dengan 16 ilustrasi mapel SMP, kode QR, mode Eco-Print, dan ekspor PDF/Word."],
      impor: ["Impor PDF / Excel", "Unggah perangkat ajar asli untuk disimpan rapi dengan format utuh (Mode Asli & Mode Editabel)."],
      cpbank: ["Bank CP BSKAP 046/2025", "Lihat referensi Capaian Pembelajaran resmi terbaru lintas mata pelajaran Fase D."],
      koleksi: ["Koleksi & Supervisi", "Pantau seluruh dokumen tersimpan, sunting ulang, cetak PDF/Word, atau lakukan supervisi Kepala Sekolah."],
      daily: ["Presensi Harian & Kiosk QR", "Catat kehadiran harian cepat atau jalankan pemindai kartu QR siswa dengan pembacaan suara TTS."],
      matrix: ["Matriks 1–31 & WA", "Rekap bulanan per siswa dalam tabel 1–31 serta kirim notifikasi WA otomatis bagi siswa belum hadir."],
      leave: ["Izin & Sakit Online", "Tinjau, setujui, atau tolak pengajuan izin/sakit yang dikirim orang tua melalui Portal Siswa."],
      rekap: ["Rekap KKTP & Multi-Kolom", "Ringkasan nilai akhir multi-kolom dengan status tuntas/remedial terhadap ambang KKTP."],
      harian: ["Nilai Harian (Formatif)", "Input dan sunting nilai ulangan harian, tugas, maupun praktik per mata pelajaran."],
      katrol: ["Katrol Nilai (5 Metode)", "Terapkan penyesuaian nilai otomatis (linear, akar, batas minimum, dsb.) dengan pratinjau sebelum disimpan."],
      ljk: ["Koreksi LJK & Remedial", "Kunci jawaban cepat, rekap skor LJK, analisis daya serap soal, dan daftar siswa wajib remedial."],
      omr: ["Scanner LJK OMR Kamera", "Pindai lembar jawaban komputer langsung lewat kamera HP/laptop secara otomatis."],
      habits: ["7 Kebiasaan Hebat", "Ceklis harian 7 Kebiasaan Anak Indonesia Hebat per kelas dengan rekap otomatis."],
      bk: ["E-Poin TATIB & Surat Ortu", "9 menu tata tertib: Dashboard 4 grafik, Data Siswa, Input Pelanggaran, Riwayat, Konsekuensi, Surat Undangan/Pernyataan, Laporan & Master."],
      jurnal: ["Jurnal Mengajar SKP", "Catat materi, TP, kehadiran kelas, dan foto bukti mengajar untuk rekap JP & SKP guru."],
      wali: ["Panel Wali Kelas", "Ringkasan siswa perwalian, catatan pembinaan, dan pemantauan ketidakhadiran/poin."],
      labelrapor: ["Cetak Label Rapor", "Cetak label identitas sampul rapor rapi siap tempel per kelas."],
      tandaterima: ["Tanda Terima Rapor", "Cetak daftar tanda tangan pengambilan rapor siswa dengan kop sekolah."],
      jadwal: ["Jadwal Pelajaran", "Lihat & atur jadwal mengajar mingguan per kelas maupun per guru."],
      bel: ["Preset Bel Sekolah", "Konfigurasi jam pelajaran & bel terpisah untuk Senin–Kamis, Jumat, dan Ramadan."],
      solver: ["Auto-Solver Bebas Bentrok", "Susun jadwal pelajaran otomatis menghindari bentrok guru, ruang, dan kelas."],
      jtm: ["SK Pembagian Tugas & JTM", "Hitung beban jam tatap muka (JTM) guru dan cetak SK resmi berkop sekolah."],
      minggu: ["Minggu Efektif", "Hitung minggu efektif per semester sebagai dasar distribusi JP Prota & Promes."],
      gtk: ["Data GTK & Kartu Pegawai", "Kelola data Guru & TAS, impor CSV/Excel, dan cetak Kartu Pegawai ukuran KTP (2 kolom berkop)."],
      surat: ["Surat Resmi & E-Disposisi", "10 template surat nasional, sisip template DOCX/PDF kustom, penomoran otomatis & E-Disposisi PDF."],
      bos: ["Buku Kas Umum BOS", "Catat pemasukan/pengeluaran dana BOS dan cetak kuitansi terbilang otomatis ber-QR."],
      sarpras: ["Inventaris Sarpras", "Pendataan aset/barang sekolah beserta kondisi (Baik/Rusak Ringan/Berat) & laporan."],
      pip: ["Hub Laporan PIP (2 Arah)", "Checklist 6 berkas wajib PIP, SK Aktivasi SimPel, dan sinkronisasi 2 arah dengan 28. LAPORAN PIP."],
      wheel: ["Roda Acak Siswa", "Pilih siswa secara acak dan seru untuk kuis, presentasi, atau tanya jawab kelas."],
      timer: ["Timer Kelas", "Penghitung waktu mundur layar penuh untuk ujian, diskusi, maupun ice breaking."],
      groups: ["Pembagi Kelompok", "Bagi daftar siswa kelas menjadi kelompok adil & acak dalam sekali klik."],
      phosphor: ["Galeri Ikon Menu", "Jelajahi ikon navigasi & sesuaikan tampilan dock bar bawah aplikasi."],
      exec: ["Eksekutif & Kesiapan 8 SNP", "Pantau kesehatan data sekolah, duplikat NIS/NIP, bentrok jadwal, serta bukti 8 SNP."],
      otoritas: ["Otoritas, PIN & Pengesahan", "Atur hak akses peran (Admin/Kepsek/Guru/TAS), izin hapus perangkat, PUK darurat, dan pengesahan QR Kepsek."],
      cloud: ["Cloud GAS & AI Gemini", "Hubungkan Google Apps Script, sinkronisasi multi-device, bagikan 9 link undangan resmi & status ekosistem."],
      ortu: ["Portal Siswa & Orang Tua", "Cek status wajah, wajib simpan/update No. WA aktif (+628...), nilai, absensi, izin online, & akses PIP."],
      pengumuman: ["Pengumuman & Audit Log", "Terbitkan agenda/pengumuman (muncul di lonceng & gelembung WA merah berkedip) serta tinjau log aktivitas."],
      mitra: ["Mitra & 10 Alat AI Gratis", "Akses portal resmi pendidikan (SIPINTAR PIP, Dapodik, Info GTK, iPusnas) & 10 Alat AI Gratis 2026 lengkap dengan Petunjuk Fitur."],
      backup: ["Backup AES-256 & Periode", "Cadangkan/pulihkan database JSON terenkripsi AES-256 serta kelola arsip lintas semester/tahun pelajaran."]
    };

    var TATIB_TIPS = {
      dashboard: ["Dashboard TATIB", "Ringkasan 4 KPI dan 4 grafik pelanggaran (per bulan, per kode, per kelas, & per total poin). Klik batang grafik untuk memfilter."],
      siswa: ["Data Siswa TATIB", "Daftar seluruh siswa dengan akumulasi poin pelanggaran/prestasi & tombol aksi cepat catat kasus/cetak surat."],
      input: ["Input Pelanggaran / Prestasi", "Catat pelanggaran baru dari dropdown kategori A/B resmi lengkap dengan poin otomatis dan deskripsi."],
      riwayat: ["Riwayat Pelanggaran", "Cari, filter per kelas/jenis, sunting, hapus, atau cetak ulang rekap seluruh catatan poin siswa."],
      konsekuensi: ["Konsekuensi & Tindak Lanjut", "Daftar siswa yang mencapai ambang batas pembinaan beserta rekomendasi konsekuensi disiplin positif."],
      surat: ["Surat Undangan & Pernyataan", "Buat Surat Undangan Wali Murid (BK 3-TTD / TATIB HP 2-TTD) & Surat Pernyataan Siswa + kirim WA Ortu."],
      laporan: ["Laporan Akhir TATIB", "Cetak laporan resmi lengkap dengan nama Kepala Sekolah, Waka Kesiswaan, & Koordinator TATIB."],
      log: ["Log Aktivitas TATIB", "Jejak audit perubahan data poin, penerbitan surat, dan pembaruan master tata tertib."],
      master: ["Master Data TATIB", "Kelola daftar Penanggung Jawab TATIB (5 PIC), 24 Wali Kelas, pejabat penandatangan, & item poin kustom."]
    };

    var ID_TIPS = {
      topbarCmdBtn: ["Pencarian Cepat", "Cari menu, siswa, guru, atau fitur dalam sekejap tanpa menggulir halaman.", "Ctrl+K"],
      themeToggleBtn: ["Ganti Tema Tampilan", "Beralih antara Mode Gelap yang nyaman di mata dan Mode Terang yang bersih untuk ruang kelas."],
      topbarRoleBadge: ["Portal Peran Aktif", "Menunjukkan peran yang sedang login. Klik untuk berpindah portal (Admin, Kepsek, TAS, Guru, Siswa/Ortu)."],
      topbarNotifBtn: ["Notifikasi Agenda & Pengumuman", "Tampilkan seluruh agenda & pengumuman terbaru. Angka merah berkedip menandakan item belum dibaca."],
      navOverflowBtn: ["Menu Lainnya", "Akses pintasan tambahan seperti Impor Perangkat, Identitas Sekolah, Instal PWA, dan Sakelar Petunjuk Hover."],
      overflowSchoolBtn: ["Atur Identitas Sekolah", "Ubah nama sekolah, NPSN, alamat, kepala sekolah, website resmi, serta unggah logo kop surat."],
      overflowInstallBtn: ["Instal Aplikasi (PWA)", "Pasang SIM Sekolah Pro di layar utama HP atau desktop agar bisa dibuka cepat seperti aplikasi native."],
      overflowThemeBtn: ["Ganti Tema", "Ubah tampilan antara Mode Gelap dan Mode Terang."],
      overflowTooltipBtn: ["Sakelar Petunjuk Hover", "Aktifkan atau matikan kartu petunjuk otomatis saat kursor diarahkan ke menu aplikasi."],
      sidebarCollapseBtn: ["Ciutkan / Lebarkan Sidebar", "Sembunyikan teks label sidebar agar area kerja lebih luas di layar laptop."],
      wsKioskBtn: ["Mode Kiosk Piket", "Buka layar monitor piket kehadiran real-time dengan pembacaan QR & suara TTS."],
      wsSimpleModeBtn: ["Mode Ringkas Harian", "Sederhanakan tab workspace menjadi 4–5 menu inti harian agar fokus & nyaman di layar HP."],
      wsSemesterChecklistBtn: ["Checklist Siap Semester Baru", "Panduan 5 langkah berurutan mengecek kesiapan Identitas, Kaldik Jatim, Minggu Efektif, Jadwal & Cloud GAS."],
      wsPrePrintCheckBtn: ["Validasi Data Pra-Cetak", "Deteksi otomatis data yang masih bolong (No. WA, nilai KKTP, perangkat, atau pengesahan Kepsek) sebelum cetak massal."],
      wsGuideBtn: ["Petunjuk Pemakaian Per Peran", "Baca alur kerja lengkap dan batas akses sesuai peran yang sedang aktif."],
      wsSyncNowBtn: ["Sinkron Sekarang", "Kirim perubahan lokal lalu tarik pembaruan terbaru dari Admin melalui Cloud GAS."],
      wsSyncStatusBtn: ["Status Cloud GAS", "Menunjukkan apakah aplikasi sedang mode Lokal atau terhubung ke Cloud. Klik untuk membuka pengaturan Cloud."],
      wsPeriodSelect: ["Pilih Semester / Tahun Ajaran", "Lihat atau aktifkan arsip lintas waktu (Ganjil/Genap & Tahun Pelajaran lain) tanpa kehilangan data."],
      wsPeriodManageBtn: ["Kelola Periode Arsip", "Buat tahun pelajaran baru, pindah semester aktif, atau kunci arsip periode lampau."],
      btnOpenAllPartners: ["Semua Mitra & AI Gratis 2026", "Buka daftar lengkap tautan resmi Kemendikdasmen + 10 Alat AI Gratis 2026 beserta filter & Petunjuk Fitur."],
      btnOpenTvDisplay: ["Layar Display TV / Proyektor", "Tampilkan ringkasan agenda & pengumuman hari ini dalam mode layar penuh untuk ruang guru/lobi."],
      wsTabPrev: ["Geser Tab ke Kiri", "Tampilkan daftar tab workspace sebelumnya."],
      wsTabNext: ["Geser Tab ke Kanan", "Tampilkan daftar tab workspace berikutnya."],
      wsDraftStatusBadge: ["Bagian Belum Disimpan", "Klik untuk langsung melompat ke formulir/kolom yang masih memiliki perubahan belum disimpan."],
      avatarShowInMitraChk: ["Foto Guru di Sinar Mitra", "Tampilkan atau sembunyikan foto profil & galeri GTK terbang bersama logo resmi pada pita sinar memancar."],
      avatarShowLabelChk: ["Pita Nama Terbang", "Tampilkan label nama kecil di bawah foto guru saat meluncur di atas marquee Mitra."],
      mitraGalleryAddInput: ["Tambah Galeri GTK", "Tambahkan hingga 6 foto guru/pejabat sekolah (Kepsek, Waka, Guru Berprestasi) untuk parade bergantian & sinkron Cloud GAS."]
    };

    var HREF_TIPS = {
      "#workspace-aktif": ["Ruang Kerja Aktif", "Lompat langsung ke panel kerja utama tempat Anda mengolah data sekolah & perangkat ajar."],
      "#portal-akses": ["Pusat 5 Portal Peran", "Pilih portal login sesuai peran: Admin, Kepala Sekolah, TAS/TU, Guru, atau Siswa & Orang Tua."],
      "#semua-menu": ["Katalog 50 Menu", "Jelajahi seluruh 50 fitur sekolah dengan kotak pencarian & filter kategori."],
      "#agenda": ["Kalender & Agenda Sekolah", "Pantau jadwal penting, pengumuman, serta tenggat PIP yang terhubung ke notifikasi WA."],
      "ujian.html": ["Portal Ujian Online CBT", "Buka ruang ujian siswa mandiri/paket CBT di halaman khusus yang ringan & fokus."],
      "cek.html": ["Verifikasi Dokumen QR", "Validasi keaslian rapor, SK, dan surat resmi sekolah menggunakan kode QR atau payload |SAH:."],
      "cloud.html": ["SmartEdu Cloud GAS & AI", "Buka antarmuka khusus sinkronisasi Cloud Google Apps Script & generator AI Gemini."]
    };

    var CAT_TIPS = {
      "Semua": ["Tampilkan Semua Menu", "Menampilkan seluruh katalog menu aktif yang diizinkan untuk peran Anda."]
    };

    var tipEl = null;
    var showTimer = null;
    var hideTimer = null;
    var currentTarget = null;
    var lastShownAt = 0;
    var savedTitle = "";
    var savedTitleEl = null;

    function ensureTipEl() {
      if (tipEl && tipEl.isConnected) return tipEl;
      if (!document || !document.body || !document.createElement) return null;
      tipEl = document.createElement("div");
      tipEl.id = "simMenuHoverTip";
      tipEl.className = "sim-hover-tip";
      tipEl.setAttribute("role", "tooltip");
      tipEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(tipEl);
      return tipEl;
    }

    function restoreNativeTitle() {
      if (savedTitleEl && savedTitle) {
        try { savedTitleEl.setAttribute("title", savedTitle); } catch (e) {}
      }
      savedTitleEl = null;
      savedTitle = "";
    }

    function cleanLabel(str) {
      return String(str || "").replace(/\s+/g, " ").replace(/[↗→‹›×]/g, "").trim();
    }

    function resolveInfo(el) {
      if (!el || !el.getAttribute) return null;
      if (el.id === "simMenuHoverTip") return null;

      // 1. Explicit data-tip attribute
      var customTip = el.getAttribute("data-tip");
      if (customTip) {
        return { title: el.getAttribute("data-tip-title") || cleanLabel(el.textContent) || "Menu", desc: customTip, tag: el.getAttribute("data-tip-tag") || "Petunjuk", hint: el.getAttribute("data-tip-hint") || "" };
      }

      // 2. Known element IDs
      if (el.id && ID_TIPS[el.id]) {
        var idt = ID_TIPS[el.id];
        return { title: idt[0], desc: idt[1], tag: "Aksi Cepat", hint: idt[2] ? ("Pintasan: " + idt[2]) : "" };
      }

      // 3. Sidebar & Workspace main tabs
      var wsKey = el.getAttribute("data-sb-ws") || el.getAttribute("data-ws-id") || el.getAttribute("data-jump-ws");
      if (wsKey && WS_TIPS[wsKey]) {
        var jSub = el.getAttribute("data-jump-sub");
        if (jSub && SUB_TIPS[jSub]) {
          return { title: SUB_TIPS[jSub][0], desc: SUB_TIPS[jSub][1], tag: "Pintasan Menu", hint: "Klik untuk langsung membuka sub-menu ini" };
        }
        return { title: WS_TIPS[wsKey][0], desc: WS_TIPS[wsKey][1], tag: "Workspace", hint: "Klik untuk membuka ruang kerja" };
      }

      // 4. Workspace sub-tabs
      var subKey = el.getAttribute("data-sub");
      if (subKey && SUB_TIPS[subKey] && el.classList && el.classList.contains("ws-subtab")) {
        return { title: SUB_TIPS[subKey][0], desc: SUB_TIPS[subKey][1], tag: "Sub-Menu", hint: "Klik untuk beralih tab" };
      }

      // 5. TATIB 9 tabs
      var tatibKey = el.getAttribute("data-tatib-view");
      if (tatibKey && TATIB_TIPS[tatibKey]) {
        return { title: TATIB_TIPS[tatibKey][0], desc: TATIB_TIPS[tatibKey][1], tag: "TATIB", hint: "Klik untuk membuka panel" };
      }

      // 6. Portal cards
      var portalId = el.getAttribute("data-portal-id");
      if (portalId && typeof PORTALS !== "undefined") {
        var pObj = PORTALS.find(function (p) { return p.id === portalId; });
        if (pObj) {
          return { title: pObj.title, desc: pObj.desc, tag: "Portal Peran", hint: pObj.requiresPin ? "Dilindungi PIN keamanan" : (pObj.studentLogin ? "Login NIS/NISN + Tgl Lahir + No. WA" : "Klik untuk mengaktifkan peran ini") };
        }
      }

      // 7. Menu category tabs
      var catKey = el.getAttribute("data-cat");
      if (catKey && el.classList && el.classList.contains("menu-tab-btn")) {
        var cInf = CAT_TIPS[catKey];
        return { title: cInf ? cInf[0] : ("Kategori: " + catKey), desc: cInf ? cInf[1] : ("Saring katalog menu agar hanya menampilkan kelompok \"" + catKey + "\"."), tag: "Filter", hint: "Klik untuk memfilter menu" };
      }

      // 8. Bottom dock & Drawer items (SimPhosphorGallery)
      if (el.getAttribute("data-ph-more")) {
        return { title: "Semua Menu (Lainnya)", desc: "Buka laci daftar lengkap seluruh menu aplikasi sesuai hak akses peran Anda.", tag: "Dock Bawah", hint: "Klik untuk menampilkan semua menu" };
      }
      if (el.getAttribute("data-ph-dock") || el.classList && el.classList.contains("ph-drawer-item")) {
        var phTitle = cleanLabel(el.getAttribute("title") || el.textContent) || "Menu Navigasi";
        return { title: phTitle, desc: "Akses cepat langsung menuju fitur \"" + phTitle + "\".", tag: el.getAttribute("data-ph-dock") ? "Dock Bawah" : "Menu Laci", hint: "Klik untuk membuka" };
      }

      // 9. Partner marquee pills
      if (el.classList && el.classList.contains("partner-pill")) {
        var pid = el.getAttribute("data-ext-partner-id") || el.getAttribute("data-partner-id");
        var pList = (typeof S.getVisiblePartnerLinks === "function") ? S.getVisiblePartnerLinks() : [];
        var found = pList.find(function (x) { return x.id === pid; });
        if (found) {
          var fCount = (Array.isArray(found.features) && found.features.length) ? found.features.length : 0;
          return {
            title: found.label,
            desc: found.desc || "Tautan mitra resmi.",
            tag: found.category || "Mitra",
            hint: fCount ? ("Klik \"Lihat Semua Mitra\" untuk baca " + fCount + " petunjuk fitur") : (found.isExternal ? "Klik untuk membuka di tab baru" : "Klik untuk membuka modul")
          };
        }
      }

      // 10. Topbar & overflow links by href
      var href = el.getAttribute("href");
      if (href && HREF_TIPS[href]) {
        var ht = HREF_TIPS[href];
        return { title: ht[0], desc: ht[1], tag: "Navigasi", hint: href.charAt(0) === "#" ? "Lompat ke bagian halaman" : "Buka halaman khusus" };
      }

      // 11. Generic fallback for nav buttons that already have a title
      var rawTitle = el.getAttribute("title");
      if (rawTitle && el.closest && el.closest("#appSidebar, .topbar, #wsNavStrip, #simDockNavHost, .ws-subtabs, .tatib-nav-bar")) {
        return { title: cleanLabel(el.textContent) || "Aksi Menu", desc: rawTitle, tag: "Petunjuk", hint: "" };
      }
      return null;
    }

    function positionTip(target, tip) {
      var r = target.getBoundingClientRect();
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 720;
      tip.style.left = "0px";
      tip.style.top = "0px";
      var tw = tip.offsetWidth || 240;
      var th = tip.offsetHeight || 80;
      var gap = 10;

      var left, top;
      var inSidebar = target.closest && target.closest("#appSidebar");
      var inDock = target.closest && target.closest(".ph-dock-fixed, #simDockNavHost");

      if (inSidebar && r.right + gap + tw < vw - 8) {
        left = r.right + gap;
        top = r.top + (r.height / 2) - (th / 2);
      } else if (inDock || r.top > vh - th - 60) {
        left = r.left + (r.width / 2) - (tw / 2);
        top = r.top - th - gap;
        if (top < 8) top = r.bottom + gap;
      } else {
        left = r.left + (r.width / 2) - (tw / 2);
        top = r.bottom + gap;
        if (top + th > vh - 8) top = r.top - th - gap;
      }

      left = Math.max(8, Math.min(vw - tw - 8, left));
      top = Math.max(8, Math.min(vh - th - 8, top));
      tip.style.left = Math.round(left) + "px";
      tip.style.top = Math.round(top) + "px";
    }

    function showTip(target) {
      if (!enabled) return;
      if (window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;
      var info = resolveInfo(target);
      if (!info) return;
      var tip = ensureTipEl();
      if (!tip) return;

      restoreNativeTitle();
      var origTitle = target.getAttribute("title");
      if (origTitle) {
        savedTitleEl = target;
        savedTitle = origTitle;
        target.removeAttribute("title");
      }

      var hintHtml = info.hint
        ? '<div class="sim-hover-tip-hint"><span>' + S.esc(info.hint.indexOf("Ctrl+K") >= 0 ? "Pintasan keyboard" : info.hint) + '</span>' + (info.hint.indexOf("Ctrl+K") >= 0 ? '<kbd>Ctrl+K</kbd>' : '') + '</div>'
        : "";
      tip.innerHTML =
        '<div class="sim-hover-tip-head">' +
          '<span class="sim-hover-tip-title">' + S.esc(info.title) + '</span>' +
          '<span class="sim-hover-tip-tag">' + S.esc(info.tag || "Menu") + '</span>' +
        '</div>' +
        '<p class="sim-hover-tip-desc">' + S.esc(info.desc) + '</p>' +
        hintHtml;

      positionTip(target, tip);
      tip.classList.add("is-visible");
      tip.setAttribute("aria-hidden", "false");
      lastShownAt = Date.now();
    }

    function hideTip(immediate) {
      if (showTimer) { clearTimeout(showTimer); showTimer = null; }
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      var doHide = function () {
        if (tipEl) {
          tipEl.classList.remove("is-visible");
          tipEl.setAttribute("aria-hidden", "true");
        }
        restoreNativeTitle();
        currentTarget = null;
      };
      if (immediate) doHide();
      else hideTimer = setTimeout(doHide, 60);
    }

    var SELECTOR = "[data-tip],[data-sb-ws],[data-ws-id],[data-jump-ws],.ws-subtab,.tatib-nav-btn,.portal-card,.menu-tab-btn,[data-ph-dock],[data-ph-more],.ph-drawer-item,.partner-pill,.topbar-primary-links .nav-link,#navOverflowMenu .overflow-item,#topbarCmdBtn,#themeToggleBtn,#topbarRoleBadge,#topbarNotifBtn,#navOverflowBtn,#sidebarCollapseBtn,#wsKioskBtn,#wsGuideBtn,#wsSyncNowBtn,#wsSyncStatusBtn,#wsPeriodSelect,#wsPeriodManageBtn,#btnOpenAllPartners,#btnOpenTvDisplay,#wsTabPrev,#wsTabNext,#wsDraftStatusBadge,#avatarShowInMitraChk,#avatarShowLabelChk";

    function findTarget(node) {
      if (!node || !node.closest) return null;
      return node.closest(SELECTOR);
    }

    function scheduleShow(target) {
      if (!enabled || !target) return;
      if (currentTarget === target && tipEl && tipEl.classList.contains("is-visible")) return;
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      if (showTimer) { clearTimeout(showTimer); showTimer = null; }
      currentTarget = target;
      var warm = (Date.now() - lastShownAt) < 550;
      showTimer = setTimeout(function () { showTip(target); }, warm ? 40 : 170);
    }

    document.addEventListener("pointerover", function (ev) {
      if (ev.pointerType === "touch") return;
      var t = findTarget(ev.target);
      if (t) scheduleShow(t);
    }, true);
    document.addEventListener("pointerout", function (ev) {
      if (!currentTarget) return;
      var rel = ev.relatedTarget;
      if (rel && currentTarget.contains && currentTarget.contains(rel)) return;
      var nextT = findTarget(rel);
      if (!nextT) hideTip(false);
    }, true);
    document.addEventListener("focusin", function (ev) {
      var t = findTarget(ev.target);
      if (t) scheduleShow(t);
    }, true);
    document.addEventListener("focusout", function () { hideTip(true); }, true);
    document.addEventListener("pointerdown", function () { hideTip(true); }, true);
    document.addEventListener("scroll", function () { hideTip(true); }, true);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") hideTip(true);
    });

    function syncToggleLabel() {
      var btn = document.getElementById("overflowTooltipBtn");
      if (btn) btn.textContent = "Petunjuk Hover Menu: " + (enabled ? "Aktif" : "Nonaktif");
    }
    syncToggleLabel();
    var toggleBtn = document.getElementById("overflowTooltipBtn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        enabled = !enabled;
        try { localStorage.setItem(TIP_STORE_KEY, enabled ? "1" : "0"); } catch (e) {}
        if (!enabled) hideTip(true);
        syncToggleLabel();
        if (typeof showToast === "function") {
          showToast("PETUNJUK MENU", enabled ? "Petunjuk Hover Aktif" : "Petunjuk Hover Dimatikan", enabled ? "Arahkan kursor ke menu mana pun untuk melihat fungsinya." : "Aktifkan kembali kapan saja dari menu Lainnya.");
        }
      });
    }

    global.SimMenuTooltip = {
      isEnabled: function () { return enabled; },
      setEnabled: function (v) {
        enabled = !!v;
        try { localStorage.setItem(TIP_STORE_KEY, enabled ? "1" : "0"); } catch (e) {}
        if (!enabled) hideTip(true);
        syncToggleLabel();
      },
      hide: function () { hideTip(true); },
      resolveInfo: resolveInfo
    };
  })();

  if (bootHash.indexOf("#ws=") === 0) {
    var qs = new URLSearchParams(bootHash.slice(1));
    openWorkspace(qs.get("ws") || "rpp", qs.get("sub") || null, false);
  } else if (bootInviteNav && bootInviteNav.ws) {
    openWorkspace(bootInviteNav.ws, bootInviteNav.sub || null, true);
  } else {
    renderWorkspace();
    syncNavigationUi({ anchor: "#beranda", iconCls: "ph-house" });
  }

  (function syncDynamicSiAdminLinks() {
    function refreshLinks() {
      var targetUrl = (global.UnifiedBridge && typeof global.UnifiedBridge.getSiAdminAutoConnectUrl === "function")
        ? global.UnifiedBridge.getSiAdminAutoConnectUrl()
        : "https://siadmin-bi-smp.vercel.app/";
      document.querySelectorAll('a[href^="https://siadmin-bi-smp.vercel.app"]').forEach(function (a) {
        a.href = targetUrl;
      });
      var gPill = document.getElementById("topbarGasPill");
      var gDot = document.getElementById("topbarGasDot");
      var gLbl = document.getElementById("topbarGasLabel");
      if (gPill && gDot && gLbl) {
        var hasGas = false;
        try { hasGas = Boolean((localStorage.getItem("se26_gas_url") || "").trim()); } catch (e) {}
        gDot.style.background = hasGas ? "#10b981" : "#94a3b8";
        gLbl.textContent = hasGas ? "GAS Aktif" : "Lokal";
        gPill.style.color = hasGas ? "#059669" : "var(--text-muted)";
        gPill.style.borderColor = hasGas ? "rgba(16,185,129,0.45)" : "rgba(148,163,184,0.38)";
      }
    }
    var gBtn = document.getElementById("topbarGasPill");
    if (gBtn) gBtn.addEventListener("click", function () { openWorkspace("governance", "cloud", true); });
    refreshLinks();
    document.addEventListener("sim:external-sync", refreshLinks);
    window.addEventListener("storage", refreshLinks);
  })();

  (function initUniversalVoiceDictation() {
    var MIC_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';

    function startVoiceOnField(btn, targetInput) {
      if (!targetInput || !btn) return;
      if (btn._activeRec) {
        try { btn._activeRec.stop(); } catch (e) {}
        return;
      }
      var SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SpeechRec) {
        if (typeof showToast === "function") showToast("DIKTE SUARA", "Browser belum mendukung dikte suara", "Gunakan Chrome, Edge, atau Safari versi terbaru.", "INFO");
        return;
      }
      var rec = new SpeechRec();
      rec.lang = "id-ID";
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      btn._activeRec = rec;
      var origHtml = btn.innerHTML;
      var baseVal = String(targetInput.value || "").trim();
      var finalCaptured = "";
      btn.classList.add("is-listening");
      btn.innerHTML = MIC_SVG + "<span>Mendengarkan...</span>";

      rec.onresult = function (ev) {
        var interim = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var tr = (ev.results[i][0] && ev.results[i][0].transcript) || "";
          if (ev.results[i].isFinal) {
            finalCaptured = (finalCaptured ? (finalCaptured + " ") : "") + tr.trim();
          } else {
            interim += tr;
          }
        }
        var combinedSpoken = [finalCaptured, interim.trim()].filter(Boolean).join(" ").trim();
        if (combinedSpoken) {
          targetInput.value = baseVal ? (baseVal + " " + combinedSpoken) : combinedSpoken;
          try {
            targetInput.dispatchEvent(new Event("input", { bubbles: true }));
            targetInput.dispatchEvent(new Event("change", { bubbles: true }));
          } catch (e) {}
        }
      };
      rec.onerror = function (ev) {
        if (ev && ev.error === "aborted") return;
        if (typeof showToast === "function") showToast("DIKTE SUARA", "Mikrofon tidak menangkap suara", "Pastikan izin mikrofon diizinkan di browser.", "WARN");
      };
      rec.onend = function () {
        btn._activeRec = null;
        btn.classList.remove("is-listening");
        btn.innerHTML = origHtml;
        if (finalCaptured && typeof showToast === "function") {
          showToast("DIKTE SUARA", "Teks berhasil didiktekan", "Hasil suara Bahasa Indonesia ditambahkan.", "OK");
        }
      };
      try { rec.start(); } catch (e) {
        btn._activeRec = null;
        btn.classList.remove("is-listening");
        btn.innerHTML = origHtml;
      }
    }

    function isEligibleInput(el) {
      if (!el || el.disabled || el.readOnly) return false;
      if (el.dataset && el.dataset.voiceAttached === "1") return false;
      if (el.closest && el.closest(".skip-voice, .auth-overlay")) return false;
      var tag = el.tagName;
      if (tag === "TEXTAREA") return true;
      if (tag !== "INPUT") return false;
      var tp = String(el.type || "text").toLowerCase();
      if (["text", "search"].indexOf(tp) < 0) return false;
      var nm = (String(el.id || "") + " " + String(el.name || "") + " " + String(el.placeholder || "")).toLowerCase();
      if (/\b(pin|token|password|sandi|nis|nisn|nip|npsn|url|http|gas|synckey|json)\b/.test(nm)) return false;
      if (/menuSearchInput|cmdInput/i.test(el.id || "")) return true;
      return nm.length > 0 && !/tanggal|jam|waktu|kode|nomor|wa|telepon|hp|email/i.test(nm);
    }

    function enhanceVoiceFields(scopeRoot) {
      var root = scopeRoot || document;
      root.querySelectorAll("[data-voice-target]").forEach(function (btn) {
        if (btn.dataset.voiceBound === "1") return;
        btn.dataset.voiceBound = "1";
        if (!btn.querySelector("svg")) btn.innerHTML = MIC_SVG + "<span>" + btn.textContent + "</span>";
        var sel = btn.getAttribute("data-voice-target");
        var target = sel ? (root.querySelector(sel) || document.querySelector(sel)) : null;
        if (target) {
          target.dataset.voiceAttached = "1";
          btn.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            startVoiceOnField(btn, target);
          });
        }
      });

      root.querySelectorAll("textarea, input[type='text'], input[type='search']").forEach(function (el) {
        if (!isEligibleInput(el)) return;
        el.dataset.voiceAttached = "1";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sim-voice-btn";
        btn.title = "Dikte Suara Bahasa Indonesia (id-ID)";
        btn.innerHTML = MIC_SVG + "<span>Dikte Suara</span>";
        btn.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          startVoiceOnField(btn, el);
        });

        var grp = el.closest(".field-group");
        var lbl = grp ? grp.querySelector(":scope > label.field-label, :scope > .field-label") : null;
        if (lbl && !grp.querySelector(".sim-voice-btn")) {
          var row = document.createElement("div");
          row.className = "sim-voice-label-row";
          lbl.style.marginBottom = "0";
          lbl.parentNode.insertBefore(row, lbl);
          row.appendChild(lbl);
          row.appendChild(btn);
        } else if (el.parentNode && el.parentNode.classList && !el.parentNode.querySelector(".sim-voice-btn")) {
          var wrap = document.createElement("div");
          wrap.style.cssText = "display:flex;justify-content:flex-end;margin:3px 0 2px;";
          wrap.appendChild(btn);
          el.parentNode.insertBefore(wrap, el);
        }
      });
    }

    enhanceVoiceFields(document);
    var rafPending = false;
    var obs = new MutationObserver(function () {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(function () {
        rafPending = false;
        enhanceVoiceFields(document);
      });
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });

    global.SimVoiceDictation = {
      start: startVoiceOnField,
      enhance: enhanceVoiceFields
    };
  })();
})(window);
