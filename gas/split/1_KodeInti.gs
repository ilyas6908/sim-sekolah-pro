/**
 * ============================================================================
 *  SMARTEDU ENTERPRISE  —  code.gs  (Backend / Controller)
 *  Administrasi Guru Harian • AI Generator Soal TKA/HOTS • Export Google Form
 *  CBT & Pengawasan Real-Time • Analisis Psikometri • Remedial & Pengayaan
 *
 *  Sinkron dengan : setup.gs  (skema 18 tabel, seed data, inisialisasi)
 *                   index.html (antarmuka SPA, memanggil api(token, aksi, data))
 *  Semua pemanggilan dari klien melalui SATU pintu: api(token, action, payload)
 * ============================================================================
 */

var TZ_ = 'Asia/Jakarta';
var MEMO_ = {};       // cache tabel selama satu eksekusi
var SS_ = null;       // handle spreadsheet selama satu eksekusi
var CUR_REQ_ = null;  // konteks periode aktif/arsip per permintaan API

var ARCHIVE_WRITE_ACTIONS_ = {
  crudSave: 1, crudDelete: 1, schoolSave: 1, usersImport: 1, classesImport: 1, studentsImport: 1, studentsCreds: 1,
  journalSave: 1, journalDelete: 1, uploadFile: 1,
  bankSave: 1, bankBatchSave: 1, bankDelete: 1, bankDuplicate: 1,
  gradeSave: 1, gradeFromExam: 1, homeroomAssign: 1, notifBuild: 1, notifSend: 1, raporSave: 1,
  scheduleSave: 1, scheduleDelete: 1, slotsSave: 1, scheduleCopy: 1,
  aiAutofill: 1, docVersionRestore: 1, paketStart: 1, paketModulSave: 1, paketFinish: 1, cpSave: 1, docSave: 1, docDelete: 1, aiAtp: 1, aiModul: 1,
  calendarSeed: 1, pkgFromSet: 1, backupRestore: 1, backupDelete: 1, backupRestorePrepare: 1, backupRestoreBatch: 1,
  setRename: 1, importForm: 1, importDoc: 1, aiPlan: 1, aiBlock: 1,
  pkgSave: 1, pkgDelete: 1, pkgPick: 1, pkgStatus: 1,
  examStart: 1, examSync: 1, examSubmit: 1, proctorAction: 1, essayScore: 1, analysisSave: 1, remedialBuild: 1, remedialStatus: 1, remedialSave: 1, remedialPackage: 1,
  ljkSync: 1, ljkSavePhoto: 1, ljkDeletePhoto: 1, ljkPushToGrades: 1, ljkSetPin: 1, ljkCopyKeys: 1,
  mailSave: 1, mailDelete: 1, mailConfigSave: 1, dispSave: 1, dispDelete: 1,
  simSnapshotSave: 1, simSyncMasterSheets: 1,
  settingsSave: 1
};

/* ------------------------------------------------------------------ */
/*  1. ENTRY POINT                                                     */
/* ------------------------------------------------------------------ */
function doGet(e) {
  if (!PropertiesService.getScriptProperties().getProperty('SS_ID')) {
    return HtmlService.createHtmlOutput(
      '<div style="font-family:system-ui,sans-serif;padding:32px;max-width:560px;margin:24px auto;border:1px solid #e2e8f0;border-radius:16px">' +
      '<h2 style="margin-top:0;color:#0f172a">Database Belum Disiapkan</h2>' +
      '<p style="color:#475569">Buka editor Apps Script, pilih fungsi <b>setupDatabase</b> pada file <code>setup.gs</code>, lalu klik <b>Run</b>.</p></div>'
    ).setTitle('26. SmartEdu One');
  }
  var out;
  try {
    out = HtmlService.createHtmlOutputFromFile('index');
  } catch (noHtmlErr) {
    var sch = {};
    try { sch = dbAll_('school_profiles')[0] || {}; } catch (x) {}
    return HtmlService.createHtmlOutput(
      '<div style="font-family:system-ui,sans-serif;padding:32px;max-width:600px;margin:32px auto;border:1px solid #cbd5e1;border-radius:16px;background:#ffffff">' +
      '<span style="display:inline-block;padding:4px 10px;border-radius:99px;background:#dcfce7;color:#166534;font-size:12px;font-weight:700">API GATEWAY AKTIF</span>' +
      '<h2 style="margin:12px 0 6px;color:#0f172a">26. SmartEdu One — Platform Sekolah &amp; Evaluasi Terpadu</h2>' +
      '<p style="color:#475569;margin:0 0 12px">' + (sch.school_name || 'SMP Negeri 1 Gondang') + ' — Backend Google Apps Script siap menerima koneksi PWA (Android, iOS, Tablet, Desktop).</p>' +
      '<p style="color:#64748b;font-size:13px;margin:0">Salin URL halaman ini (akhiran <code>/exec</code>) dan tempel ke menu <b>Pengaturan Cloud / GAS</b> pada aplikasi PWA Anda.</p></div>'
    ).setTitle('26. SmartEdu One — API Aktif');
  }
  if (e && e.parameter && String(e.parameter.mode).toLowerCase() === 'siswa') {
    var html = out.getContent().replace("var APP_MODE = 'staff';", function () { return "var APP_MODE = 'siswa';"; });
    var qu = String(e.parameter.u || '').slice(0, 60), qp = String(e.parameter.p || '').slice(0, 60);
    if (qu && qp) {
      var js = JSON.stringify({ u: qu, p: qp }).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
      html = html.replace("var APP_PREFILL = null;", function () { return 'var APP_PREFILL = ' + js + ';'; });
    }
    out.setContent(html);
  }
  return out
    .setTitle('26. SmartEdu One')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Endpoint HTTP POST untuk aplikasi PWA Multi-Device (GitHub Pages / Cloudflare / Netlify). */
function doPost(e) {
  var res;
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var q = JSON.parse(raw);
    var act = q.action || q.aksi;
    var tok = q.token || null;
    var pay = q.payload !== undefined ? q.payload : q;
    res = api(tok, act, pay);
  } catch (err) {
    res = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

/** Satu-satunya fungsi yang dipanggil klien (google.script.run.api). */
function api(token, action, payload) {
  MEMO_ = {};
  CUR_REQ_ = null;
  try {
    var route = routes_()[action];
    if (!route) throw new Error('Aksi tidak dikenal: ' + action);
    var ctx = null;
    if (route[0]) {
      ctx = getSession_(token);
      if (!ctx) return { ok: false, code: 'AUTH', error: 'Sesi berakhir. Silakan login kembali.' };
      if (route[0].indexOf(ctx.role) < 0) throw new Error('Akses ditolak untuk peran ' + ctx.role + '.');
      CacheService.getScriptCache().put('S:' + token, JSON.stringify(ctx), 21600); // perpanjang sesi
    }
    CUR_UID_ = ctx ? (ctx.uid || ctx.sid || '') : '';
    var pObj = payload || {};
    var skipPer = { publicInfo: 1, login: 1, studentLogin: 1, ljkPinUsers: 1, ljkPinLogin: 1, simSyncStatus: 1, simSnapshotGet: 1, simSyncKeyInfo: 1, simSyncRotateKey: 1, simUpdateContactProfile: 1, simSignDocumentQr: 1, simVerifyDocumentQr: 1 };
    var per = skipPer[action] ? null : initReqPeriod_(action, pObj);
    if (per && per.is_archive && ARCHIVE_WRITE_ACTIONS_[action]) {
      throw new Error('Mode Arsip (Hanya Baca): Sedang membuka ' + per.semester + ' ' + per.academic_year + '. Kembali ke periode aktif (' + per.school_sem + ' ' + per.school_ay + ') untuk mengubah atau menyimpan data.');
    }
    var data = route[1](pObj, ctx, token);
    return { ok: true, data: JSON.parse(JSON.stringify(data === undefined ? null : data)) };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  } finally {
    CUR_REQ_ = null;
    MEMO_ = {};
  }
}

function routes_() {
  var AG = ['ADMIN', 'GURU'], A = ['ADMIN'], S = ['SISWA'], ALL = ['ADMIN', 'GURU', 'SISWA', 'KEPSEK', 'TAS'], KS = ['KEPSEK'];
  var AGS = AG.concat(KS), AS = A.concat(KS), AGT = AG.concat(['TAS']), AT = ['ADMIN', 'TAS'], ATS = ['ADMIN', 'TAS', 'KEPSEK'], ALLS = ['ADMIN', 'GURU', 'KEPSEK', 'TAS'];
  return {
    publicInfo: [null, publicInfo_], login: [null, login_], studentLogin: [null, studentLogin_],
    logout: [ALL, logout_], bootstrap: [ALL, bootstrap_], changePassword: [ALLS, changePassword_],
    periodList: [ALL, periodList_], periodSwitch: [A, periodSwitch_],
    dashboard: [ALLS, dashboard_],
    crudList: [ALLS, crudList_], crudSave: [AG, crudSave_], crudDelete: [AG, crudDelete_],
    schoolSave: [A, schoolSave_], usersImport: [A, usersImport_], classesImport: [A, classesImport_], studentsImport: [A, studentsImport_], studentsCreds: [A, studentsCreds_],
    journalList: [AGS, journalList_], journalGet: [AGS, journalGet_], journalSave: [AG, journalSave_],
    journalDelete: [AG, journalDelete_], reportMonthly: [AGS, reportMonthly_], uploadFile: [AG, uploadFile_], driveImage: [AGS, driveImage_],
    bankList: [AGS, bankList_], bankSave: [AG, bankSave_], bankBatchSave: [AG, bankBatchSave_],
    bankDelete: [AG, bankDelete_], bankDuplicate: [AG, bankDuplicate_], stimulusList: [AGS, stimulusList_],
    presenceMonthly: [ALLS, presenceMonthly_], gradeSheet: [AGS, gradeSheet_], gradeSave: [AG, gradeSave_], gradeFromExam: [AG, gradeFromExam_],
    monthlyReport: [ALLS, monthlyReport_], legerGet: [AGS, legerGet_], pemantauan: [AS, pemantauan_], teachersDirectory: [ALLS, teachersDirectory_], homeroomsDirectory: [ALLS, homeroomsDirectory_], homeroomAssign: [A, homeroomAssign_], notifBuild: [A, notifBuild_], notifList: [A, notifList_], notifSend: [A, notifSend_], raporGet: [AGS, raporGet_], raporSave: [AG, raporSave_],
    scheduleGet: [ALLS, scheduleGet_], scheduleSave: [A, scheduleSave_], scheduleDelete: [A, scheduleDelete_], slotsSave: [A, slotsSave_], scheduleCopy: [A, scheduleCopy_],
    aiAutofill: [AG, aiAutofill_], docVersions: [AGS, docVersions_], docVersionRestore: [AG, docVersionRestore_], paketStart: [AG, paketStart_], paketModulSave: [AG, paketModulSave_], paketLatest: [AG, paketLatest_], paketGet: [AG, paketGet_], paketFinish: [AG, paketFinish_], cpGet: [AGS, cpGet_], cpSave: [AG, cpSave_], aiUsage: [AG, aiUsage_], docList: [AGS, docList_], docGet: [AGS, docGet_], docSave: [AG, docSave_], docDelete: [AG, docDelete_], aiAtp: [AG, aiAtp_], aiModul: [AG, aiModul_], planSchedule: [AG, planSchedule_],
    calendarSeed: [A, calendarSeed_], pkgFromSet: [AG, pkgFromSet_], backupStatus: [A, backupStatus_], backupRun: [A, backupRun_], backupTrigger: [A, backupTrigger_], backupRestore: [A, backupRestore_], backupDelete: [A, backupDelete_],
    backupExportMeta: [A, backupExportMeta_], backupExportBatch: [A, backupExportBatch_], backupRestorePrepare: [A, backupRestorePrepare_], backupRestoreBatch: [A, backupRestoreBatch_],
    appLinks: [AGS, appLinks_], setList: [AGS, setList_], setRename: [AG, setRename_], importForm: [AG, importForm_], importDoc: [AG, importDoc_], templateDoc: [AG, templateDoc_],
    aiPlan: [AG, aiPlan_], aiBlock: [AG, aiBlock_],
    pkgList: [AGS, pkgList_], pkgGet: [AGS, pkgGet_], pkgSave: [AG, pkgSave_], pkgDelete: [AG, pkgDelete_],
    pkgPick: [AG, pkgPick_], pkgToken: [AGS, pkgToken_], pkgStatus: [AG, pkgStatus_],
    docExport: [AGS, docExport_], formExport: [AG, formExport_],
    studentExams: [S, studentExams_], examStart: [S, examStart_], examSync: [S, examSync_], examSubmit: [S, examSubmit_],
    monitor: [AGS, monitor_], proctorAction: [AG, proctorAction_],
    essayList: [AGS, essayList_], essayScore: [AG, essayScore_],
    analysis: [AGS, analysis_], analysisSave: [AG, analysisSave_],
    remedialBuild: [AG, remedialBuild_], remedialList: [AGS, remedialList_],
    remedialStatus: [AG, remedialStatus_], remedialSave: [AG, remedialSave_], remedialPackage: [AG, remedialPackage_],
    ljkPull: [AG, ljkPull_], ljkSync: [AG, ljkSync_], ljkCopyKeys: [AG, ljkCopyKeys_],
    ljkSavePhoto: [AG, ljkSavePhoto_], ljkGetPhoto: [AGS, ljkGetPhoto_], ljkDeletePhoto: [AG, ljkDeletePhoto_],
    ljkPushToGrades: [AG, ljkPushToGrades_], ljkListScores: [AG, ljkListScores_],
    ljkPinUsers: [null, ljkPinUsers_], ljkPinLogin: [null, ljkPinLogin_], ljkSetPin: [AG, ljkSetPin_],
    ljkKepsekRekap: [AGS, ljkKepsekRekap_],
    simSyncStatus: [null, simSyncStatus_],
    simSyncKeyInfo: [A, simSyncKeyInfo_],
    simSyncRotateKey: [A, simSyncRotateKey_],
    simSyncMasterSheets: [A, simSyncMasterSheets_],
    simSnapshotGet: [null, simSnapshotGet_], simSnapshotSave: [AGT, simSnapshotSave_],
    simUpdateContactProfile: [null, simUpdateContactProfile_],
    simSignDocumentQr: [AGT, simSignDocumentQr_],
    simVerifyDocumentQr: [null, simVerifyDocumentQr_],
    mailList: [ALLS, mailList_], mailNextNumber: [AT, mailNextNumber_], mailSave: [AT, mailSave_], mailDelete: [AT, mailDelete_], mailConfigSave: [AT, mailConfigSave_],
    dispList: [ALLS, dispList_], dispSave: [ATS, dispSave_], dispDelete: [AT, dispDelete_],
    settingsGet: [AGS, settingsGet_], settingsSave: [A, settingsSave_], logsList: [A, logsList_]
  };
}

/* ------------------------------------------------------------------ */
/*  2. LAPISAN DATABASE (Google Sheets sebagai tabel relasional)       */
/* ------------------------------------------------------------------ */
function ss_() {
  if (!SS_) {
    var id = PropertiesService.getScriptProperties().getProperty('SS_ID');
    if (!id) throw new Error('Database belum disiapkan. Jalankan setupDatabase() di setup.gs.');
    SS_ = SpreadsheetApp.openById(id);
  }
  return SS_;
}

function tbl_(name) {
  if (MEMO_[name]) return MEMO_[name];
  var spec = getSchema_()[name];
  if (!spec) throw new Error('Tabel tidak dikenal: ' + name);
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" tidak ada. Jalankan ulang setupDatabase().');
  var lastRow = Math.max(sh.getLastRow(), 1), lastCol = Math.max(sh.getLastColumn(), 1);
  var data = sh.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = data[0].map(String);
  var types = {};
  ['num', 'bool', 'json'].forEach(function (k) {
    (spec[k] || '').split(',').forEach(function (c) { if (c) types[c] = k.charAt(0) === 'n' ? 'n' : (k === 'bool' ? 'b' : 'j'); });
  });
  var t = { sh: sh, headers: headers, types: types, rows: [], idx: {}, pk: headers[0], last: lastRow };
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (row[0] === '' || row[0] === null) continue;
    var o = { _r: i + 1 };
    for (var c = 0; c < headers.length; c++) o[headers[c]] = castIn_(types[headers[c]], row[c]);
    t.rows.push(o); t.idx[o[t.pk]] = o;
  }
  MEMO_[name] = t;
  return t;
}

function castIn_(ty, v) {
  if (v instanceof Date) v = v.toISOString();
  if (ty === 'n') return (v === '' || v === null) ? null : Number(v);
  if (ty === 'b') return v === true || v === 'TRUE' || v === 'true' || v === 1 || v === '1';
  if (ty === 'j') {
    if (v === '' || v === null) return null;
    if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return v; } }
    return v;
  }
  return v === null || v === undefined ? '' : String(v);
}
function castOut_(ty, v) {
  if (v === undefined || v === null) return '';
  if (ty === 'j') return clip_(JSON.stringify(v));
  if (ty === 'b') return v ? 'TRUE' : 'FALSE';
  if (ty === 'n') return v === '' ? '' : Number(v);
  return clip_(String(v));
}
function clip_(s) { return s.length > 49000 ? s.slice(0, 49000) : s; }
function rowOut_(t, o) { return t.headers.map(function (h) { return castOut_(t.types[h], o[h]); }); }

function uid_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
function now_() { return new Date().toISOString(); }
function today_() { return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd'); }
function month_() { return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM'); }

function dbAll_(n) { return tbl_(n).rows; }
function dbGet_(n, id) { return tbl_(n).idx[id] || null; }
function dbWhere_(n, fn) { return tbl_(n).rows.filter(fn); }
function mapBy_(n) { return tbl_(n).idx; }
function pub_(o) { if (!o) return o; var c = {}; for (var k in o) if (k !== '_r') c[k] = o[k]; return c; }
function pubAll_(a) { return a.map(pub_); }

function dbInsertMany_(name, objs) {
  var t = tbl_(name);
  if (!objs.length) return [];
  var values = [];
  objs.forEach(function (o) {
    if (!o[t.pk]) o[t.pk] = uid_();
    if (t.headers.indexOf('created_at') >= 0 && !o.created_at) o.created_at = now_();
    values.push(rowOut_(t, o));
  });
  var start = t.last + 1, need = start + values.length - 1;
  if (need > t.sh.getMaxRows()) t.sh.insertRowsAfter(t.sh.getMaxRows(), need - t.sh.getMaxRows() + 200);
  var rng = t.sh.getRange(start, 1, values.length, t.headers.length);
  rng.setNumberFormat('@'); rng.setValues(values);
  t.last = need;
  objs.forEach(function (o, i) { o._r = start + i; t.rows.push(o); t.idx[o[t.pk]] = o; });
  return objs;
}
function dbInsert_(name, obj) { return dbInsertMany_(name, [obj])[0]; }

function dbUpdate_(name, id, patch) {
  var t = tbl_(name), o = t.idx[id];
  if (!o) throw new Error('Data tidak ditemukan (' + name + ').');
  for (var k in patch) if (k !== t.pk && t.headers.indexOf(k) >= 0) o[k] = patch[k];
  t.sh.getRange(o._r, 1, 1, t.headers.length).setValues([rowOut_(t, o)]);
  return o;
}
function dbDeleteWhere_(name, fn) {
  var t = tbl_(name);
  var rows = t.rows.filter(fn).map(function (o) { return o._r; }).sort(function (a, b) { return b - a; });
  rows.forEach(function (r) { t.sh.deleteRow(r); });
  delete MEMO_[name];
  return rows.length;
}
function dbDelete_(name, id) { return dbDeleteWhere_(name, function (o) { return o[tbl_(name).pk] === id; }); }

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function log_(ctx, action, detail) {
  try {
    dbInsert_('activity_logs', { id: uid_(), time: now_(), user_id: ctx ? (ctx.uid || ctx.sid || '') : '', user_name: ctx ? ctx.name : '', action: action, detail: String(detail || '').slice(0, 500) });
  } catch (e) {}
}
function getSetting_(key, def) {
  var o = dbWhere_('settings', function (s) { return s.key === key; })[0];
  return o && o.value !== '' ? o.value : def;
}
function setSetting_(key, value) {
  var o = dbWhere_('settings', function (s) { return s.key === key; })[0];
  if (o) dbUpdate_('settings', key, { value: String(value) }); else dbInsert_('settings', { key: key, value: String(value) });
}
function words_(s) { return String(s || '').trim().split(/\s+/).filter(function (w) { return w; }).length; }
function round_(v, d) { var m = Math.pow(10, d || 2); return Math.round(v * m) / m; }
function mean_(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
function sd_(a) { if (!a.length) return 0; var m = mean_(a); return Math.sqrt(mean_(a.map(function (x) { return (x - m) * (x - m); }))); }
function csvHas_(csv, id) { if (!csv) return true; return String(csv).split(',').map(function (s) { return s.trim(); }).indexOf(id) >= 0; }
function isAdmin_(ctx) { return !!(ctx && ctx.role === 'ADMIN'); }
function isSupervisor_(ctx) { return !!(ctx && (ctx.role === 'ADMIN' || ctx.role === 'KEPSEK')); }
function requireNotKepsek_(ctx, msg) {
  if (ctx && ctx.role === 'KEPSEK') throw new Error(msg || 'Akun Kepala Sekolah bersifat hanya baca (supervisi).');
}
function requireOwnerOrAdmin_(ownerId, ctx, msg) {
  requireNotKepsek_(ctx);
  if (!ctx || (!isAdmin_(ctx) && ownerId !== ctx.uid)) throw new Error(msg || 'Akses ditolak: dokumen ini milik guru lain.');
}
function canReadOwned_(ownerId, ctx) { return isSupervisor_(ctx) || (!!ctx && ownerId === ctx.uid); }
function scopeTeacher_(p, ctx) {
  if (isSupervisor_(ctx)) return String((p && p.teacher_id) || '').trim();
  return ctx ? ctx.uid : '';
}
function ensureCol_(tblName, colName) {
  if (tbl_(tblName).headers.indexOf(colName) < 0) {
    ensureSheet_(ss_(), tblName, getSchema_()[tblName].cols.split(','));
    delete MEMO_[tblName];
  }
}
function ensureUserAssignedCol_() { ensureCol_('users', 'assigned_classes'); }
function ensureClassHomeroomCol_() { ensureCol_('classes', 'homeroom_teacher_id'); }
function normYear_(v) { return String(v || '').trim(); }
function normSem_(v) {
  var s = String(v || '').trim().toLowerCase();
  if (!s) return '';
  if (s === '2' || s === 'genap' || s.indexOf('genap') >= 0) return 'Genap';
  if (s === '1' || s === 'ganjil' || s.indexOf('ganjil') >= 0) return 'Ganjil';
  return String(v || '').trim();
}
function sameYear_(a, b) { return normYear_(a) === normYear_(b); }
function samePeriod_(ay1, sem1, ay2, sem2) {
  return normYear_(ay1) === normYear_(ay2) && (normSem_(sem1) || 'Ganjil') === (normSem_(sem2) || 'Ganjil');
}
function schoolPeriod_() {
  if (MEMO_.__schPer) return MEMO_.__schPer;
  var s = dbAll_('school_profiles')[0] || {};
  var ay = normYear_(s.academic_year), sem = normSem_(s.semester);
  if ((!ay || !sem) && ss_().getSheetByName('academic_periods')) {
    var act = dbWhere_('academic_periods', function (p) { return !!p.is_active; })[0];
    if (act) { if (!ay) ay = normYear_(act.academic_year); if (!sem) sem = normSem_(act.semester); }
  }
  MEMO_.__schPer = { academic_year: ay || '2026/2027', semester: sem || 'Ganjil' };
  return MEMO_.__schPer;
}
function ensurePeriodTable_() {
  var ss = ss_();
  if (!ss.getSheetByName('academic_periods')) {
    ensureSheet_(ss, 'academic_periods', getSchema_().academic_periods.cols.split(','));
    delete MEMO_.academic_periods;
  }
  if (!dbAll_('academic_periods').length) {
    var sch = schoolPeriod_();
    dbInsert_('academic_periods', {
      academic_year: sch.academic_year, semester: sch.semester, is_active: true,
      opened_at: now_(), closed_at: '', note: 'Periode awal'
    });
  }
}
function ensurePeriodCols_() {
  ensurePeriodTable_();
  ['classes', 'students', 'teaching_journals', 'exam_packages', 'grade_sheets', 'rapor_notes', 'schedule_entries', 'teaching_docs', 'paket_jobs']
    .forEach(function (t) { if (ss_().getSheetByName(t)) ensureCol_(t, 'academic_year'); });
  ['teaching_journals', 'exam_packages', 'grade_sheets', 'rapor_notes', 'schedule_entries', 'teaching_docs', 'paket_jobs']
    .forEach(function (t) { if (ss_().getSheetByName(t)) ensureCol_(t, 'semester'); });
}
function allPeriods_() {
  if (MEMO_.__periods) return MEMO_.__periods;
  try { ensurePeriodTable_(); } catch (e) {}
  var sch = schoolPeriod_(), map = {};
  function put(ay, sem, isAct, row) {
    ay = normYear_(ay); sem = normSem_(sem) || 'Ganjil';
    if (!ay) return;
    var k = ay + '|' + sem;
    if (!map[k]) map[k] = { id: (row && row.id) || '', academic_year: ay, semester: sem, is_active: !!isAct, opened_at: (row && row.opened_at) || '', closed_at: (row && row.closed_at) || '', note: (row && row.note) || '' };
    else if (isAct) map[k].is_active = true;
  }
  if (ss_().getSheetByName('academic_periods')) {
    dbAll_('academic_periods').forEach(function (r) { put(r.academic_year, r.semester, samePeriod_(r.academic_year, r.semester, sch.academic_year, sch.semester), r); });
  }
  put(sch.academic_year, sch.semester, true, null);
  ['teaching_journals', 'grade_sheets', 'schedule_entries', 'exam_packages', 'teaching_docs'].forEach(function (tn) {
    try {
      var t = tbl_(tn);
      if (t.headers.indexOf('academic_year') < 0) return;
      t.rows.forEach(function (r) {
        var ay = normYear_(r.academic_year), sem = normSem_(r.semester);
        if (ay && sem) put(ay, sem, samePeriod_(ay, sem, sch.academic_year, sch.semester), null);
      });
    } catch (e) {}
  });
  try {
    dbAll_('classes').forEach(function (c) {
      var ay = normYear_(c.academic_year);
      if (ay && !map[ay + '|Ganjil'] && !map[ay + '|Genap']) put(ay, 'Ganjil', samePeriod_(ay, 'Ganjil', sch.academic_year, sch.semester), null);
    });
  } catch (e) {}
  var list = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
    var c = a.academic_year.localeCompare(b.academic_year);
    if (c !== 0) return c;
    return (a.semester === 'Ganjil' ? 0 : 1) - (b.semester === 'Ganjil' ? 0 : 1);
  });
  MEMO_.__periods = list;
  return list;
}
function initReqPeriod_(action, p) {
  var sch = schoolPeriod_();
  var ay = normYear_(p && (p._ay !== undefined ? p._ay : ((action === 'bootstrap' || action === 'dashboard' || action === 'periodList') ? p.academic_year : '')));
  var rawSem = (p && (p._sem !== undefined ? p._sem : ((action === 'bootstrap' || action === 'dashboard' || action === 'periodList') ? p.semester : '')));
  var sem = normSem_(rawSem) || sch.semester;
  if (!ay) ay = sch.academic_year;
  var periods = allPeriods_();
  var base = periods[0] || sch;
  var isArch = !samePeriod_(ay, sem, sch.academic_year, sch.semester);
  CUR_REQ_ = {
    action: action || '', academic_year: ay, semester: sem,
    school_ay: sch.academic_year, school_sem: sch.semester,
    is_archive: isArch,
    is_baseline: samePeriod_(ay, sem, base.academic_year, base.semester),
    is_baseline_year: sameYear_(ay, base.academic_year),
    periods: periods
  };
  return CUR_REQ_;
}
function reqPeriod_(p) { return CUR_REQ_ || initReqPeriod_('', p || {}); }
function matchYear_(rowAy, targetAy) {
  var r = normYear_(rowAy), t = normYear_(targetAy);
  if (r) return r === t;
  var per = reqPeriod_(), base = (per.periods && per.periods[0]) || schoolPeriod_();
  return t === normYear_(base.academic_year);
}
function matchPeriod_(rowAy, rowSem, targetPer) {
  var rAy = normYear_(rowAy), rSem = normSem_(rowSem);
  var tAy = normYear_(targetPer.academic_year), tSem = normSem_(targetPer.semester) || 'Ganjil';
  if (rAy && rSem) return rAy === tAy && rSem === tSem;
  var per = reqPeriod_(), base = (per.periods && per.periods[0]) || schoolPeriod_();
  if (rAy && !rSem) return rAy === tAy && tSem === 'Ganjil';
  if (!rAy && rSem) return tAy === normYear_(base.academic_year) && rSem === tSem;
  return samePeriod_(tAy, tSem, base.academic_year, base.semester);
}
function classesInYear_(ay) {
  var year = normYear_(ay || reqPeriod_().academic_year);
  return dbWhere_('classes', function (c) { return matchYear_(c.academic_year, year); });
}
function studentsInYear_(ay) {
  var year = normYear_(ay || reqPeriod_().academic_year);
  var clsMap = {}; classesInYear_(year).forEach(function (c) { clsMap[c.id] = 1; });
  return dbWhere_('students', function (s) {
    if (normYear_(s.academic_year)) return normYear_(s.academic_year) === year;
    return matchYear_(s.academic_year, year) && (!s.class_id || !!clsMap[s.class_id] || reqPeriod_().is_baseline_year);
  });
}
function mapByYearClasses_(ay) {
  var m = {}; classesInYear_(ay).forEach(function (c) { m[c.id] = c; }); return m;
}
function stampEmptyColBatch_(tblName, colName, fillVal) {
  if (!fillVal) return 0;
  var t = tbl_(tblName), ci = t.headers.indexOf(colName);
  if (ci < 0 || t.last < 2) return 0;
  var vals = t.sh.getRange(2, 1, t.last - 1, Math.max(ci + 1, 1)).getValues(), changed = 0;
  var out = vals.map(function (row) {
    var v = row[ci];
    if (row[0] !== '' && row[0] !== null && String(v === undefined || v === null ? '' : v).trim() === '') {
      changed++; return [fillVal];
    }
    return [v === undefined || v === null ? '' : v];
  });
  if (changed) {
    t.sh.getRange(2, ci + 1, out.length, 1).setValues(out);
    delete MEMO_[tblName];
  }
  return changed;
}
function backfillLegacyPeriod_(baseAy, baseSem) {
  ensurePeriodCols_();
  var ay = normYear_(baseAy || schoolPeriod_().academic_year);
  var sem = normSem_(baseSem || schoolPeriod_().semester) || 'Ganjil';
  var stamped = 0;
  ['classes', 'students'].forEach(function (tn) { stamped += stampEmptyColBatch_(tn, 'academic_year', ay); });
  ['teaching_journals', 'exam_packages', 'grade_sheets', 'rapor_notes', 'schedule_entries', 'teaching_docs', 'paket_jobs'].forEach(function (tn) {
    stamped += stampEmptyColBatch_(tn, 'academic_year', ay);
    stamped += stampEmptyColBatch_(tn, 'semester', sem);
  });
  if (typeof backfillLjkPeriod_ === 'function') stamped += backfillLjkPeriod_(ay, sem);
  delete MEMO_.__periods; delete MEMO_.__schPer;
  return stamped;
}
function nextClassName_(name, oldGrade, newGrade) {
  var s = String(name || '').trim();
  if (!s) return '';
  var rom = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII' };
  var oR = rom[oldGrade], nR = rom[newGrade];
  if (oR && nR) {
    var reR = new RegExp('^' + oR + '([\\s\\-_.]|$)', 'i');
    if (reR.test(s)) return s.replace(reR, nR + '$1');
  }
  var reN = new RegExp('^' + oldGrade + '([\\s\\-_.A-Za-z]|$)');
  if (reN.test(s)) return s.replace(reN, newGrade + '$1');
  return s;
}
function phaseForGrade_(g) {
  g = Number(g) || 7;
  if (g <= 2) return 'A'; if (g <= 4) return 'B'; if (g <= 6) return 'C';
  if (g <= 9) return 'D'; if (g === 10) return 'E'; return 'F';
}
function periodList_(p, ctx) {
  return { current: reqPeriod_(p), active: schoolPeriod_(), periods: allPeriods_() };
}
function periodSwitch_(p, ctx) {
  requireNotKepsek_(ctx);
  var targetAy = normYear_(p && p.academic_year), targetSem = normSem_(p && p.semester);
  if (!targetAy || targetAy.length > 20) throw new Error('Tahun pelajaran tidak valid.');
  if (['Ganjil', 'Genap'].indexOf(targetSem) < 0) throw new Error('Semester harus Ganjil atau Genap.');
  return withLock_(function () {
    ensurePeriodCols_();
    var sch = dbAll_('school_profiles')[0] || {};
    var curPer = schoolPeriod_();
    backfillLegacyPeriod_(curPer.academic_year, curPer.semester);
    var curRows = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, curPer.academic_year, curPer.semester); });
    curRows.forEach(function (r) { dbUpdate_('academic_periods', r.id, { is_active: false, closed_at: r.closed_at || now_() }); });
    var exRows = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, targetAy, targetSem); });
    if (exRows.length) {
      dbUpdate_('academic_periods', exRows[0].id, { is_active: true, closed_at: '', note: p.note !== undefined ? String(p.note || '') : (exRows[0].note || '') });
    } else {
      dbInsert_('academic_periods', { academic_year: targetAy, semester: targetSem, is_active: true, opened_at: now_(), closed_at: '', note: String((p && p.note) || '') });
    }
    if (sch.id) dbUpdate_('school_profiles', sch.id, { academic_year: targetAy, semester: targetSem });
    var summary = { switched_from: curPer, switched_to: { academic_year: targetAy, semester: targetSem }, classes_created: 0, students_promoted: 0, students_graduated: 0 };
    var mode = String((p && p.mode) || 'fresh');
    if (!sameYear_(targetAy, curPer.academic_year) && (mode === 'copy_classes' || mode === 'promote')) {
      var existingNewCls = dbWhere_('classes', function (c) { return sameYear_(c.academic_year, targetAy); });
      if (!existingNewCls.length) {
        var srcYear = normYear_(p.source_year) || curPer.academic_year;
        var srcClasses = dbWhere_('classes', function (c) { return sameYear_(c.academic_year, srcYear); });
        var minG = srcClasses.reduce(function (m, c) { return Math.min(m, Number(c.grade_level) || 7); }, 99);
        var maxG = srcClasses.reduce(function (m, c) { return Math.max(m, Number(c.grade_level) || 7); }, 0);
        var topMax = maxG >= 10 ? 12 : (maxG <= 6 ? 6 : 9);
        var keepHr = !!(p && p.keep_homeroom), keepTch = !!(p && p.keep_teacher_classes), createEntry = p && p.create_entry_classes !== false;
        var clsMap = {}, byGradeSuffix = {}, srcClsById = {};
        srcClasses.forEach(function (c) { srcClsById[c.id] = c; });
        srcClasses.forEach(function (c) {
          var g = Number(c.grade_level) || gradeFromName_(c.name);
          if (mode === 'copy_classes') {
            var nc = dbInsert_('classes', {
              name: c.name, grade_level: g, phase: c.phase || phaseForGrade_(g), academic_year: targetAy,
              homeroom_teacher: keepHr ? (c.homeroom_teacher || '') : '', homeroom_nip: keepHr ? (c.homeroom_nip || '') : '',
              homeroom_teacher_id: keepHr ? (c.homeroom_teacher_id || '') : ''
            });
            clsMap[c.id] = nc.id; summary.classes_created++;
          } else {
            if (g >= topMax) {
              var gradStu = dbWhere_('students', function (s) { return s.class_id === c.id; }).length;
              summary.students_graduated += gradStu;
              if (createEntry && minG < topMax) {
                var entryName = nextClassName_(c.name, g, minG);
                if (entryName && entryName !== c.name && !byGradeSuffix['E|' + entryName]) {
                  byGradeSuffix['E|' + entryName] = 1;
                }
              }
              return;
            }
            var ng = g + 1;
            var newName = nextClassName_(c.name, g, ng);
            var nc2 = dbInsert_('classes', {
              name: newName, grade_level: ng, phase: phaseForGrade_(ng), academic_year: targetAy,
              homeroom_teacher: keepHr ? (c.homeroom_teacher || '') : '', homeroom_nip: keepHr ? (c.homeroom_nip || '') : '',
              homeroom_teacher_id: keepHr ? (c.homeroom_teacher_id || '') : ''
            });
            clsMap[c.id] = nc2.id; summary.classes_created++;
            if (createEntry && g === minG) {
              dbInsert_('classes', {
                name: c.name, grade_level: minG, phase: c.phase || phaseForGrade_(minG), academic_year: targetAy,
                homeroom_teacher: keepHr ? (c.homeroom_teacher || '') : '', homeroom_nip: keepHr ? (c.homeroom_nip || '') : '',
                homeroom_teacher_id: keepHr ? (c.homeroom_teacher_id || '') : ''
              });
              byGradeSuffix['C|' + c.name] = 1;
              summary.classes_created++;
            }
          }
        });
        if (mode === 'promote' && createEntry && minG < topMax) {
          Object.keys(byGradeSuffix).forEach(function (k) {
            if (k.indexOf('E|') !== 0) return;
            var nm = k.slice(2);
            if (!byGradeSuffix['C|' + nm]) {
              dbInsert_('classes', { name: nm, grade_level: minG, phase: phaseForGrade_(minG), academic_year: targetAy, homeroom_teacher: '', homeroom_nip: '', homeroom_teacher_id: '' });
              byGradeSuffix['C|' + nm] = 1; summary.classes_created++;
            }
          });
        }
        if (mode === 'promote') {
          var newStudents = [];
          Object.keys(clsMap).forEach(function (oldCid) {
            var targetCid = clsMap[oldCid];
            dbWhere_('students', function (s) { return s.class_id === oldCid; }).forEach(function (s) {
              newStudents.push({
                nis: s.nis || '', nisn: s.nisn || '', name: s.name || '', gender: s.gender || '',
                class_id: targetCid, academic_year: targetAy, parent_phone: s.parent_phone || '',
                exam_username: s.exam_username || '', exam_password: s.exam_password || '', is_blocked: false
              });
            });
          });
          if (newStudents.length) dbInsertMany_('students', newStudents);
          summary.students_promoted = newStudents.length;
        }
        if (keepTch && Object.keys(clsMap).length) {
          ensureUserAssignedCol_();
          dbAll_('users').forEach(function (u) {
            if (!u.assigned_classes || /^(ALL|SEMUA|\*)$/i.test(String(u.assigned_classes).trim())) return;
            var toks = String(u.assigned_classes).split(/[,;|]+/).map(function (x) { return x.trim(); }).filter(Boolean);
            var added = [];
            toks.forEach(function (id) { if (clsMap[id] && toks.indexOf(clsMap[id]) < 0 && added.indexOf(clsMap[id]) < 0) added.push(clsMap[id]); });
            if (added.length) dbUpdate_('users', u.id, { assigned_classes: toks.concat(added).join(',') });
          });
        }
      }
    }
    delete MEMO_.__periods; delete MEMO_.__schPer;
    log_(ctx, 'GANTI_PERIODE', curPer.academic_year + ' ' + curPer.semester + ' -> ' + targetAy + ' ' + targetSem + ' (' + mode + ')');
    CUR_REQ_ = null;
    initReqPeriod_('periodSwitch', { _ay: targetAy, _sem: targetSem });
    return { summary: summary, active: schoolPeriod_(), periods: allPeriods_() };
  });
}
function normNm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function resolveHomeroomUser_(teacherName, nip) {
  var users = dbAll_('users').filter(function (u) { return u.is_active && u.role !== 'KEPSEK'; });
  var targetNip = normNip_(nip);
  if (targetNip) {
    var byNip = users.filter(function (u) { return normNip_(u.nip) === targetNip; });
    if (byNip.length) return byNip.filter(function (u) { return u.role === 'GURU'; })[0] || byNip[0];
  }
  var k = normNm_(teacherName);
  if (!k) return null;
  var exact = users.filter(function (u) { return normNm_(u.name) === k; });
  if (exact.length === 1) return exact[0];
  var base = normNm_(String(teacherName || '').split(',')[0]);
  if (base) {
    var byBase = users.filter(function (u) { return normNm_(String(u.name).split(',')[0]) === base; });
    if (byBase.length === 1) return byBase[0];
  }
  return null;
}
function parseAssignedClassIds_(raw, optYear) {
  var txt = String(raw || '').trim();
  if (!txt) return { all: false, ids: [], explicit: false };
  var tokens = txt.split(/[,;|]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s; });
  if (!tokens.length) return { all: false, ids: [], explicit: false };
  if (tokens.some(function (t) { return /^(ALL|SEMUA|\*)$/i.test(t); })) return { all: true, ids: [], explicit: true };
  var classes = classesInYear_(optYear), byId = {}, byNorm = {}, ids = [], seen = {};
  classes.forEach(function (c) { byId[c.id] = c; byNorm[normClassKey_(c.name)] = c.id; });
  tokens.forEach(function (t) {
    var cid = byId[t] ? t : (byNorm[normClassKey_(t)] || '');
    if (cid && !seen[cid]) { seen[cid] = 1; ids.push(cid); }
  });
  return { all: false, ids: ids, explicit: true };
}
function normUserAssignedClasses_(raw) {
  var txt = String(raw || '').trim();
  if (!txt) return '';
  var curAy = reqPeriod_().academic_year;
  var p = parseAssignedClassIds_(txt, curAy);
  if (p.all) return 'ALL';
  var allCls = mapBy_('classes');
  var curYearIds = {}; classesInYear_(curAy).forEach(function (c) { curYearIds[c.id] = 1; });
  var otherIds = [];
  if (arguments.length > 1 && arguments[1]) {
    String(arguments[1]).split(/[,;|]+/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (id) {
      if (allCls[id] && !curYearIds[id] && otherIds.indexOf(id) < 0) otherIds.push(id);
    });
  }
  return p.ids.concat(otherIds).join(',');
}
function normNip_(v) { return String(v || '').replace(/\s+/g, ''); }
function isHomeroomOf_(ctx, cls, userObj) {
  if (!ctx || !cls) return false;
  var uid = String((userObj && userObj.id) || ctx.uid || '');
  if (cls.homeroom_teacher_id && uid && String(cls.homeroom_teacher_id) === uid) return true;
  if (!cls.homeroom_nip) return false;
  var u = userObj || dbGet_('users', ctx.uid) || {};
  var myNip = normNip_(u.nip);
  return !!(myNip && myNip === normNip_(cls.homeroom_nip));
}
function teacherScope_(ctx) {
  var per = reqPeriod_();
  var allClasses = classesInYear_(per.academic_year);
  var allIds = allClasses.map(function (c) { return c.id; });
  if (!ctx || isSupervisor_(ctx)) {
    var allMap = {}; allIds.forEach(function (id) { allMap[id] = 1; });
    return { all: true, explicit: false, ids: allIds, map: allMap, homeroomIds: allIds, homeroomMap: allMap };
  }
  var u = dbGet_('users', ctx.uid) || {};
  var assigned = parseAssignedClassIds_(u.assigned_classes, per.academic_year);
  var map = {}, hrMap = {};
  allClasses.forEach(function (c) {
    if (isHomeroomOf_(ctx, c, u)) { hrMap[c.id] = 1; map[c.id] = 1; }
  });
  if (assigned.all) {
    allIds.forEach(function (id) { map[id] = 1; });
    return { all: true, explicit: true, ids: allIds, map: map, homeroomIds: Object.keys(hrMap), homeroomMap: hrMap };
  }
  if (assigned.explicit) {
    assigned.ids.forEach(function (id) { map[id] = 1; });
  }
  periodEntries_(per).forEach(function (e) {
    if (e.teacher_id === ctx.uid && e.class_id) map[e.class_id] = 1;
  });
  if (!assigned.explicit) {
    dbWhere_('teaching_journals', function (j) { return j.teacher_id === ctx.uid && j.class_id && matchPeriod_(j.academic_year, j.semester, per); }).forEach(function (j) { map[j.class_id] = 1; });
    dbWhere_('grade_sheets', function (g) { return g.teacher_id === ctx.uid && g.class_id && matchPeriod_(g.academic_year, g.semester, per); }).forEach(function (g) { map[g.class_id] = 1; });
  }
  var validById = mapByYearClasses_(per.academic_year), ids = Object.keys(map).filter(function (id) { return !!validById[id]; });
  var hrIds = Object.keys(hrMap).filter(function (id) { return !!validById[id]; });
  var validMap = {}; ids.forEach(function (id) { validMap[id] = 1; });
  return { all: false, explicit: assigned.explicit, ids: ids, map: validMap, homeroomIds: hrIds, homeroomMap: hrMap };
}
function studentSummary_(ctx) {
  var per = reqPeriod_();
  var sc = teacherScope_(ctx);
  var classes = classesInYear_(per.academic_year).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); });
  var validCls = mapByYearClasses_(per.academic_year);
  var byCls = {}, school = { total: 0, l: 0, p: 0, classes: classes.length }, scope = { total: 0, l: 0, p: 0, classes: sc.ids.length, homeroom_total: 0 }, orphan = 0;
  studentsInYear_(per.academic_year).forEach(function (s) {
    if (!validCls[s.class_id]) { orphan++; return; }
    var c = byCls[s.class_id] || (byCls[s.class_id] = { total: 0, l: 0, p: 0 });
    var g = String(s.gender || '').toUpperCase();
    c.total++; school.total++;
    if (g === 'L') { c.l++; school.l++; } else if (g === 'P') { c.p++; school.p++; }
    if (sc.map[s.class_id]) {
      scope.total++;
      if (g === 'L') scope.l++; else if (g === 'P') scope.p++;
      if (sc.homeroomMap[s.class_id]) scope.homeroom_total++;
    }
  });
  var perClass = classes.map(function (c) {
    var cnt = byCls[c.id] || { total: 0, l: 0, p: 0 };
    return {
      id: c.id, name: c.name || '', grade_level: Number(c.grade_level || 7), phase: c.phase || 'D', academic_year: c.academic_year || '',
      homeroom_teacher: c.homeroom_teacher || '', homeroom_nip: c.homeroom_nip || '', homeroom_teacher_id: c.homeroom_teacher_id || '',
      l: cnt.l, p: cnt.p, total: cnt.total,
      in_scope: !!sc.map[c.id], is_homeroom: !!(ctx && ctx.role === 'GURU' && sc.homeroomMap[c.id])
    };
  });
  return { sc: sc, validCls: validCls, classes: classes, byCls: byCls, perClass: perClass, school: school, scope: scope, orphanCount: orphan };
}
function canAccessClass_(ctx, classId) {
  if (isSupervisor_(ctx)) return true;
  return !!teacherScope_(ctx).map[classId];
}
function canAccessLegerClass_(ctx, cls) {
  return isSupervisor_(ctx) || isHomeroomOf_(ctx, cls);
}

/* ------------------------------------------------------------------ */
/*  3. AUTENTIKASI & SESI                                              */
/* ------------------------------------------------------------------ */
function hash_(salt, pw) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8);
  return d.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function newSession_(ctx) {
  var tok = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  CacheService.getScriptCache().put('S:' + tok, JSON.stringify(ctx), 21600);
  return tok;
}
function getSession_(tok) {
  if (!tok) return null;
  var v = CacheService.getScriptCache().get('S:' + tok);
  return v ? JSON.parse(v) : null;
}
function throttle_(key) {
  var c = CacheService.getScriptCache(), n = Number(c.get('T:' + key) || 0);
  if (n >= 6) throw new Error('Terlalu banyak percobaan gagal. Coba lagi 10 menit lagi.');
  return function fail() { c.put('T:' + key, String(n + 1), 600); };
}

function publicInfo_() {
  var s = dbAll_('school_profiles')[0] || {};
  return { school_name: s.school_name || 'SmartEdu One', logo_url: s.logo_url || '', city: s.city || '', build: 'v26.0-unified', app_name: '26. SmartEdu One' };
}
function login_(p) {
  var u = String(p.username || '').trim().toLowerCase();
  if (!u || !p.password) throw new Error('Username dan password wajib diisi.');
  var fail = throttle_('U' + u);
  var user = dbWhere_('users', function (x) { return x.is_active && (String(x.username).toLowerCase() === u || String(x.nip) === u); })[0];
  if (!user || hash_(user.salt, p.password) !== user.password_hash) { fail(); throw new Error('Username atau password salah.'); }
  var ctx = { role: user.role, uid: user.id, name: user.name };
  log_(ctx, 'LOGIN', user.role);
  return { token: newSession_(ctx), user: { id: user.id, name: user.name, role: user.role, nip: user.nip } };
}
function studentLogin_(p) {
  var u = String(p.username || '').trim().toLowerCase();
  if (!u || !p.password) throw new Error('Username dan password peserta wajib diisi.');
  var fail = throttle_('S' + u);
  var schPer = schoolPeriod_(), clsMap = {};
  var actCls = dbWhere_('classes', function (c) { return !normYear_(c.academic_year) || normYear_(c.academic_year) === schPer.academic_year; });
  actCls.forEach(function (c) { clsMap[c.id] = c; });
  var st = dbWhere_('students', function (x) {
    var ay = normYear_(x.academic_year);
    if (ay && ay !== schPer.academic_year) return false;
    return String(x.exam_username).toLowerCase() === u && !!clsMap[x.class_id];
  })[0];
  if (!st || String(st.exam_password) !== String(p.password).trim()) { fail(); throw new Error('Username atau password peserta salah.'); }
  if (st.is_blocked) throw new Error('Akun Anda diblokir. Hubungi pengawas/guru.');
  var ctx = { role: 'SISWA', sid: st.id, name: st.name, class_id: st.class_id };
  return { token: newSession_(ctx), user: { id: st.id, name: st.name, role: 'SISWA', nis: st.nis } };
}
function logout_(p, ctx, token) { CacheService.getScriptCache().remove('S:' + token); return true; }

function changePassword_(p, ctx) {
  var user = dbGet_('users', ctx.uid);
  if (!user || hash_(user.salt, p.old_password || '') !== user.password_hash) throw new Error('Password lama salah.');
  if (String(p.new_password || '').length < 6) throw new Error('Password baru minimal 6 karakter.');
  setPassword_(user.id, p.new_password);
  log_(ctx, 'GANTI_PASSWORD', '');
  return true;
}
function setPassword_(uid, pw) {
  var salt = uid_() + uid_();
  dbUpdate_('users', uid, { salt: salt, password_hash: hash_(salt, pw) });
}

function bootstrap_(p, ctx) {
  var school = pub_(dbAll_('school_profiles')[0] || {});
  var per = reqPeriod_(p), actPer = schoolPeriod_();
  var out = {
    school: school, role: ctx.role, name: ctx.name,
    period: { academic_year: per.academic_year, semester: per.semester },
    active_period: actPer,
    is_archive: !!per.is_archive,
    periods: per.periods || []
  };
  if (ctx.role !== 'SISWA') {
    var allCls = pubAll_(classesInYear_(per.academic_year)).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); });
    var sc = teacherScope_(ctx);
    var me = dbGet_('users', ctx.uid);
    var assigned = parseAssignedClassIds_(me ? me.assigned_classes : '', per.academic_year);
    out.all_classes = isSupervisor_(ctx) || !assigned.explicit || assigned.all ? allCls : allCls.filter(function (c) { return !!sc.map[c.id]; });
    out.classes = sc.all ? allCls : allCls.filter(function (c) { return !!sc.map[c.id]; });
    out.homeroom_class_ids = sc.homeroomIds;
    out.leger_classes = isSupervisor_(ctx) ? allCls : allCls.filter(function (c) { return !!sc.homeroomMap[c.id]; });
    out.is_supervisor = isSupervisor_(ctx);
    out.is_readonly = (ctx.role === 'KEPSEK') || !!per.is_archive;
    out.has_explicit_classes = assigned.explicit;
    out.subjects = pubAll_(dbAll_('subjects')).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    out.teachers = dbAll_('users').filter(function (u) { return u.is_active; }).map(function (u) { return { id: u.id, name: u.name, role: u.role }; });
    out.settings = { school_days: Number(getSetting_('school_days', 6)) === 5 ? 5 : 6, kkm_default: Number(getSetting_('kkm_default', 75)), max_violations: Number(getSetting_('max_violations', 3)), token_interval: Number(getSetting_('token_interval', 15)) };
    out.hasAI = !!PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    out.nip = me ? me.nip : ''; out.userId = ctx.uid;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  4. MASTER DATA (CRUD generik, aman per peran)                      */
/* ------------------------------------------------------------------ */
function crudPolicy_() {
  var AG = ['ADMIN', 'GURU'], A = ['ADMIN'], AGS = ['ADMIN', 'GURU', 'KEPSEK'], ALLS = ['ADMIN', 'GURU', 'KEPSEK', 'TAS'];
  return {
    classes: { r: ALLS, w: A, req: ['name', 'grade_level'] },
    subjects: { r: ALLS, w: A, req: ['name'] },
    students: { r: ALLS, w: A, req: ['name', 'class_id'] },
    users: { r: A, w: A, req: ['name', 'role', 'username'] },
    lesson_plans: { r: AGS, w: AG, req: ['title', 'type', 'subject_id'] },
    calendar_events: { r: ALLS, w: A, req: ['title', 'type', 'start_date'] }
  };
}
function crudList_(p, ctx) {
  var pol = crudPolicy_()[p.table];
  if (!pol || pol.r.indexOf(ctx.role) < 0) throw new Error('Tabel tidak dapat diakses.');
  var f = p.filter || {}, per = reqPeriod_(p);
  var sc = (ctx.role === 'GURU' && (p.table === 'classes' || p.table === 'students')) ? teacherScope_(ctx) : null;
  var validCls = (p.table === 'students') ? mapByYearClasses_(per.academic_year) : null;
  var clsCounts = null;
  if (p.table === 'classes') {
    clsCounts = {};
    studentsInYear_(per.academic_year).forEach(function (s) {
      var o = clsCounts[s.class_id] || (clsCounts[s.class_id] = { total: 0, l: 0, p: 0 });
      var g = String(s.gender || '').toUpperCase();
      o.total++; if (g === 'L') o.l++; else if (g === 'P') o.p++;
    });
  }
  var um = p.table === 'lesson_plans' ? mapBy_('users') : null;
  var baseRows = (p.table === 'classes') ? classesInYear_(per.academic_year) : (p.table === 'students' ? studentsInYear_(per.academic_year) : dbAll_(p.table));
  var rows = baseRows.filter(function (o) {
    for (var k in f) {
      if (p.table === 'students' && k === 'class_id' && f[k] === '__ORPHAN__') continue;
      if (f[k] !== '' && f[k] !== null && String(o[k]) !== String(f[k])) return false;
    }
    if (p.table === 'classes' && sc && !sc.all && !sc.map[o.id]) return false;
    if (p.table === 'students') {
      if (f.class_id === '__ORPHAN__') return !sc && !validCls[o.class_id];
      if (sc && (!validCls[o.class_id] || !sc.map[o.class_id])) return false;
    }
    if (p.table === 'lesson_plans') {
      if (ctx.role === 'GURU' && o.teacher_id !== ctx.uid) return false;
      if (isSupervisor_(ctx) && p.teacher_id && o.teacher_id !== p.teacher_id) return false;
    }
    return true;
  }).map(pub_);
  if (p.table === 'users') rows.forEach(function (u) { delete u.password_hash; delete u.salt; });
  if (p.table === 'classes') rows.forEach(function (c) {
    var cnt = clsCounts[c.id] || { total: 0, l: 0, p: 0 };
    c.student_total = cnt.total; c.student_l = cnt.l; c.student_p = cnt.p;
  });
  if (p.table === 'students' && !sc) rows.forEach(function (s) { s._orphan = !validCls[s.class_id]; });
  if (p.table === 'lesson_plans') rows.forEach(function (r) {
    r.teacher_name = (um[r.teacher_id] || {}).name || '-';
    r.can_edit = isAdmin_(ctx) || (ctx.role === 'GURU' && r.teacher_id === ctx.uid);
  });
  return rows;
}
function crudSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var pol = crudPolicy_()[p.table], o = p.data || {};
  if (!pol || pol.w.indexOf(ctx.role) < 0) throw new Error('Data inti ini (siswa/guru/TAS/kelas/mapel) hanya dikelola oleh Admin Sekolah.');
  pol.req.forEach(function (k) { if (o[k] === undefined || o[k] === null || String(o[k]).trim() === '') throw new Error('Kolom "' + k + '" wajib diisi.'); });
  var t = p.table, clean = {}, per = reqPeriod_(p);
  if (t === 'users' && o.assigned_classes !== undefined) ensureUserAssignedCol_();
  if (t === 'classes' && (o.homeroom_teacher_id !== undefined || o.homeroom_teacher !== undefined || o.homeroom_nip !== undefined)) ensureClassHomeroomCol_();
  if (t === 'students') ensureCol_('students', 'academic_year');
  tbl_(t).headers.forEach(function (h) { if (o[h] !== undefined) clean[h] = o[h]; });
  delete clean.password_hash; delete clean.salt;
  if (t === 'classes') {
    clean.grade_level = Number(clean.grade_level);
    clean.academic_year = normYear_(clean.academic_year) || per.academic_year;
    if (o.homeroom_teacher !== undefined || o.homeroom_nip !== undefined) {
      var curCls = clean.id ? dbGet_('classes', clean.id) : null;
      var ht = clean.homeroom_teacher !== undefined ? clean.homeroom_teacher : (curCls ? curCls.homeroom_teacher : '');
      var hn = clean.homeroom_nip !== undefined ? clean.homeroom_nip : (curCls ? curCls.homeroom_nip : '');
      if (o.homeroom_teacher_id === undefined) {
        var matchedHomeroom = resolveHomeroomUser_(ht, hn);
        clean.homeroom_teacher_id = matchedHomeroom ? matchedHomeroom.id : '';
        if (!hn && matchedHomeroom && matchedHomeroom.nip) clean.homeroom_nip = matchedHomeroom.nip;
      }
    }
  }
  if (t === 'students') {
    if (!isAdmin_(ctx)) throw new Error('Data siswa dikelola eksklusif oleh Admin Sekolah.');
    var clsTarget = dbGet_('classes', clean.class_id);
    if (!clsTarget) throw new Error('Kelas tujuan tidak ditemukan.');
    clean.academic_year = normYear_(clsTarget.academic_year) || per.academic_year;
    clean.nis = String(clean.nis || ''); clean.nisn = String(clean.nisn || '');
    if (!clean.id && !clean.exam_username) { var c = genCred_(clean); clean.exam_username = c.u; clean.exam_password = c.p; }
  }
  if (t === 'lesson_plans' && !clean.id) clean.teacher_id = ctx.uid;
  if (t === 'calendar_events') {
    var re = /^\d{4}-\d{2}-\d{2}$/;
    if (!re.test(String(clean.start_date))) throw new Error('Tanggal mulai tidak valid.');
    clean.end_date = clean.end_date ? String(clean.end_date) : clean.start_date;
    if (!re.test(clean.end_date) || clean.end_date < clean.start_date) throw new Error('Tanggal selesai harus sama dengan atau setelah tanggal mulai.');
    if (ymdDiff_(clean.start_date, clean.end_date) > 120) throw new Error('Rentang agenda maksimal 120 hari.');
    if (['LIBUR_NASIONAL', 'CUTI_BERSAMA', 'LIBUR_SEKOLAH', 'KEGIATAN', 'PENGUMUMAN'].indexOf(clean.type) < 0) throw new Error('Jenis agenda tidak valid.');
    if (clean.is_holiday === undefined) clean.is_holiday = (clean.type !== 'KEGIATAN' && clean.type !== 'PENGUMUMAN');
    if (clean.type === 'PENGUMUMAN' && !clean.source) clean.source = 'Pengumuman Sekolah';
    if (!clean.id) clean.created_by = ctx.uid;
  }
  if (t === 'users') {
    if (['ADMIN', 'GURU', 'KEPSEK', 'TAS'].indexOf(clean.role) < 0) throw new Error('Peran harus ADMIN, TAS, GURU, atau KEPSEK.');
    var dup = dbWhere_('users', function (u) { return String(u.username).toLowerCase() === String(clean.username).toLowerCase() && u.id !== clean.id; });
    if (dup.length) throw new Error('Username sudah dipakai.');
    if (!clean.id && String(o.password || '').length < 6) throw new Error('Password awal minimal 6 karakter.');
    var curUser = clean.id ? dbGet_('users', clean.id) : null;
    if (clean.assigned_classes !== undefined) clean.assigned_classes = normUserAssignedClasses_(clean.assigned_classes, curUser ? curUser.assigned_classes : '');
  }
  var saved;
  if (clean.id && dbGet_(t, clean.id)) {
    if (t === 'lesson_plans' && ctx.role === 'GURU' && dbGet_(t, clean.id).teacher_id !== ctx.uid) throw new Error('Hanya pemilik yang dapat mengubah.');
    saved = dbUpdate_(t, clean.id, clean);
  } else { delete clean.id; saved = dbInsert_(t, clean); }
  if (t === 'users' && o.password) setPassword_(saved.id, o.password);
  if (t === 'classes' || t === 'students') bumpNativeMasterRev_();
  log_(ctx, 'SIMPAN_' + t.toUpperCase(), saved.name || saved.title || saved.id);
  var res = pub_(saved); delete res.password_hash; delete res.salt;
  return res;
}
function crudDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var pol = crudPolicy_()[p.table];
  if (!pol || pol.w.indexOf(ctx.role) < 0) throw new Error('Penghapusan data inti ini hanya dapat dilakukan oleh Admin Sekolah.');
  var t = p.table, id = p.id;
  if (t === 'students' && !isAdmin_(ctx)) {
    throw new Error('Data siswa hanya dapat dihapus oleh Admin Sekolah.');
  }
  if (t === 'classes' && dbWhere_('students', function (s) { return s.class_id === id; }).length) throw new Error('Kelas masih memiliki siswa. Pindahkan/hapus siswa dahulu.');
  if (t === 'classes') dbDeleteWhere_('schedule_entries', function (e) { return e.class_id === id; });
  if (t === 'users') dbDeleteWhere_('schedule_entries', function (e) { return e.teacher_id === id; });
  if (t === 'subjects' && dbWhere_('questions', function (q) { return q.subject_id === id; }).length) throw new Error('Mapel sudah dipakai di Bank Soal.');
  if (t === 'students') {
    if (dbWhere_('exam_sessions', function (s) { return s.student_id === id; }).length) throw new Error('Siswa punya riwayat ujian. Gunakan fitur Blokir, bukan hapus.');
    dbDeleteWhere_('attendances', function (a) { return a.student_id === id; });
  }
  if (t === 'users' && id === ctx.uid) throw new Error('Tidak dapat menghapus akun yang sedang dipakai.');
  if (t === 'lesson_plans' && ctx.role === 'GURU' && (dbGet_(t, id) || {}).teacher_id !== ctx.uid) throw new Error('Hanya pemilik yang dapat menghapus.');
  dbDelete_(t, id);
  if (t === 'classes' || t === 'students') bumpNativeMasterRev_();
  log_(ctx, 'HAPUS_' + t.toUpperCase(), id);
  return true;
}
function schoolSave_(p, ctx) {
  var o = p.data || {}, cur = dbAll_('school_profiles')[0], clean = {};
  tbl_('school_profiles').headers.forEach(function (h) { if (o[h] !== undefined && h !== 'id') clean[h] = o[h]; });
  var oldAy = normYear_(cur && cur.academic_year), oldSem = normSem_(cur && cur.semester) || 'Ganjil';
  var newAy = normYear_(clean.academic_year !== undefined ? clean.academic_year : oldAy);
  var newSem = normSem_(clean.semester !== undefined ? clean.semester : oldSem) || oldSem;
  if (clean.semester !== undefined) clean.semester = newSem;
  var changedPeriod = !!(cur && oldAy && newAy && !samePeriod_(oldAy, oldSem, newAy, newSem));
  if (changedPeriod) {
    backfillLegacyPeriod_(oldAy, oldSem);
    dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, oldAy, oldSem); })
      .forEach(function (r) { dbUpdate_('academic_periods', r.id, { is_active: false, closed_at: r.closed_at || now_() }); });
    var ex = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, newAy, newSem); })[0];
    if (ex) dbUpdate_('academic_periods', ex.id, { is_active: true, closed_at: '' });
    else dbInsert_('academic_periods', { academic_year: newAy, semester: newSem, is_active: true, opened_at: now_(), closed_at: '', note: 'Via Profil Sekolah' });
  }
  var saved = cur ? dbUpdate_('school_profiles', cur.id, clean) : dbInsert_('school_profiles', clean);
  bumpNativeMasterRev_();
  delete MEMO_.__periods; delete MEMO_.__schPer;
  log_(ctx, changedPeriod ? 'GANTI_PERIODE' : 'SIMPAN_PROFIL_SEKOLAH', changedPeriod ? (oldAy + ' ' + oldSem + ' -> ' + newAy + ' ' + newSem) : clean.school_name);
  return pub_(saved);
}

function genCred_(st) {
  var base = String(st.nis || st.nisn || '').replace(/\s/g, '');
  var u = base || ('peserta' + Math.floor(1000 + Math.random() * 9000));
  var ay = normYear_(st.academic_year || reqPeriod_().academic_year);
  var taken = studentsInYear_(ay).filter(function (s) { return String(s.exam_username).toLowerCase() === u.toLowerCase() && s.id !== st.id; }).length;
  if (taken) u = u + Math.floor(10 + Math.random() * 89);
  return { u: u, p: String(Math.floor(100000 + Math.random() * 900000)) };
}
function studentsCreds_(p, ctx) {
  requireNotKepsek_(ctx);
  var per = reqPeriod_(p);
  var sc = ctx.role === 'GURU' ? teacherScope_(ctx) : null;
  if (sc) {
    if (!sc.homeroomIds.length) throw new Error('Hanya Admin atau Wali Kelas yang dapat membuat akun peserta.');
    if (p.class_id && !sc.homeroomMap[p.class_id]) throw new Error('Anda hanya dapat membuat akun peserta untuk kelas perwalian Anda.');
  }
  var n = 0;
  studentsInYear_(per.academic_year).filter(function (s) { return (!p.class_id || s.class_id === p.class_id) && (!sc || sc.homeroomMap[s.class_id]); }).forEach(function (s) {
    if (p.force || !s.exam_username || !s.exam_password) {
      var c = genCred_(s);
      dbUpdate_('students', s.id, { exam_username: p.force && s.exam_username ? s.exam_username : c.u, exam_password: c.p }); n++;
    }
  });
  log_(ctx, 'GENERATE_AKUN_PESERTA', n + ' akun');
  return { updated: n };
}
function gradeFromName_(name) {
  var n = String(name).toUpperCase().replace(/\s/g, '');
  if (/^(IX|9)/.test(n)) return 9;
  if (/^(VIII|8)/.test(n)) return 8;
  if (/^(VII|7)/.test(n)) return 7;
  return 7;
}
function studentsImport_(p, ctx) {
  requireNotKepsek_(ctx);
  var per = reqPeriod_(p);
  ensureCol_('students', 'academic_year');
  var sc = ctx.role === 'GURU' ? teacherScope_(ctx) : null;
  if (sc && !sc.homeroomIds.length) throw new Error('Hanya Admin atau Wali Kelas yang dapat mengimpor data siswa.');
  var rows = p.rows || [], added = 0, updated = 0, errors = [];
  var classes = classesInYear_(per.academic_year);
  var curStudents = studentsInYear_(per.academic_year);
  function findClass(nm) {
    var key = normClassKey_(nm);
    var c = classes.filter(function (x) { return normClassKey_(x.name) === key; })[0];
    if (!c && key && isAdmin_(ctx)) {
      var g = gradeFromName_(nm);
      c = dbInsert_('classes', { name: String(nm).trim(), grade_level: g, phase: phaseForGrade_(g), academic_year: per.academic_year, homeroom_teacher: '' });
      classes.push(c);
    }
    return c;
  }
  rows.forEach(function (r, i) {
    try {
      var name = String(r.name || '').trim();
      if (!name) throw new Error('nama kosong');
      var cls = p.class_id ? dbGet_('classes', p.class_id) : findClass(r.class_name);
      if (!cls || !matchYear_(cls.academic_year, per.academic_year)) throw new Error('kelas tidak ditemukan');
      if (sc && !sc.homeroomMap[cls.id]) throw new Error('kelas ' + cls.name + ' bukan kelas perwalian Anda');
      var nis = String(r.nis || '').trim();
      var ex = nis ? curStudents.filter(function (s) { return String(s.nis || '').trim() === nis; })[0] : null;
      if (!ex && !nis) {
        var nmKey = normNm_(name);
        var byNmCls = curStudents.filter(function (s) { return s.class_id === cls.id && normNm_(s.name) === nmKey; });
        if (byNmCls.length === 1) ex = byNmCls[0];
      }
      if (ex && sc && !sc.homeroomMap[ex.class_id]) throw new Error('siswa NIS ' + (nis || name) + ' terdaftar di kelas lain');
      var data = { name: name, class_id: cls.id, academic_year: per.academic_year, nis: nis, nisn: String(r.nisn || '').trim(), gender: String(r.gender || '').trim().toUpperCase().slice(0, 1), parent_phone: String(r.parent_phone || '').trim() };
      if (ex) { dbUpdate_('students', ex.id, data); updated++; }
      else { var c = genCred_(data); data.exam_username = c.u; data.exam_password = c.p; data.is_blocked = false; var ins = dbInsert_('students', data); curStudents.push(ins); added++; }
    } catch (e) { errors.push('Baris ' + (i + 1) + ': ' + e.message); }
  });
  log_(ctx, 'IMPORT_SISWA', added + ' baru, ' + updated + ' diperbarui');
  bumpNativeMasterRev_();
  return { added: added, updated: updated, errors: errors };
}

function classesImport_(p, ctx) {
  requireNotKepsek_(ctx);
  var per = reqPeriod_(p);
  var rows = p.rows || [], added = 0, updated = 0, matchedNip = 0, errors = [];
  var classes = classesInYear_(per.academic_year);
  ensureClassHomeroomCol_();
  return withLock_(function () {
    rows.forEach(function (r, i) {
      try {
        var name = String(r.name || '').trim();
        if (!name) throw new Error('nama kelas kosong');
        var key = normClassKey_(name);
        var cls = classes.filter(function (x) { return normClassKey_(x.name) === key; })[0];
        var teacher = String(r.homeroom_teacher || '').trim();
        var nip = String(r.homeroom_nip || '').trim();
        var matchedUser = (teacher || nip) ? resolveHomeroomUser_(teacher, nip) : null;
        if (teacher && !nip && matchedUser && matchedUser.nip) {
          nip = String(matchedUser.nip).trim(); matchedNip++;
        }
        var grade = r.grade_level !== undefined && r.grade_level !== '' ? Number(r.grade_level) : (cls ? cls.grade_level : gradeFromName_(name));
        var phase = String(r.phase || (cls ? cls.phase : phaseForGrade_(grade)) || 'D').trim();
        var year = String((cls ? cls.academic_year : '') || per.academic_year || '').trim();
        if (cls) {
          var patch = { grade_level: grade, phase: phase, academic_year: year };
          if (teacher) patch.homeroom_teacher = teacher;
          if (nip || teacher) {
            patch.homeroom_nip = nip;
            patch.homeroom_teacher_id = matchedUser ? matchedUser.id : '';
          }
          dbUpdate_('classes', cls.id, patch);
          updated++;
        } else {
          var created = dbInsert_('classes', {
            name: name, grade_level: grade, phase: phase, academic_year: year,
            homeroom_teacher: teacher, homeroom_nip: nip,
            homeroom_teacher_id: matchedUser ? matchedUser.id : ''
          });
          classes.push(created);
          added++;
        }
      } catch (e) {
        errors.push('Baris ' + (i + 1) + ': ' + e.message);
      }
    });
    log_(ctx, 'IMPORT_WALI_KELAS', updated + ' kelas diperbarui, ' + added + ' baru, ' + matchedNip + ' NIP cocok otomatis');
    bumpNativeMasterRev_();
    return { added: added, updated: updated, matched_nip: matchedNip, errors: errors };
  });
}

function uploadFile_(p, ctx) {
  if (!p.b64 || p.b64.length > 9000000) throw new Error('Berkas kosong atau terlalu besar (maks ±6 MB).');
  var folderId = PropertiesService.getScriptProperties().getProperty('UPLOAD_FOLDER_ID');
  var folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  var blob = Utilities.newBlob(Utilities.base64Decode(p.b64), p.mime || 'application/octet-stream', p.name || ('berkas-' + uid_()));
  var f = folder.createFile(blob);
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  log_(ctx, 'UPLOAD', f.getName());
  return { id: f.getId(), url: 'https://drive.google.com/file/d/' + f.getId() + '/view', thumb: 'https://drive.google.com/thumbnail?id=' + f.getId() + '&sz=w600' };
}

function extractDriveId_(u) {
  var s = String(u || '').trim();
  if (!s) return '';
  var m = /\/d\/([\w-]+)/.exec(s) || /[?&]id=([\w-]+)/.exec(s);
  return m ? m[1] : '';
}

function driveImage_(p, ctx) {
  p = p || {};
  var raw = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
  var seen = {}, reqIds = [];
  raw.forEach(function (x) {
    var id = /^[\w-]{10,}$/.test(String(x || '').trim()) ? String(x).trim() : extractDriveId_(x);
    if (id && !seen[id] && reqIds.length < 25) { seen[id] = 1; reqIds.push(id); }
  });
  var images = {};
  if (!reqIds.length) return { images: images };

  var allowed = {}, isSup = isSupervisor_(ctx);
  dbAll_('school_profiles').forEach(function (s) { var id = extractDriveId_(s && s.logo_url); if (id) allowed[id] = 1; });
  dbAll_('teaching_journals').forEach(function (j) {
    if (!j || (!isSup && String(j.teacher_id || '') !== ctx.uid)) return;
    var id = extractDriveId_(j.photo_url);
    if (id) allowed[id] = 1;
  });
  var targetIds = reqIds.filter(function (id) { return !!allowed[id]; });
  if (!targetIds.length) return { images: images };

  var sz = Math.min(800, Math.max(80, Number(p.sz) || 360));
  var tok = ScriptApp.getOAuthToken();
  var reqs = targetIds.map(function (id) {
    return {
      url: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + sz,
      headers: { Authorization: 'Bearer ' + tok },
      muteHttpExceptions: true
    };
  });
  var resps = [];
  try { resps = UrlFetchApp.fetchAll(reqs); } catch (e) { resps = []; }
  targetIds.forEach(function (id, idx) {
    try {
      var r = resps[idx];
      if (r && r.getResponseCode() === 200) {
        var blob = r.getBlob();
        var ct = String(blob.getContentType() || '');
        if (/^image\//i.test(ct)) {
          images[id] = 'data:' + ct + ';base64,' + Utilities.base64Encode(blob.getBytes());
          return;
        }
      }
    } catch (e1) {}
    try {
      var f = DriveApp.getFileById(id);
      var fb = f.getBlob();
      var bytes = fb.getBytes();
      if (bytes && bytes.length <= 1800000) {
        var fct = String(fb.getContentType() || 'image/jpeg');
        images[id] = 'data:' + (/^image\//i.test(fct) ? fct : 'image/jpeg') + ';base64,' + Utilities.base64Encode(bytes);
      }
    } catch (e2) {}
  });
  return { images: images };
}

/* ------------------------------------------------------------------ */
/*  5. JURNAL, PRESENSI, LAPORAN, DASHBOARD                            */
/* ------------------------------------------------------------------ */
function journalList_(p, ctx) {
  var cm = mapBy_('classes'), sm = mapBy_('subjects'), um = mapBy_('users'), per = reqPeriod_(p);
  var counts = {}, tid = scopeTeacher_(p, ctx);
  dbAll_('attendances').forEach(function (a) { var c = counts[a.journal_id] || (counts[a.journal_id] = { H: 0, S: 0, I: 0, A: 0 }); c[a.status] = (c[a.status] || 0) + 1; });
  return dbWhere_('teaching_journals', function (j) {
    return matchPeriod_(j.academic_year, j.semester, per) &&
      (isSupervisor_(ctx) ? (!tid || j.teacher_id === tid) : j.teacher_id === ctx.uid) &&
      (!p.month || String(j.date).slice(0, 7) === p.month) && (!p.from || String(j.date) >= p.from) && (!p.to || String(j.date) <= p.to) && (!p.class_id || j.class_id === p.class_id) && (!p.subject_id || j.subject_id === p.subject_id);
  }).sort(function (a, b) { return (b.date + b.lesson_hour).localeCompare(a.date + a.lesson_hour); }).map(function (j) {
    var o = pub_(j);
    o.class_name = (cm[j.class_id] || {}).name || '-'; o.subject_name = (sm[j.subject_id] || {}).name || '-';
    o.teacher_name = (um[j.teacher_id] || {}).name || '-'; o.teacher_nip = (um[j.teacher_id] || {}).nip || ''; o.att = counts[j.id] || { H: 0, S: 0, I: 0, A: 0 };
    o.can_edit = !per.is_archive && (isAdmin_(ctx) || (ctx.role === 'GURU' && j.teacher_id === ctx.uid));
    return o;
  });
}
function journalGet_(p, ctx) {
  var per = reqPeriod_(p);
  var j = p.id ? dbGet_('teaching_journals', p.id) : null;
  if (j && !canReadOwned_(j.teacher_id, ctx)) throw new Error('Jurnal ini milik guru lain.');
  var classId = j ? j.class_id : p.class_id;
  if (classId && ctx.role === 'GURU' && !canAccessClass_(ctx, classId)) throw new Error('Kelas ini bukan kelas tanggung jawab Anda.');
  var students = dbWhere_('students', function (s) { return s.class_id === classId && matchYear_(s.academic_year, per.academic_year); }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
  var att = {};
  if (j) dbWhere_('attendances', function (a) { return a.journal_id === j.id; }).forEach(function (a) { att[a.student_id] = a; });
  return {
    journal: pub_(j),
    students: students.map(function (s) { return { id: s.id, nis: s.nis, name: s.name, status: att[s.id] ? att[s.id].status : 'H', note: att[s.id] ? att[s.id].note : '' }; })
  };
}
function journalSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var j = p.journal || {}, per = reqPeriod_(p);
  ['date', 'class_id', 'subject_id', 'lesson_hour', 'topic'].forEach(function (k) { if (!j[k]) throw new Error('Kolom "' + k + '" wajib diisi.'); });
  if (ctx.role === 'GURU' && !canAccessClass_(ctx, j.class_id)) throw new Error('Kelas ini bukan kelas tanggung jawab Anda.');
  ensureCol_('teaching_journals', 'academic_year'); ensureCol_('teaching_journals', 'semester');
  return withLock_(function () {
    var cur = j.id ? dbGet_('teaching_journals', j.id) : null, saved;
    var data = { academic_year: cur && normYear_(cur.academic_year) ? cur.academic_year : per.academic_year, semester: cur && normSem_(cur.semester) ? normSem_(cur.semester) : per.semester, class_id: j.class_id, subject_id: j.subject_id, date: j.date, lesson_hour: String(j.lesson_hour), topic: j.topic, reflection: j.reflection || '', incident_note: j.incident_note || '', photo_url: j.photo_url || '' };
    if (cur) {
      if (ctx.role === 'GURU' && cur.teacher_id !== ctx.uid) throw new Error('Hanya pemilik jurnal yang dapat mengubah.');
      saved = dbUpdate_('teaching_journals', cur.id, data);
      dbDeleteWhere_('attendances', function (a) { return a.journal_id === cur.id; });
    } else { data.teacher_id = ctx.uid; saved = dbInsert_('teaching_journals', data); }
    var at = (p.attendances || []).map(function (a) { return { journal_id: saved.id, student_id: a.student_id, status: a.status || 'H', note: a.note || '' }; });
    dbInsertMany_('attendances', at);
    log_(ctx, 'SIMPAN_JURNAL', data.date + ' ' + data.topic);
    return pub_(saved);
  });
}
function journalDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var j = dbGet_('teaching_journals', p.id);
  if (!j) return true;
  if (ctx.role === 'GURU' && j.teacher_id !== ctx.uid) throw new Error('Hanya pemilik jurnal yang dapat menghapus.');
  withLock_(function () {
    dbDeleteWhere_('attendances', function (a) { return a.journal_id === j.id; });
    dbDelete_('teaching_journals', j.id);
  });
  log_(ctx, 'HAPUS_JURNAL', j.date);
  return true;
}
function reportMonthly_(p, ctx) {
  if (!p.month || !p.class_id) throw new Error('Pilih bulan dan kelas.');
  if (ctx.role === 'GURU' && !canAccessClass_(ctx, p.class_id)) throw new Error('Kelas ini bukan kelas tanggung jawab Anda.');
  var tid = scopeTeacher_(p, ctx), per = reqPeriod_(p);
  var js = dbWhere_('teaching_journals', function (j) {
    return matchPeriod_(j.academic_year, j.semester, per) && String(j.date).slice(0, 7) === p.month && j.class_id === p.class_id && (!p.subject_id || j.subject_id === p.subject_id) && (isSupervisor_(ctx) ? (!tid || j.teacher_id === tid) : j.teacher_id === ctx.uid);
  }).sort(function (a, b) { return (a.date + a.lesson_hour).localeCompare(b.date + b.lesson_hour); });
  var jset = {}; js.forEach(function (j) { jset[j.id] = true; });
  var students = dbWhere_('students', function (s) { return s.class_id === p.class_id && matchYear_(s.academic_year, per.academic_year); }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
  var matrix = {};
  dbWhere_('attendances', function (a) { return jset[a.journal_id]; }).forEach(function (a) { (matrix[a.student_id] || (matrix[a.student_id] = {}))[a.journal_id] = a.status; });
  var sm = mapBy_('subjects');
  var rec = students.map(function (s) {
    var c = { H: 0, S: 0, I: 0, A: 0 }, m = matrix[s.id] || {};
    Object.keys(m).forEach(function (jid) { c[m[jid]] = (c[m[jid]] || 0) + 1; });
    var tot = c.H + c.S + c.I + c.A;
    return { id: s.id, nis: s.nis, name: s.name, H: c.H, S: c.S, I: c.I, A: c.A, pct: tot ? round_(c.H / tot * 100, 1) : 0, cells: js.map(function (j) { return m[j.id] || '-'; }) };
  });
  var tch = tid ? (dbGet_('users', tid) || {}) : { name: 'Semua Guru' };
  var sch = pub_(dbAll_('school_profiles')[0] || {});
  sch.academic_year = per.academic_year; sch.semester = per.semester;
  return {
    journals: js.map(function (j) { var o = pub_(j); o.subject_name = (sm[j.subject_id] || {}).name || '-'; return o; }),
    recap: rec, school: sch,
    class_name: (dbGet_('classes', p.class_id) || {}).name, teacher: isSupervisor_(ctx) ? tch.name : ctx.name
  };
}
function dashboard_(p, ctx) {
  var per = reqPeriod_(p), isSup = isSupervisor_(ctx);
  var month = (/^\d{4}-\d{2}$/.test(String((p && p.month) || '')) ? p.month : month_());
  var allJs = dbWhere_('teaching_journals', function (j) { return matchPeriod_(j.academic_year, j.semester, per) && (isSup || j.teacher_id === ctx.uid); });
  var js = allJs.filter(function (j) { return String(j.date).slice(0, 7) === month; });
  if (per.is_archive && !js.length && allJs.length) {
    var ms = allJs.map(function (j) { return String(j.date || '').slice(0, 7); }).filter(Boolean).sort();
    if (ms.length) { month = ms[ms.length - 1]; js = allJs.filter(function (j) { return String(j.date).slice(0, 7) === month; }); }
  }
  var jset = {}; js.forEach(function (j) { jset[j.id] = true; });
  var att = { H: 0, S: 0, I: 0, A: 0 };
  dbAll_('attendances').forEach(function (a) { if (jset[a.journal_id]) att[a.status] = (att[a.status] || 0) + 1; });
  var perDay = {}; js.forEach(function (j) { perDay[j.date] = (perDay[j.date] || 0) + 1; });
  var days = Object.keys(perDay).sort();
  var st = studentSummary_(ctx);
  var stuCount = isSup ? st.school.total : st.scope.total;
  var clsCount = isSup ? st.school.classes : st.scope.classes;
  var qCount = isSup ? dbAll_('questions').length : dbWhere_('questions', function (q) { return q.created_by === ctx.uid; }).length;
  var pkgs = dbWhere_('exam_packages', function (k) { return matchPeriod_(k.academic_year, k.semester, per) && (isSup || k.created_by === ctx.uid); });
  var pkgIds = {}; pkgs.forEach(function (k) { pkgIds[k.id] = 1; });
  var live = dbWhere_('exam_sessions', function (s) { return s.status === 'BERLANGSUNG' && pkgIds[s.package_id]; }).length;
  var cm = mapBy_('classes'), sm = mapBy_('subjects');
  var upcoming = pkgs.filter(function (k) { return k.status === 'AKTIF'; }).slice(0, 5).map(function (k) { return { id: k.id, title: k.title, subject: (sm[k.subject_id] || {}).name || '-', start_at: k.start_at, end_at: k.end_at }; });
  return {
    counts: {
      students: stuCount, classes: clsCount,
      students_school: st.school.total, classes_school: st.school.classes,
      students_l: isSup ? st.school.l : st.scope.l, students_p: isSup ? st.school.p : st.scope.p,
      homeroom_students: st.scope.homeroom_total, orphan_students: isSup ? st.orphanCount : 0,
      journals: js.length, journals_period: allJs.length, questions: qCount, packages: pkgs.length, live: live
    },
    period: { academic_year: per.academic_year, semester: per.semester },
    is_archive: !!per.is_archive,
    student_recap: st.perClass.filter(function (c) { return isSup || c.in_scope; }),
    attendance: att, journalsPerDay: { labels: days, values: days.map(function (d) { return perDay[d]; }) },
    recent: js.sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6).map(function (j) { return { date: j.date, topic: j.topic, cls: (cm[j.class_id] || {}).name, subject: (sm[j.subject_id] || {}).name }; }),
    upcoming: upcoming, month: month
  };
}

/* ------------------------------------------------------------------ */
/*  6. BANK SOAL (5 tipe soal + shared stimulus)                       */
/* ------------------------------------------------------------------ */
var QTYPES_ = ['PG_BIASA', 'PG_KOMPLEKS', 'RELEVAN_TIDAK', 'BENAR_SALAH', 'URAIAN'];
var QDEF_SCORE_ = { PG_BIASA: 1, PG_KOMPLEKS: 2, RELEVAN_TIDAK: 2, BENAR_SALAH: 2, URAIAN: 4 };

function validateQuestion_(q) {
  if (QTYPES_.indexOf(q.question_type) < 0) throw new Error('Tipe soal tidak valid.');
  if (!String(q.question_text || '').trim()) throw new Error('Teks pertanyaan wajib diisi.');
  var o = q.options_json || {}, k = q.answer_key_json || {}, keys;
  if (q.question_type === 'PG_BIASA') {
    ['A', 'B', 'C', 'D'].forEach(function (x) { if (!String(o[x] || '').trim()) throw new Error('Opsi ' + x + ' wajib diisi.'); });
    if (['A', 'B', 'C', 'D'].indexOf(k.correct) < 0) throw new Error('Pilih satu kunci jawaban (A-D).');
  } else if (q.question_type === 'PG_KOMPLEKS') {
    keys = Object.keys(o).filter(function (x) { return String(o[x] || '').trim(); });
    if (keys.length < 4) throw new Error('PG Kompleks minimal 4 opsi terisi.');
    if (!Array.isArray(k.correct) || k.correct.length < 2) throw new Error('PG Kompleks wajib memiliki minimal 2 jawaban benar.');
    k.correct.forEach(function (x) { if (keys.indexOf(x) < 0) throw new Error('Kunci mengarah ke opsi kosong.'); });
  } else if (q.question_type === 'BENAR_SALAH' || q.question_type === 'RELEVAN_TIDAK') {
    var st = o.statements || [];
    if (st.length < 2) throw new Error('Minimal 2 pernyataan.');
    var allowed = q.question_type === 'BENAR_SALAH' ? ['BENAR', 'SALAH'] : ['RELEVAN', 'TIDAK_RELEVAN'];
    st.forEach(function (s) {
      if (!String(s.text || '').trim()) throw new Error('Pernyataan tidak boleh kosong.');
      if (allowed.indexOf((k.answers || {})[s.id]) < 0) throw new Error('Kunci pernyataan ' + s.id + ' harus ' + allowed.join('/') + '.');
    });
  }
  return true;
}

function normGradeVal_(v) {
  var u = String(v || '').toUpperCase().trim();
  if (!u) return '';
  var s = u.replace(/[^A-Z0-9]/g, '').replace(/^(KELAS|KLS)/, '');
  if (/^(7|VII)$/.test(s)) return '7';
  if (/^(8|VIII)$/.test(s)) return '8';
  if (/^(9|IX)$/.test(s)) return '9';
  if (/(?:^|\b)(7|VII)(?:[A-Z]?\b|$)/.test(u)) return '7';
  if (/(?:^|\b)(8|VIII)(?:[A-Z]?\b|$)/.test(u)) return '8';
  if (/(?:^|\b)(9|IX)(?:[A-Z]?\b|$)/.test(u)) return '9';
  return '';
}
function ensureQGradeCol_() {
  if (tbl_('questions').headers.indexOf('grade_level') < 0) {
    ensureSheet_(ss_(), 'questions', getSchema_().questions.cols.split(','));
    delete MEMO_['questions'];
  }
}
function cleanQuestion_(q) {
  var t = q.question_type, o = q.options_json || {}, k = q.answer_key_json || {};
  if (t === 'PG_KOMPLEKS') { Object.keys(o).forEach(function (x) { if (!String(o[x] || '').trim()) delete o[x]; }); }
  return {
    subject_id: q.subject_id, stimulus_id: q.stimulus_id || '', cp_text: q.cp_text || '', tp_text: q.tp_text || '',
    material_topic: q.material_topic || '', question_indicator: q.question_indicator || '',
    cognitive_level: q.cognitive_level || 'L3_C4', question_type: t, question_text: String(q.question_text).trim(),
    options_json: o, answer_key_json: k, explanation_text: q.explanation_text || '', scoring_rubric: q.scoring_rubric || '',
    max_score: Number(q.max_score) > 0 ? Number(q.max_score) : QDEF_SCORE_[t],
    set_name: String(q.set_name || '').trim(),
    grade_level: normGradeVal_(q.grade_level)
  };
}
/** Memastikan kolom set_name sudah ada di sheet (butuh setupDatabase() terbaru). */
function needSetCol_() {
  if (tbl_('questions').headers.indexOf('set_name') < 0) throw new Error('Kolom "set_name" belum ada. Jalankan ulang setupDatabase() di setup.gs, lalu coba lagi.');
}
function bankList_(p, ctx) {
  var sm = mapBy_('subjects'), st = mapBy_('stimuli'), um = mapBy_('users'), used = {};
  dbAll_('exam_package_questions').forEach(function (i) { used[i.question_id] = (used[i.question_id] || 0) + 1; });
  var needle = String(p.q || '').toLowerCase();
  var gFilter = normGradeVal_(p.grade_level), tid = scopeTeacher_(p, ctx);
  var rows = dbWhere_('questions', function (q) {
    if (isSupervisor_(ctx)) { if (tid && q.created_by !== tid) return false; }
    else if (q.created_by !== ctx.uid) return false;
    if (p.subject_id && q.subject_id !== p.subject_id) return false;
    if (gFilter) {
      var qg = normGradeVal_(q.grade_level) || normGradeVal_(q.set_name);
      if (qg !== gFilter) return false;
    }
    if (p.type && q.question_type !== p.type) return false;
    if (p.level && q.cognitive_level !== p.level) return false;
    if (p.status && q.quality_status !== p.status) return false;
    if (p.set_name) { var sn = String(q.set_name || '').trim(); if (p.set_name === '__none' ? sn !== '' : sn !== p.set_name) return false; }
    if (needle) {
      var s = st[q.stimulus_id];
      var hay = (q.question_text + ' ' + (s ? s.content_text : '') + ' ' + q.material_topic + ' ' + q.question_indicator).toLowerCase();
      if (hay.indexOf(needle) < 0) return false;
    }
    return true;
  }).map(function (q, i) { return { q: q, i: i }; }).sort(function (a, b) {
    var x = String(a.q.set_name || ''), y = String(b.q.set_name || '');
    return (x === y ? 0 : (x === '' ? 1 : (y === '' ? -1 : x.localeCompare(y)))) || (a.i - b.i);
  }).map(function (w) { return w.q; }).slice(0, 1200);
  return rows.map(function (q) {
    var o = pub_(q), s = st[q.stimulus_id];
    o.stimulus = s ? { id: s.id, title: s.title, content_text: s.content_text, word_count: s.word_count } : null;
    o.subject_name = (sm[q.subject_id] || {}).name || '-';
    o.teacher_name = (um[q.created_by] || {}).name || '-';
    o.grade_level = normGradeVal_(q.grade_level);
    o.used = used[q.id] || 0;
    o.can_edit = isAdmin_(ctx) || (ctx.role === 'GURU' && q.created_by === ctx.uid);
    return o;
  });
}
function stimulusList_(p, ctx) {
  var tid = scopeTeacher_(p, ctx);
  return pubAll_(dbWhere_('stimuli', function (s) {
    if (p.subject_id && s.subject_id !== p.subject_id) return false;
    if (isSupervisor_(ctx)) return !tid || s.created_by === tid;
    return s.created_by === ctx.uid;
  })).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 300);
}
function upsertStimulus_(st, subjectId, level, ctx) {
  if (!st || !String(st.content_text || '').trim()) return '';
  var data = { subject_id: subjectId, title: st.title || 'Wacana', content_text: String(st.content_text).trim(), word_count: words_(st.content_text), cognitive_level: level || '' };
  var curSt = st.id ? dbGet_('stimuli', st.id) : null;
  if (curSt) {
    requireOwnerOrAdmin_(curSt.created_by, ctx, 'Hanya pembuat wacana atau admin yang dapat mengubah.');
    dbUpdate_('stimuli', st.id, data);
    return st.id;
  }
  data.created_by = ctx.uid;
  return dbInsert_('stimuli', data).id;
}
function bankSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var q = p.question || {};
  if (!q.subject_id) throw new Error('Mapel wajib dipilih.');
  if (!String(q.set_name || '').trim()) throw new Error('Nama paket soal wajib diisi agar soal terpetakan di Bank Soal.');
  needSetCol_();
  validateQuestion_(q);
  if (normGradeVal_(q.grade_level)) ensureQGradeCol_();
  var cur = q.id ? dbGet_('questions', q.id) : null;
  if (cur && ctx.role !== 'ADMIN' && cur.created_by !== ctx.uid) throw new Error('Hanya pembuat soal yang dapat mengubah.');
  return withLock_(function () {
    var data = cleanQuestion_(q);
    data.stimulus_id = upsertStimulus_(p.stimulus, q.subject_id, q.cognitive_level, ctx);
    var saved;
    if (cur) saved = dbUpdate_('questions', cur.id, data);
    else { data.created_by = ctx.uid; saved = dbInsert_('questions', data); }
    log_(ctx, 'SIMPAN_SOAL', data.question_type);
    return pub_(saved);
  });
}
function bankBatchSave_(p, ctx) {
  requireNotKepsek_(ctx);
  if (!p.subject_id) throw new Error('Mapel wajib dipilih.');
  if (!String(p.set_name || '').trim()) throw new Error('Nama paket soal wajib diisi.');
  needSetCol_();
  var items = p.items || [], count = 0;
  if (normGradeVal_(p.grade_level)) ensureQGradeCol_();
  items.forEach(function (it, a) {   // validasi semua dahulu agar tidak ada penyimpanan separuh
    (it.questions || []).forEach(function (q, b) {
      q.subject_id = p.subject_id; q.set_name = p.set_name;
      if (!q.grade_level && p.grade_level) q.grade_level = p.grade_level;
      try { validateQuestion_(q); } catch (e) { throw new Error('Wacana ' + (a + 1) + ', soal ' + (b + 1) + ': ' + e.message); }
    });
  });
  withLock_(function () {
    items.forEach(function (it) {
      var sid = upsertStimulus_(it.stimulus, p.subject_id, it.stimulus ? it.stimulus.cognitive_level : '', ctx);
      var qs = (it.questions || []).map(function (q) { var d = cleanQuestion_(q); d.stimulus_id = sid; d.created_by = ctx.uid; return d; });
      dbInsertMany_('questions', qs); count += qs.length;
    });
  });
  log_(ctx, 'BANK_SOAL_MASSAL', count + ' soal');
  return { saved: count };
}
function bankDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var q = dbGet_('questions', p.id);
  if (!q) return true;
  if (ctx.role !== 'ADMIN' && q.created_by !== ctx.uid) throw new Error('Hanya pembuat soal yang dapat menghapus.');
  var usedPk = dbWhere_('exam_package_questions', function (i) { return i.question_id === q.id; });
  var hasSess = usedPk.some(function (i) { return dbWhere_('exam_sessions', function (s) { return s.package_id === i.package_id; }).length > 0; });
  if (hasSess) throw new Error('Soal sudah dipakai pada ujian yang memiliki peserta. Tidak dapat dihapus.');
  withLock_(function () {
    dbDeleteWhere_('exam_package_questions', function (i) { return i.question_id === q.id; });
    dbDelete_('questions', q.id);
  });
  log_(ctx, 'HAPUS_SOAL', q.id);
  return true;
}
function bankDuplicate_(p, ctx) {
  requireNotKepsek_(ctx);
  var q = dbGet_('questions', p.id);
  if (!q) throw new Error('Soal tidak ditemukan.');
  if (!canReadOwned_(q.created_by, ctx)) throw new Error('Soal ini milik guru lain.');
  var c = pub_(q); delete c.id; delete c.created_at; c.created_by = ctx.uid; c.difficulty_index = null; c.discrimination_index = null; c.quality_status = '';
  return pub_(dbInsert_('questions', c));
}

/* ------------------------------------------------------------------ */
/*  7. AI QUESTION GENERATOR (Gemini) — TKA / HOTS                     */
/* ------------------------------------------------------------------ */
function aiPlan_(p) {
  var total = Math.max(1, Math.min(60, Number(p.total) || 0)), per = Math.max(1, Math.min(5, Number(p.per_stimulus) || 3));
  var counts = {};
  if (p.mode === 'MANUAL') {
    QTYPES_.forEach(function (t) { counts[t] = Math.max(0, Number((p.counts || {})[t]) || 0); });
    total = QTYPES_.reduce(function (a, t) { return a + counts[t]; }, 0);
    if (!total) throw new Error('Tentukan jumlah soal minimal 1.');
  } else { // MODE CAMPUR: proporsi seimbang 5 model
    var share = { PG_BIASA: 0.30, PG_KOMPLEKS: 0.20, RELEVAN_TIDAK: 0.15, BENAR_SALAH: 0.15, URAIAN: 0.20 }, used = 0, rem = [];
    QTYPES_.forEach(function (t) { var raw = total * share[t]; counts[t] = Math.floor(raw); used += counts[t]; rem.push({ t: t, r: raw - counts[t] }); });
    rem.sort(function (a, b) { return b.r - a.r; });
    for (var i = 0; used < total; i++, used++) counts[rem[i % rem.length].t]++;
    if (total >= 5) QTYPES_.forEach(function (t) { if (!counts[t]) { var big = QTYPES_.slice().sort(function (a, b) { return counts[b] - counts[a]; })[0]; counts[big]--; counts[t]++; } });
  }
  var list = [];
  QTYPES_.forEach(function (t) { for (var i = 0; i < counts[t]; i++) list.push(t); });
  var nBlocks = Math.ceil(total / per), blocks = [];
  for (var b = 0; b < nBlocks; b++) blocks.push([]);
  list.forEach(function (t, i) { blocks[i % nBlocks].push(t); });
  return { total: total, counts: counts, blocks: blocks.map(function (b, i) { return { index: i, types: b }; }).filter(function (b) { return b.types.length; }) };
}

function aiSystemPrompt_(minWords) {
  return [
    'Anda adalah pakar penyusun soal asesmen Kurikulum Merdeka dan TKA (Tes Kemampuan Akademik) jenjang SMP/MTs, sekaligus ahli psikometri dan penulis kisi-kisi standar Kemendikdasmen.',
    'ATURAN WAJIB:',
    '1. Keluaran HANYA JSON valid sesuai skema. Tanpa markdown, tanpa komentar.',
    '2. "stimulus.content" adalah wacana kontekstual (studi kasus / data / berita / percobaan) berjumlah MINIMAL ' + minWords + ' kata. Hitung cermat; targetkan ' + Math.round(minWords * 1.1) + ' kata. Boleh memuat data sederhana dalam kalimat.',
    '3. Seluruh soal berbasis wacana, menuntut penalaran tingkat tinggi (analisis, evaluasi, mencipta), BUKAN hafalan.',
    '4. PG_BIASA: opsi A-D, tepat satu benar, pengecoh logis dan homogen, panjang opsi seimbang, sebar posisi kunci.',
    '5. PG_KOMPLEKS: opsi A-E, 2 atau 3 jawaban benar (answer_key.correct berupa array).',
    '6. RELEVAN_TIDAK: 3-4 pernyataan; kunci tiap pernyataan "RELEVAN" atau "TIDAK_RELEVAN"; campurkan kunci.',
    '7. BENAR_SALAH: 3-4 pernyataan; kunci tiap pernyataan "BENAR" atau "SALAH"; campurkan kunci.',
    '8. URAIAN: pertanyaan terbuka bernalar; "scoring_rubric" berisi pedoman skor bertingkat (jumlah skor = max_score); "answer_key.answer" berisi jawaban model.',
    '9. "question_indicator" memakai kaidah ABCD (Audience, Behavior, Condition, Degree), contoh: "Disajikan teks tentang ..., peserta didik dapat menganalisis ... dengan tepat."',
    '10. Wajib isi cp_text, tp_text, material_topic, explanation (pembahasan alasan jawaban), dan cognitive_level (L3_C4 / L3_C5 / L3_C6).',
    '11. Bahasa Indonesia baku, netral, tanpa SARA, sesuai usia SMP.'
  ].join('\n');
}
function aiUserPrompt_(s) {
  var schema = '{"stimulus":{"title":"...","content":"..."},"questions":[' +
    '{"question_type":"PG_BIASA","question_text":"...","options":{"A":"","B":"","C":"","D":""},"answer_key":{"correct":"B"},"explanation":"...","scoring_rubric":"","cp_text":"...","tp_text":"...","material_topic":"...","question_indicator":"...","cognitive_level":"L3_C4","max_score":1},' +
    '{"question_type":"PG_KOMPLEKS","question_text":"...","options":{"A":"","B":"","C":"","D":"","E":""},"answer_key":{"correct":["A","C"]},...},' +
    '{"question_type":"BENAR_SALAH","question_text":"...","options":{"statements":[{"id":1,"text":""},{"id":2,"text":""},{"id":3,"text":""}]},"answer_key":{"answers":{"1":"BENAR","2":"SALAH","3":"BENAR"}},...},' +
    '{"question_type":"RELEVAN_TIDAK","options":{"statements":[...]},"answer_key":{"answers":{"1":"RELEVAN","2":"TIDAK_RELEVAN"}},...},' +
    '{"question_type":"URAIAN","options":{},"answer_key":{"answer":"..."},"scoring_rubric":"...","max_score":4,...}]}';
  return 'Buat SATU wacana dan ' + s.types.length + ' butir soal berdasarkan wacana tersebut.\n' +
    '- Mata pelajaran: ' + s.subject + '\n- Kelas/Fase: ' + s.grade + '\n- Capaian Pembelajaran / Topik: ' + (s.cp || s.topic) + '\n- Materi: ' + s.topic +
    '\n- Level kognitif: ' + s.level + '\n- Panjang wacana minimal: ' + s.min_words + ' kata' +
    (s.extra ? '\n- Catatan guru: ' + s.extra : '') +
    '\n- Urutan tipe soal yang WAJIB dibuat: ' + s.types.join(', ') +
    '\n\nFormat keluaran (ikuti persis struktur kunci ini):\n' + schema;
}

/** Model bawaan terbaru. Nilai lama (seri 1.x / 2.x) otomatis dialihkan karena sudah ditutup Google. */
var GEMINI_DEFAULT_ = 'gemini-3.8-flash';
function geminiModel_() {
  var m = String(getSetting_('gemini_model', '') || '').trim();
  if (!m || /^gemini-(1|2)(\.|-)/.test(m)) return GEMINI_DEFAULT_;
  return m;
}
function callGemini_(system, prompt, jsonMode) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('API Key Gemini belum diatur. Buka menu Pengaturan (admin) atau jalankan setGeminiApiKey() di setup.gs.');
  aiQuotaCheck_();   // setiap panggilan AI dihitung dan dibatasi
  var body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.8, maxOutputTokens: 8192, responseMimeType: jsonMode ? 'application/json' : 'text/plain' }
  };
  // Urutan percobaan: model pilihan -> model bawaan -> alias "latest" (bila model dihentikan, galat 404)
  var candidates = [geminiModel_(), GEMINI_DEFAULT_, 'gemini-flash-latest'].filter(function (m, i, a) { return a.indexOf(m) === i; });
  var res, code, json, lastErr = '';
  for (var c = 0; c < candidates.length; c++) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + candidates[c] + ':generateContent', tries = 0;
    do {
      res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
      code = res.getResponseCode();
      if (code === 429 || code >= 500) Utilities.sleep(2500 * (tries + 1));
    } while ((code === 429 || code >= 500) && ++tries < 3);
    json = {}; try { json = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
    if (code === 200) {
      if (candidates[c] !== geminiModel_()) { try { setSetting_('gemini_model', candidates[c]); } catch (e) {} } // simpan model yang berhasil
      break;
    }
    lastErr = 'Gemini error ' + code + ' (' + candidates[c] + '): ' + ((json.error && json.error.message) || 'tidak diketahui');
    if (code !== 404 && code !== 400) break; // hanya model tak tersedia yang dicoba ulang dengan model lain
  }
  if (code !== 200) throw new Error(lastErr);
  var parts = (((json.candidates || [])[0] || {}).content || {}).parts || [];
  var text = parts.filter(function (x) { return !x.thought && x.text; }).map(function (x) { return x.text; }).join('');
  if (!text) throw new Error('Gemini tidak mengembalikan teks (mungkin diblokir filter). Coba ubah topik.');
  return text;
}
function parseJson_(text) {
  var t = String(text).replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch (e) {
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new Error('Format JSON dari AI tidak valid. Coba generate ulang.');
  }
}
function normQ_(raw, type, spec) {
  var o = raw.options || {}, k = raw.answer_key || {}, q = {
    question_type: type, question_text: String(raw.question_text || '').trim(), explanation_text: String(raw.explanation || raw.explanation_text || ''),
    scoring_rubric: String(raw.scoring_rubric || ''), cp_text: String(raw.cp_text || spec.cp || ''), tp_text: String(raw.tp_text || ''),
    material_topic: String(raw.material_topic || spec.topic || ''), question_indicator: String(raw.question_indicator || ''),
    cognitive_level: ['L3_C4', 'L3_C5', 'L3_C6', 'L2', 'L1', 'TKA'].indexOf(raw.cognitive_level) >= 0 ? raw.cognitive_level : (spec.level || 'L3_C4'),
    max_score: Number(raw.max_score) > 0 ? Number(raw.max_score) : QDEF_SCORE_[type]
  };
  if (type === 'PG_BIASA') {
    q.options_json = { A: String(o.A || ''), B: String(o.B || ''), C: String(o.C || ''), D: String(o.D || '') };
    q.answer_key_json = { correct: String(k.correct || '').toUpperCase().charAt(0) };
  } else if (type === 'PG_KOMPLEKS') {
    q.options_json = {}; ['A', 'B', 'C', 'D', 'E'].forEach(function (x) { if (o[x]) q.options_json[x] = String(o[x]); });
    var c = Array.isArray(k.correct) ? k.correct : String(k.correct || '').split(/[,\s]+/);
    q.answer_key_json = { correct: c.map(function (x) { return String(x).toUpperCase().charAt(0); }).filter(function (x) { return x; }) };
  } else if (type === 'BENAR_SALAH' || type === 'RELEVAN_TIDAK') {
    var st = (o.statements || []).map(function (s, i) { return { id: Number(s.id) || i + 1, text: String(s.text || '') }; });
    q.options_json = { statements: st };
    var ans = {}; st.forEach(function (s) {
      var v = String((k.answers || {})[s.id] || '').toUpperCase().replace(/[\s-]/g, '_');
      if (type === 'RELEVAN_TIDAK' && v === 'TIDAK RELEVAN') v = 'TIDAK_RELEVAN';
      ans[s.id] = v;
    });
    q.answer_key_json = { answers: ans };
  } else { q.options_json = {}; q.answer_key_json = { answer: String(k.answer || raw.answer || '') }; }
  return q;
}

function aiBlock_(p, ctx) {
  var spec = p.spec || {};
  var min = Number(spec.min_words) || 100;
  var types = (spec.types || []).filter(function (t) { return QTYPES_.indexOf(t) >= 0; });
  if (!types.length) throw new Error('Tidak ada tipe soal pada blok ini.');
  spec.types = types;
  if (!spec.subject || !(spec.topic || spec.cp)) throw new Error('Mapel dan topik/CP wajib diisi.');
  var data = parseJson_(callGemini_(aiSystemPrompt_(min), aiUserPrompt_(spec), true));
  var stim = data.stimulus || {}, content = String(stim.content || stim.content_text || '').trim(), tries = 0;
  // Word-count guardrail: perpanjang otomatis jika kurang dari batas minimal
  while (words_(content) < min && tries < 2) {
    content = callGemini_('Anda editor naskah pendidikan berbahasa Indonesia baku.',
      'Perpanjang dan perkaya teks berikut hingga MINIMAL ' + Math.round(min * 1.1) + ' kata (saat ini ' + words_(content) + ' kata) tanpa mengubah fakta, data, dan makna agar soal tetap sahih. Keluarkan HANYA teks hasilnya.\n\nTEKS:\n' + content, false).trim();
    tries++;
  }
  var qs = (data.questions || []).map(function (r, i) { return normQ_(r, types[i] || r.question_type, spec); });
  qs.forEach(function (q, i) { if (QTYPES_.indexOf(q.question_type) < 0) q.question_type = types[i] || 'PG_BIASA'; });
  return {
    stimulus: { title: String(stim.title || 'Wacana'), content_text: content, word_count: words_(content), cognitive_level: spec.level || '', min_words: min, ok: words_(content) >= min },
    questions: qs
  };
}

/* ------------------------------------------------------------------ */
/*  8. PAKET UJIAN                                                     */
/* ------------------------------------------------------------------ */
function randToken_() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 6; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return s; }

function tokenFor_(pkg, offset) {
  var iv = Number(pkg.token_interval) || 0;
  if (iv <= 0) return String(pkg.token || '').toUpperCase();
  var w = Math.floor(Date.now() / (iv * 60000)) + (offset || 0);
  var secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET') || 'smartedu';
  var sig = Utilities.computeHmacSha256Signature(pkg.id + ':' + w, secret), a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < 6; i++) s += a.charAt((sig[i] & 0xff) % a.length);
  return s;
}
function requirePkg_(id, ctx, forWrite) {
  var pkg = dbGet_('exam_packages', id);
  if (!pkg) throw new Error('Paket ujian tidak ditemukan.');
  if (forWrite) requireOwnerOrAdmin_(pkg.created_by, ctx, 'Hanya pembuat paket atau admin yang dapat mengubah.');
  else if (!canReadOwned_(pkg.created_by, ctx)) throw new Error('Akses ditolak: paket ujian ini milik guru lain.');
  return pkg;
}
function pkgToken_(p, ctx) {
  var pkg = ctx ? requirePkg_(p.id, ctx, false) : dbGet_('exam_packages', p.id);
  if (!pkg) throw new Error('Paket tidak ditemukan.');
  var iv = Number(pkg.token_interval) || 0, left = iv > 0 ? Math.ceil(iv * 60 - ((Date.now() / 1000) % (iv * 60))) : 0;
  return { token: tokenFor_(pkg, 0), expires_in: left, interval: iv };
}
function pkgList_(p, ctx) {
  var sm = mapBy_('subjects'), cm = mapBy_('classes'), um = mapBy_('users'), qn = {}, sn = {};
  var tid = scopeTeacher_(p, ctx), per = reqPeriod_(p);
  dbAll_('exam_package_questions').forEach(function (i) { qn[i.package_id] = (qn[i.package_id] || 0) + 1; });
  dbAll_('exam_sessions').forEach(function (s) { sn[s.package_id] = (sn[s.package_id] || 0) + 1; });
  return dbWhere_('exam_packages', function (k) {
    return matchPeriod_(k.academic_year, k.semester, per) && (isSupervisor_(ctx) ? (!tid || k.created_by === tid) : k.created_by === ctx.uid);
  })
    .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); })
    .map(function (k) {
      var o = pub_(k);
      o.subject_name = (sm[k.subject_id] || {}).name || '-';
      o.teacher_name = (um[k.created_by] || {}).name || '-';
      o.class_names = k.class_id ? String(k.class_id).split(',').map(function (id) { return (cm[id.trim()] || {}).name || '?'; }).join(', ') : 'Semua kelas';
      o.q_count = qn[k.id] || 0; o.sessions = sn[k.id] || 0;
      o.can_edit = !per.is_archive && (isAdmin_(ctx) || (ctx.role === 'GURU' && k.created_by === ctx.uid));
      return o;
    });
}
function pkgGet_(p, ctx) {
  var pkg = ctx ? requirePkg_(p.id, ctx, false) : dbGet_('exam_packages', p.id);
  if (!pkg) throw new Error('Paket tidak ditemukan.');
  var st = mapBy_('stimuli'), qm = mapBy_('questions');
  var items = dbWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; })
    .sort(function (a, b) { return a.order_number - b.order_number; })
    .map(function (i) {
      var q = qm[i.question_id]; if (!q) return null;
      var o = pub_(q); o.weight_score = i.weight_score; o.order_number = i.order_number;
      o.stimulus_title = q.stimulus_id && st[q.stimulus_id] ? st[q.stimulus_id].title : '';
      return o;
    }).filter(function (x) { return x; });
  var outPkg = pub_(pkg);
  outPkg.can_edit = !reqPeriod_().is_archive && (!ctx || isAdmin_(ctx) || (ctx.role === 'GURU' && pkg.created_by === ctx.uid));
  return { pkg: outPkg, items: items };
}
function pkgSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var k = p.pkg || {}, items = p.items || [];
  if (!String(k.title || '').trim() || !k.subject_id) throw new Error('Judul dan mapel wajib diisi.');
  if (!(Number(k.duration_minutes) > 0)) throw new Error('Durasi harus lebih dari 0 menit.');
  var cur = k.id ? dbGet_('exam_packages', k.id) : null;
  if (cur && ctx.role !== 'ADMIN' && cur.created_by !== ctx.uid) throw new Error('Hanya pembuat paket yang dapat mengubah.');
  if (cur && dbWhere_('exam_sessions', function (s) { return s.package_id === cur.id; }).length && p.items_changed) throw new Error('Paket sudah memiliki peserta; soal tidak dapat diubah. Hapus hasil dahulu.');
  var per = reqPeriod_(p);
  ensureCol_('exam_packages', 'academic_year'); ensureCol_('exam_packages', 'semester');
  return withLock_(function () {
    var data = {
      academic_year: (cur && normYear_(cur.academic_year)) || per.academic_year,
      semester: (cur && normSem_(cur.semester)) || per.semester,
      title: k.title, subject_id: k.subject_id, class_id: k.class_id || '', exam_type: k.exam_type || 'PH', duration_minutes: Number(k.duration_minutes),
      kkm: Number(k.kkm) || 75, token: (k.token || (cur && cur.token) || randToken_()).toUpperCase(), token_interval: Number(k.token_interval) || 0,
      start_at: k.start_at || '', end_at: k.end_at || '', status: k.status || 'DRAFT', shuffle_questions: !!k.shuffle_questions, shuffle_options: !!k.shuffle_options,
      max_violations: Number(k.max_violations) || 3, show_result: !!k.show_result
    };
    var saved;
    if (cur) saved = dbUpdate_('exam_packages', cur.id, data); else { data.created_by = ctx.uid; saved = dbInsert_('exam_packages', data); }
    if (p.items_changed || !cur) {
      dbDeleteWhere_('exam_package_questions', function (i) { return i.package_id === saved.id; });
      dbInsertMany_('exam_package_questions', items.map(function (it, n) { return { package_id: saved.id, question_id: it.question_id, weight_score: Number(it.weight_score) || 1, order_number: n + 1 }; }));
    }
    log_(ctx, 'SIMPAN_PAKET', data.title);
    return pub_(saved);
  });
}
function pkgStatus_(p, ctx) {
  requirePkg_(p.id, ctx, true);
  if (['DRAFT', 'AKTIF', 'SELESAI'].indexOf(p.status) < 0) throw new Error('Status tidak valid.');
  dbUpdate_('exam_packages', p.id, { status: p.status });
  log_(ctx, 'STATUS_PAKET', p.status);
  return true;
}
function pkgDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var pkg = dbGet_('exam_packages', p.id);
  if (!pkg) return true;
  if (ctx.role !== 'ADMIN' && pkg.created_by !== ctx.uid) throw new Error('Hanya pembuat paket yang dapat menghapus.');
  var sess = dbWhere_('exam_sessions', function (s) { return s.package_id === pkg.id; });
  if (sess.length && !p.force) throw new Error('Paket sudah memiliki ' + sess.length + ' peserta. Konfirmasi hapus beserta hasilnya.');
  withLock_(function () {
    var sset = {}; sess.forEach(function (s) { sset[s.id] = true; });
    dbDeleteWhere_('student_answers', function (a) { return sset[a.session_id]; });
    dbDeleteWhere_('exam_sessions', function (s) { return s.package_id === pkg.id; });
    dbDeleteWhere_('remedial_programs', function (r) { return r.package_id === pkg.id; });
    dbDeleteWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; });
    dbDelete_('exam_packages', pkg.id);
  });
  log_(ctx, 'HAPUS_PAKET', pkg.title);
  return true;
}
/** Ambil soal acak (mempertahankan grup stimulus agar wacana tidak terpisah). */
function pkgPick_(p, ctx) {
  requireNotKepsek_(ctx);
  var count = Math.max(1, Number(p.count) || 10), exclude = {};
  (p.exclude || []).forEach(function (id) { exclude[id] = true; });
  var pool = dbWhere_('questions', function (q) {
    return (isSupervisor_(ctx) || !ctx || q.created_by === ctx.uid) && !exclude[q.id] && (!p.subject_id || q.subject_id === p.subject_id) && (!p.types || !p.types.length || p.types.indexOf(q.question_type) >= 0) && (!p.level || q.cognitive_level === p.level);
  });
  var groups = {}, singles = [];
  pool.forEach(function (q) { if (q.stimulus_id) (groups[q.stimulus_id] || (groups[q.stimulus_id] = [])).push(q); else singles.push(q); });
  var units = Object.keys(groups).map(function (k) { return groups[k]; }).concat(singles.map(function (q) { return [q]; }));
  units = shuffle_(units, Math.random);
  var picked = [];
  units.forEach(function (u) { if (picked.length + u.length <= count) picked = picked.concat(u); });
  if (picked.length < count) units.forEach(function (u) { u.forEach(function (q) { if (picked.length < count && picked.indexOf(q) < 0) picked.push(q); }); });
  return pubAll_(picked);
}
function shuffle_(arr, rnd) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function rng_(seed) {
  var h = 2166136261; seed = String(seed);
  for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  var a = h >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ------------------------------------------------------------------ */
/*  9. DOKUMEN ASESMEN (Kisi-Kisi, Kartu Soal, Kunci) & GOOGLE FORM    */
/* ------------------------------------------------------------------ */
var LEVEL_LABEL_ = { L1: 'L1 (Pemahaman)', L2: 'L2 (Penerapan)', L3_C4: 'L3 - C4 (Menganalisis)', L3_C5: 'L3 - C5 (Mengevaluasi)', L3_C6: 'L3 - C6 (Mencipta)', TKA: 'TKA (Penalaran)' };
var TYPE_LABEL_ = { PG_BIASA: 'Pilihan Ganda', PG_KOMPLEKS: 'PG Kompleks', RELEVAN_TIDAK: 'Relevan / Tidak Relevan', BENAR_SALAH: 'Benar / Salah', URAIAN: 'Uraian' };

function keyText_(q) {
  var k = q.answer_key_json || {};
  if (q.question_type === 'PG_BIASA') return k.correct || '';
  if (q.question_type === 'PG_KOMPLEKS') return (k.correct || []).join(', ');
  if (q.question_type === 'URAIAN') return k.answer || '';
  return Object.keys(k.answers || {}).map(function (i) { return i + '=' + k.answers[i]; }).join('; ');
}
function questionBody_(q) {
  var o = q.options_json || {}, lines = [q.question_text];
  if (q.question_type === 'PG_BIASA' || q.question_type === 'PG_KOMPLEKS') Object.keys(o).forEach(function (x) { lines.push(x + '. ' + o[x]); });
  else if (o.statements) o.statements.forEach(function (s) { lines.push(s.id + '. ' + s.text); });
  return lines.join('\n');
}
function groupByStimulus_(list) {
  var seen = {}, out = [];
  list.forEach(function (q) {
    if (!q.stimulus_id) { out.push(q); return; }
    if (seen[q.stimulus_id]) return; seen[q.stimulus_id] = true;
    list.forEach(function (x) { if (x.stimulus_id === q.stimulus_id) out.push(x); });
  });
  return out;
}
function packageQuestions_(p, ctx) {
  if (p.package_id) return pkgGet_({ id: p.package_id }, ctx).items;
  var qm = mapBy_('questions'), tid = ctx ? scopeTeacher_(p, ctx) : '';
  if (p.set_name !== undefined && p.set_name !== null && !(p.question_ids && p.question_ids.length)) {   // seluruh soal dalam satu paket bank
    var nm = p.set_name === '__none' ? '' : String(p.set_name).trim();
    return groupByStimulus_(pubAll_(dbWhere_('questions', function (q) {
      if (ctx && !canReadOwned_(q.created_by, ctx)) return false;
      if (ctx && isSupervisor_(ctx) && tid && q.created_by !== tid) return false;
      return String(q.set_name || '').trim() === nm && (!p.subject_id || q.subject_id === p.subject_id);
    })));
  }
  return groupByStimulus_((p.question_ids || []).map(function (id) { return qm[id]; }).filter(function (x) { return x && (!ctx || canReadOwned_(x.created_by, ctx)); }).map(pub_));
}
/** Ekspor Google Docs ke DOCX/PDF lewat URL ekspor resmi (dipakai docExport_ dan testDocExport di setup.gs). */
function exportDocBytes_(docId, ext) {
  var resp = UrlFetchApp.fetch('https://docs.google.com/document/d/' + docId + '/export?format=' + ext, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) throw new Error('Ekspor dokumen gagal (HTTP ' + resp.getResponseCode() + '). Jalankan authorizeAll() lalu terbitkan ulang Web App.');
  return resp.getContent();
}

function docExport_(p, ctx) {
  var qs = packageQuestions_(p, ctx);
  if (!qs.length) throw new Error('Tidak ada soal untuk dicetak.');
  var kind = p.kind || 'KISI', school = dbAll_('school_profiles')[0] || {}, st = mapBy_('stimuli'), sm = mapBy_('subjects');
  var subj = (sm[qs[0].subject_id] || {}).name || '', title = p.title || 'Perangkat Asesmen';
  var doc = DocumentApp.create('tmp-' + uid_()), body = doc.getBody();
  body.clear(); body.setMarginTop(36); body.setMarginBottom(36); body.setMarginLeft(42); body.setMarginRight(42);
  if (kind === 'KISI') { body.setPageWidth(841.89); body.setPageHeight(595.28); }
  function para(t, o) {
    o = o || {}; var x = body.appendParagraph(t); x.setAlignment(o.center ? DocumentApp.HorizontalAlignment.CENTER : DocumentApp.HorizontalAlignment.LEFT);
    x.setBold(!!o.bold); x.setFontSize(o.size || 11); x.setSpacingAfter(o.after === undefined ? 2 : o.after); return x;
  }
  function style(tbl, size) { var s = {}; s[DocumentApp.Attribute.FONT_SIZE] = size || 9; tbl.setAttributes(s); }
  function head(tbl) { var r = tbl.getRow(0); for (var i = 0; i < r.getNumCells(); i++) { r.getCell(i).setBackgroundColor('#e0e7ff'); r.getCell(i).editAsText().setBold(true); } }
  // Kop: logo kabupaten (kiri) | nama & alamat (tengah) | logo sekolah (kanan)
  var hd = body.appendTable([['', '', '']]);
  hd.setBorderWidth(0);
  var mid = kind === 'KISI' ? 618 : 371;
  hd.setColumnWidth(0, 70); hd.setColumnWidth(1, mid); hd.setColumnWidth(2, 70);
  function logoTo(cell, b64, align) {
    if (!b64) return;
    try {
      var img = cell.appendImage(Utilities.newBlob(Utilities.base64Decode(b64), 'image/png', 'logo.png'));
      var w = img.getWidth(), h = img.getHeight();
      img.setHeight(60).setWidth(Math.round(60 * w / h));
      img.getParent().asParagraph().setAlignment(align);
    } catch (e) {}
  }
  var lg = p.logos || {};
  logoTo(hd.getCell(0, 0), lg.left, DocumentApp.HorizontalAlignment.LEFT);
  logoTo(hd.getCell(0, 2), lg.right, DocumentApp.HorizontalAlignment.RIGHT);
  var mc = hd.getCell(0, 1); mc.clear();
  var n1 = mc.appendParagraph((school.school_name || 'NAMA SEKOLAH').toUpperCase()); n1.setAlignment(DocumentApp.HorizontalAlignment.CENTER); n1.setBold(true); n1.setFontSize(14); n1.setSpacingAfter(0);
  var n2 = mc.appendParagraph((school.address || '') + (school.npsn ? '  •  NPSN: ' + school.npsn : '')); n2.setAlignment(DocumentApp.HorizontalAlignment.CENTER); n2.setBold(false); n2.setFontSize(9);
  body.appendHorizontalRule();
  var titles = { KISI: 'KISI-KISI PENULISAN SOAL', KARTU: 'KARTU SOAL', KUNCI: 'KUNCI JAWABAN DAN PEDOMAN PENSKORAN', NASKAH: 'NASKAH SOAL', NASKAH_KUNCI: 'NASKAH SOAL DAN KUNCI JAWABAN' };
  para(titles[kind] + ' — ' + title, { center: true, bold: true, size: 12, after: 4 });
  para('Mata Pelajaran : ' + subj + '     Tahun Ajaran : ' + (school.academic_year || '') + '     Jumlah Soal : ' + qs.length, { size: 10, after: 8 });
  if (kind === 'KISI') {
    var rows = [['No', 'Capaian Pembelajaran', 'Tujuan Pembelajaran', 'Materi Pokok', 'Indikator Soal', 'Level Kognitif', 'Bentuk Soal', 'No. Soal']];
    qs.forEach(function (q, i) { rows.push([String(i + 1), q.cp_text || '-', q.tp_text || '-', q.material_topic || '-', q.question_indicator || '-', LEVEL_LABEL_[q.cognitive_level] || q.cognitive_level, TYPE_LABEL_[q.question_type], String(i + 1)]); });
    var t = body.appendTable(rows); style(t, 8.5); head(t);
  } else if (kind === 'KARTU') {
    qs.forEach(function (q, i) {
      var s = q.stimulus_id ? st[q.stimulus_id] : null;
      var rows = [
        ['KARTU SOAL No. ' + (i + 1), school.school_name || ''], ['Mata Pelajaran', subj], ['Capaian Pembelajaran', q.cp_text || '-'], ['Tujuan Pembelajaran', q.tp_text || '-'],
        ['Materi', q.material_topic || '-'], ['Indikator Soal', q.question_indicator || '-'], ['Level Kognitif', LEVEL_LABEL_[q.cognitive_level] || q.cognitive_level],
        ['Bentuk Soal', TYPE_LABEL_[q.question_type]], ['Rumusan Butir Soal', (s ? '[WACANA] ' + s.title + '\n' + s.content_text + '\n\n' : '') + questionBody_(q)],
        ['Kunci Jawaban', keyText_(q)], ['Skor Maksimal', String(q.weight_score || q.max_score || 1)]
      ];
      var t = body.appendTable(rows); style(t, 9.5);
      t.getCell(0, 0).setBackgroundColor('#e0e7ff'); t.getCell(0, 1).setBackgroundColor('#e0e7ff'); t.getCell(0, 0).editAsText().setBold(true);
      for (var r = 1; r < rows.length; r++) { t.getCell(r, 0).editAsText().setBold(true); t.getCell(r, 0).setWidth(120); }
      if (i < qs.length - 1) body.appendPageBreak();
    });
  } else if (kind === 'NASKAH' || kind === 'NASKAH_KUNCI') {
    var withKey = kind === 'NASKAH_KUNCI', lastSt = null, no = 0;
    if (!withKey) {
      var idt = body.appendTable([['Nama : ........................................', 'Kelas / No. Absen : ....................'], ['Hari / Tanggal : ..............................', 'Waktu : ........ menit']]);
      idt.setBorderWidth(0); style(idt, 10);
      para('Petunjuk: Bacalah setiap wacana dengan cermat, lalu kerjakan soal sesuai petunjuk pada tiap bentuk soal.', { size: 10, after: 8 });
    }
    qs.forEach(function (q) {
      if (q.stimulus_id && q.stimulus_id !== lastSt && st[q.stimulus_id]) {
        para('Wacana: ' + st[q.stimulus_id].title, { bold: true, size: 11, after: 2 });
        para(st[q.stimulus_id].content_text, { size: 11, after: 8 });
      }
      lastSt = q.stimulus_id || null; no++;
      var hint = q.question_type === 'PG_KOMPLEKS' ? ' (pilih lebih dari satu jawaban)' : (q.question_type === 'BENAR_SALAH' ? ' (tentukan Benar atau Salah)' : (q.question_type === 'RELEVAN_TIDAK' ? ' (tentukan Relevan atau Tidak Relevan)' : ''));
      para(no + '. ' + q.question_text + hint, { size: 11, after: 3 });
      var o = q.options_json || {};
      if (q.question_type === 'PG_BIASA' || q.question_type === 'PG_KOMPLEKS') {
        Object.keys(o).forEach(function (x) { var pp = para(x + '. ' + o[x], { size: 11, after: 0 }); pp.setIndentStart(24); });
      } else if (o.statements) {
        var cols = q.question_type === 'BENAR_SALAH' ? ['Benar', 'Salah'] : ['Relevan', 'Tidak Relevan'];
        var tt = body.appendTable([['No', 'Pernyataan', cols[0], cols[1]]].concat(o.statements.map(function (s) { return [String(s.id), s.text, '\u2610', '\u2610']; })));
        style(tt, 10); head(tt);
      } else { para('', { after: 0 }); para('', { after: 0 }); para('', { after: 0 }); }
      if (withKey) {
        para('Kunci: ' + keyText_(q), { bold: true, size: 10, after: 0 });
        if (q.explanation_text) para('Pembahasan: ' + q.explanation_text, { size: 10, after: 0 });
        if (q.question_type === 'URAIAN' && q.scoring_rubric) para('Pedoman skor: ' + q.scoring_rubric, { size: 10, after: 0 });
      }
      para('', { size: 6, after: 4 });
    });
  } else {
    var rk = [['No', 'Bentuk', 'Kunci Jawaban', 'Pembahasan', 'Pedoman Penskoran', 'Skor']];
    qs.forEach(function (q, i) {
      var rub = q.question_type === 'URAIAN' ? (q.scoring_rubric || '-') : (q.question_type === 'PG_BIASA' ? 'Benar = skor penuh; salah = 0' : 'Skor parsial proporsional terhadap jumlah pilihan/pernyataan yang benar');
      rk.push([String(i + 1), TYPE_LABEL_[q.question_type], keyText_(q), q.explanation_text || '-', rub, String(q.weight_score || q.max_score || 1)]);
    });
    var tk = body.appendTable(rk); style(tk, 9); head(tk);
  }
  body.appendParagraph('');
  if (kind !== 'NASKAH') {
  var sig = body.appendTable([[ 'Mengetahui,\nKepala Sekolah\n\n\n\n' + (school.headmaster_name || '................') + '\nNIP. ' + (school.headmaster_nip || '................'), '' + (school.city || '') + ', ' + today_() + '\nGuru Mata Pelajaran\n\n\n\n' + ctx.name ]]);
  style(sig, 10); sig.setBorderWidth(0);
  }
  doc.saveAndClose();
  var file = DriveApp.getFileById(doc.getId());
  var fmt = p.format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var bytes;
  try { bytes = exportDocBytes_(doc.getId(), p.format === 'pdf' ? 'pdf' : 'docx'); } finally { file.setTrashed(true); }
  var b64 = Utilities.base64Encode(bytes);
  log_(ctx, 'CETAK_' + kind, title);
  return { name: kind + '_' + title.replace(/[^\w\-]+/g, '_') + (p.format === 'pdf' ? '.pdf' : '.docx'), mime: fmt, b64: b64 };
}

function formExport_(p, ctx) {
  requireNotKepsek_(ctx);
  var d = pkgGet_({ id: p.package_id }, ctx), pkg = d.pkg, st = mapBy_('stimuli');
  requireOwnerOrAdmin_(pkg.created_by, ctx, 'Hanya pembuat paket atau admin yang dapat mengekspor Form.');
  if (!d.items.length) throw new Error('Paket belum berisi soal.');
  var form = FormApp.create(pkg.title);
  form.setDescription('Durasi ' + pkg.duration_minutes + ' menit. KKM ' + pkg.kkm + '. Kerjakan dengan jujur.');
  form.setIsQuiz(true); form.setShuffleQuestions(!!pkg.shuffle_questions);
  form.setConfirmationMessage('Jawaban Anda telah direkam. Terima kasih.');
  form.addTextItem().setTitle('Nama Lengkap').setRequired(true);
  form.addTextItem().setTitle('Kelas / Nomor Absen').setRequired(true);
  var n = 1, lastStim = null;
  d.items.forEach(function (q) {
    if (q.stimulus_id && q.stimulus_id !== lastStim && st[q.stimulus_id]) {
      form.addPageBreakItem().setTitle('Wacana: ' + st[q.stimulus_id].title).setHelpText(st[q.stimulus_id].content_text);
    }
    lastStim = q.stimulus_id || null;
    var title = n + '. ' + q.question_text, pts = Math.max(1, Math.round(q.weight_score || q.max_score || 1)), o = q.options_json || {}, k = q.answer_key_json || {};
    if (q.question_type === 'PG_BIASA') {
      var it = form.addMultipleChoiceItem().setTitle(title).setPoints(pts).setRequired(true);
      it.setChoices(['A', 'B', 'C', 'D'].map(function (x) { return it.createChoice(x + '. ' + o[x], k.correct === x); }));
      if (q.explanation_text) it.setFeedbackForIncorrect(FormApp.createFeedback().setText(q.explanation_text).build());
    } else if (q.question_type === 'PG_KOMPLEKS') {
      var cb = form.addCheckboxItem().setTitle(title + ' (pilih lebih dari satu)').setPoints(pts).setRequired(true);
      cb.setChoices(Object.keys(o).map(function (x) { return cb.createChoice(x + '. ' + o[x], (k.correct || []).indexOf(x) >= 0); }));
    } else if (q.question_type === 'BENAR_SALAH' || q.question_type === 'RELEVAN_TIDAK') {
      var g = form.addGridItem().setTitle(title).setRequired(true);
      var cols = q.question_type === 'BENAR_SALAH' ? ['BENAR', 'SALAH'] : ['RELEVAN', 'TIDAK RELEVAN'];
      g.setRows((o.statements || []).map(function (s) { return s.id + '. ' + s.text; })).setColumns(cols);
      g.setHelpText('Tentukan status tiap pernyataan. (Kunci guru: ' + keyText_(q) + ')');
    } else {
      var tx = form.addParagraphTextItem().setTitle(title).setPoints(pts).setRequired(true);
      if (q.scoring_rubric) tx.setHelpText('Pedoman penskoran (guru): ' + q.scoring_rubric);
    }
    n++;
  });
  try {
    var fid = PropertiesService.getScriptProperties().getProperty('UPLOAD_FOLDER_ID');
    if (fid) DriveApp.getFileById(form.getId()).moveTo(DriveApp.getFolderById(fid));
  } catch (e) {}
  dbUpdate_('exam_packages', pkg.id, { google_form_url: form.getPublishedUrl() });
  log_(ctx, 'EXPORT_GOOGLE_FORM', pkg.title);
  return { edit_url: form.getEditUrl(), published_url: form.getPublishedUrl(), note: 'Soal Benar/Salah & Relevan/Tidak Relevan (grid) tidak mendukung kunci otomatis pada Google Form; kunci dicantumkan pada teks bantuan.' };
}

/* ------------------------------------------------------------------ */
/*  10. CBT — SISI PESERTA (login, mulai, auto-save, anti-cheat)       */
/* ------------------------------------------------------------------ */
