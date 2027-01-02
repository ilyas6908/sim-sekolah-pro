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
    aiProvidersStatus: [AGS, aiProvidersStatus_], modulBankList: [AGS, modulBankList_], modulBankSave: [AG, modulBankSave_], modulBankDelete: [AG, modulBankDelete_], aiModulFree: [AG, aiModulFree_],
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

/** Model bawaan terbaru. Nilai lama (seri 1.x) otomatis dialihkan. */
var GEMINI_DEFAULT_ = 'gemini-2.5-flash';
function geminiModel_() {
  var sp = PropertiesService.getScriptProperties().getProperty('GEMINI_MODEL');
  var m = String(sp || getSetting_('gemini_model', '') || '').trim();
  if (!m || /^gemini-1(\.|-)/.test(m)) return GEMINI_DEFAULT_;
  return m;
}
function callGemini_(system, prompt, jsonMode) {
  return callAiMultiProvider_(system, prompt, jsonMode).text;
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
function studentExams_(p, ctx) {
  var st = dbGet_('students', ctx.sid);
  if (!st || st.is_blocked) throw new Error('Akun diblokir. Hubungi pengawas.');
  var sm = mapBy_('subjects'), now = Date.now(), sess = {}, schPer = schoolPeriod_();
  dbWhere_('exam_sessions', function (s) { return s.student_id === st.id; }).forEach(function (s) { sess[s.package_id] = s; });
  return dbWhere_('exam_packages', function (k) { return k.status !== 'DRAFT' && matchPeriod_(k.academic_year, k.semester, schPer) && csvHas_(k.class_id, st.class_id); }).map(function (k) {
    var s = sess[k.id], state = s ? (s.status === 'SELESAI' ? 'SELESAI' : (s.status === 'TERKUNCI' ? 'TERKUNCI' : 'BERLANGSUNG')) : 'BELUM';
    var avail = k.status === 'AKTIF', reason = '';
    if (state === 'BELUM') {
      if (k.status !== 'AKTIF') { avail = false; reason = 'Ujian sudah ditutup'; }
      else if (k.start_at && now < Date.parse(k.start_at)) { avail = false; reason = 'Belum dimulai'; }
      else if (k.end_at && now > Date.parse(k.end_at)) { avail = false; reason = 'Waktu pelaksanaan berakhir'; }
    }
    if (state === 'SELESAI' || state === 'TERKUNCI') avail = false;
    return { id: k.id, title: k.title, subject: (sm[k.subject_id] || {}).name || '-', exam_type: k.exam_type, duration: k.duration_minutes, start_at: k.start_at, end_at: k.end_at, state: state, available: avail, reason: reason, score: (s && s.status === 'SELESAI' && k.show_result) ? s.final_score : null, passed: (s && s.status === 'SELESAI' && k.show_result) ? s.is_passed : null };
  });
}

function buildOrder_(pkg, seed) {
  var rnd = rng_(seed), qm = mapBy_('questions');
  var items = dbWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; }).sort(function (a, b) { return a.order_number - b.order_number; });
  var groups = [], gi = {};
  items.forEach(function (i) {
    var q = qm[i.question_id]; if (!q) return;
    var gk = q.stimulus_id || ('_' + q.id);
    if (gi[gk] === undefined) { gi[gk] = groups.length; groups.push([]); }
    groups[gi[gk]].push(q);
  });
  if (pkg.shuffle_questions) groups = shuffle_(groups, rnd);
  var out = [];
  groups.forEach(function (g) {
    g.forEach(function (q) {
      var ks = Object.keys(q.options_json || {});
      if (pkg.shuffle_options && (q.question_type === 'PG_BIASA' || q.question_type === 'PG_KOMPLEKS')) ks = shuffle_(ks, rnd);
      out.push({ q: q.id, o: ks });
    });
  });
  return out;
}
function examPayload_(pkg, sess) {
  var qm = mapBy_('questions'), stm = mapBy_('stimuli'), stims = {};
  var qs = (sess.order_json || []).map(function (e) {
    var q = qm[e.q]; if (!q) return null;
    var o = q.options_json || {}, isPg = q.question_type === 'PG_BIASA' || q.question_type === 'PG_KOMPLEKS';
    var opts = isPg ? e.o.map(function (k) { return { key: k, text: o[k] }; }) : (o.statements || []).map(function (s) { return { id: s.id, text: s.text }; });
    if (q.stimulus_id && stm[q.stimulus_id]) stims[q.stimulus_id] = { title: stm[q.stimulus_id].title, content: stm[q.stimulus_id].content_text };
    return { id: q.id, type: q.question_type, text: q.question_text, stimulus_id: q.stimulus_id || '', options: opts, columns: q.question_type === 'BENAR_SALAH' ? ['BENAR', 'SALAH'] : (q.question_type === 'RELEVAN_TIDAK' ? ['RELEVAN', 'TIDAK_RELEVAN'] : null) };
  }).filter(function (x) { return x; });
  return {
    session: { id: sess.id, end_time: sess.end_time, status: sess.status, cheat_count: sess.cheat_count || 0 },
    pkg: { id: pkg.id, title: pkg.title, duration: pkg.duration_minutes, max_violations: pkg.max_violations, show_result: pkg.show_result },
    questions: qs, stimuli: stims, draft: sess.draft_json || {}, server_now: now_()
  };
}
function examStart_(p, ctx) {
  var pkg = dbGet_('exam_packages', p.package_id);
  if (!pkg || pkg.status !== 'AKTIF') throw new Error('Ujian belum dibuka atau sudah ditutup oleh guru.');
  var st = dbGet_('students', ctx.sid), dev = String(p.device_id || ''), now = Date.now();
  if (!st || st.is_blocked) throw new Error('Akun diblokir.');
  if (!csvHas_(pkg.class_id, st.class_id)) throw new Error('Ujian ini bukan untuk kelas Anda.');
  if (!dev) throw new Error('Perangkat tidak terdeteksi. Muat ulang halaman.');
  return withLock_(function () {
    var sess = dbWhere_('exam_sessions', function (s) { return s.package_id === pkg.id && s.student_id === st.id; })[0];
    if (sess && sess.status === 'SELESAI') throw new Error('Anda sudah menyelesaikan ujian ini.');
    if (sess && sess.status === 'TERKUNCI') throw new Error('Ujian terkunci karena pelanggaran. Hubungi pengawas untuk membuka kunci.');
    if (sess && sess.device_id && sess.device_id !== dev) throw new Error('Akun sedang aktif di perangkat lain. Minta pengawas melakukan Reset Login.');
    var needToken = !sess || !sess.device_id;
    if (needToken) {
      var tk = String(p.token || '').trim().toUpperCase();
      if (!tk) throw new Error('Masukkan token ujian.');
      if (tk !== tokenFor_(pkg, 0) && tk !== tokenFor_(pkg, -1)) throw new Error('Token salah atau kedaluwarsa. Minta token terbaru kepada pengawas.');
    }
    if (!sess) {
      if (pkg.start_at && now < Date.parse(pkg.start_at)) throw new Error('Ujian belum dimulai.');
      if (pkg.end_at && now > Date.parse(pkg.end_at)) throw new Error('Waktu pelaksanaan ujian sudah berakhir.');
      var order = buildOrder_(pkg, pkg.id + ':' + st.id);
      if (!order.length) throw new Error('Paket belum berisi soal.');
      sess = dbInsert_('exam_sessions', {
        package_id: pkg.id, student_id: st.id, status: 'BERLANGSUNG', cheat_count: 0, device_id: dev, start_time: now_(),
        end_time: new Date(now + pkg.duration_minutes * 60000).toISOString(), extra_minutes: 0, last_seen: now_(), answered_count: 0,
        draft_json: {}, order_json: order, violation_log: [], final_score: null, is_passed: false, needs_manual: false
      });
    } else {
      sess = dbUpdate_('exam_sessions', sess.id, { device_id: dev, last_seen: now_() });
    }
    return examPayload_(pkg, sess);
  });
}
function countAnswered_(d) {
  var n = 0;
  Object.keys(d || {}).forEach(function (k) {
    var v = d[k];
    if (Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : String(v === undefined || v === null ? '' : v).trim() !== '')) n++;
  });
  return n;
}
function examSync_(p, ctx) {
  var sess = dbGet_('exam_sessions', p.session_id);
  if (!sess || sess.student_id !== ctx.sid) throw new Error('Sesi ujian tidak valid.');
  var pkg = dbGet_('exam_packages', sess.package_id);
  function res(extra) {
    var o = { status: sess.status, cheat_count: sess.cheat_count || 0, end_time: sess.end_time, server_now: now_(), max_violations: pkg.max_violations };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  if (sess.status === 'SELESAI') return res(pkg.show_result ? { score: sess.final_score, passed: sess.is_passed } : null);
  if (sess.status === 'TERKUNCI') return res();
  if (sess.device_id !== String(p.device_id || '')) return res({ status: 'RESET' });
  if (Date.now() > Date.parse(sess.end_time) + 5000 || pkg.status === 'SELESAI') {
    if (p.answers) dbUpdate_('exam_sessions', sess.id, { draft_json: p.answers });
    sess = finalize_(sess.id);
    return res(pkg.show_result ? { score: sess.final_score, passed: sess.is_passed } : null);
  }
  var patch = { last_seen: now_() };
  if (p.answers) { patch.draft_json = p.answers; patch.answered_count = countAnswered_(p.answers); }
  var ev = p.events || [];
  if (ev.length) {
    patch.violation_log = (sess.violation_log || []).concat(ev.map(function (e) { return { t: e.t || now_(), type: String(e.type || '').slice(0, 60) }; })).slice(-40);
    patch.cheat_count = (sess.cheat_count || 0) + ev.length;
    if (patch.cheat_count >= pkg.max_violations) patch.status = 'TERKUNCI';
  }
  sess = dbUpdate_('exam_sessions', sess.id, patch);
  return res();
}
function examSubmit_(p, ctx) {
  var sess = dbGet_('exam_sessions', p.session_id);
  if (!sess || sess.student_id !== ctx.sid) throw new Error('Sesi ujian tidak valid.');
  var pkg = dbGet_('exam_packages', sess.package_id);
  if (sess.status !== 'SELESAI') {
    if (p.answers) dbUpdate_('exam_sessions', sess.id, { draft_json: p.answers, answered_count: countAnswered_(p.answers) });
    sess = finalize_(sess.id);
  }
  return { status: 'SELESAI', show_result: !!pkg.show_result, score: pkg.show_result ? sess.final_score : null, passed: pkg.show_result ? sess.is_passed : null, needs_manual: sess.needs_manual };
}

/* ------------------------------------------------------------------ */
/*  11. PENILAIAN OTOMATIS (skor parsial) & KOREKSI URAIAN             */
/* ------------------------------------------------------------------ */
/** Mengembalikan rasio 0..1, atau null bila perlu koreksi manual (uraian berisi). */
function gradeAnswer_(q, ans) {
  var key = q.answer_key_json || {};
  switch (q.question_type) {
    case 'PG_BIASA': return ans && String(ans) === String(key.correct) ? 1 : 0;
    case 'PG_KOMPLEKS':
      var c = key.correct || [], sel = Array.isArray(ans) ? ans : [];
      var ok = sel.filter(function (x) { return c.indexOf(x) >= 0; }).length, bad = sel.length - ok;
      return c.length ? Math.max(0, (ok - bad) / c.length) : 0;
    case 'BENAR_SALAH':
    case 'RELEVAN_TIDAK':
      var keys = key.answers || {}, ids = Object.keys(keys), good = 0;
      ids.forEach(function (id) { if (ans && ans[id] === keys[id]) good++; });
      return ids.length ? good / ids.length : 0;
    case 'URAIAN': return ans && String(ans).trim() ? null : 0;
  }
  return 0;
}
function finalize_(sessionId) {
  return withLock_(function () {
    var sess = dbGet_('exam_sessions', sessionId);
    if (sess.status === 'SELESAI') return sess;
    var pkg = dbGet_('exam_packages', sess.package_id), qm = mapBy_('questions'), draft = sess.draft_json || {};
    var items = dbWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; });
    dbDeleteWhere_('student_answers', function (a) { return a.session_id === sess.id; });
    var rows = [], earned = 0, max = 0, manual = false;
    items.forEach(function (i) {
      var q = qm[i.question_id]; if (!q) return;
      var w = Number(i.weight_score) || 1, ans = draft[q.id], ratio = gradeAnswer_(q, ans), graded = ratio !== null, e = graded ? ratio * w : 0;
      if (!graded) manual = true;
      earned += e; max += w;
      rows.push({ session_id: sess.id, question_id: q.id, answer_json: ans === undefined ? null : ans, earned_score: round_(e, 3), max_score: w, is_graded: graded });
    });
    dbInsertMany_('student_answers', rows);
    var score = max ? round_(earned / max * 100, 2) : 0;
    return dbUpdate_('exam_sessions', sess.id, { status: 'SELESAI', submitted_at: now_(), final_score: score, is_passed: score >= pkg.kkm, needs_manual: manual });
  });
}
function recalcSession_(sessionId) {
  var sess = dbGet_('exam_sessions', sessionId), pkg = dbGet_('exam_packages', sess.package_id);
  var ans = dbWhere_('student_answers', function (a) { return a.session_id === sessionId; });
  var e = 0, m = 0, manual = false;
  ans.forEach(function (a) { e += a.earned_score || 0; m += a.max_score || 0; if (!a.is_graded) manual = true; });
  var score = m ? round_(e / m * 100, 2) : 0;
  return dbUpdate_('exam_sessions', sessionId, { final_score: score, is_passed: score >= pkg.kkm, needs_manual: manual });
}
function essayList_(p, ctx) {
  requirePkg_(p.package_id, ctx, false);
  var sset = {}, stm = mapBy_('students');
  dbWhere_('exam_sessions', function (s) { return s.package_id === p.package_id && s.status === 'SELESAI'; }).forEach(function (s) { sset[s.id] = s; });
  var qm = mapBy_('questions'), stim = mapBy_('stimuli');
  return dbWhere_('student_answers', function (a) { return sset[a.session_id] && qm[a.question_id] && qm[a.question_id].question_type === 'URAIAN' && String(a.answer_json || '').trim() !== ''; }).map(function (a) {
    var q = qm[a.question_id], s = sset[a.session_id];
    return { answer_id: a.id, student: (stm[s.student_id] || {}).name || '-', question_id: q.id, question: q.question_text, stimulus: q.stimulus_id && stim[q.stimulus_id] ? stim[q.stimulus_id].content_text : '', answer: a.answer_json || '', key: (q.answer_key_json || {}).answer || '', rubric: q.scoring_rubric || '', max: a.max_score, earned: a.earned_score, graded: !!a.is_graded };
  }).sort(function (a, b) { return a.question_id.localeCompare(b.question_id) || a.student.localeCompare(b.student); });
}
function essayScore_(p, ctx) {
  requireNotKepsek_(ctx);
  var a = dbGet_('student_answers', p.answer_id);
  if (!a) throw new Error('Jawaban tidak ditemukan.');
  var sess = dbGet_('exam_sessions', a.session_id);
  if (sess) requirePkg_(sess.package_id, ctx, true);
  var sc = Math.max(0, Math.min(Number(p.score) || 0, a.max_score));
  dbUpdate_('student_answers', a.id, { earned_score: sc, is_graded: true });
  var s = recalcSession_(a.session_id);
  return { score: s.final_score, needs_manual: s.needs_manual };
}

/* ------------------------------------------------------------------ */
/*  12. PENGAWASAN REAL-TIME (polling) & KONTROL PENGAWAS             */
/* ------------------------------------------------------------------ */
function monitor_(p, ctx) {
  var pkg = requirePkg_(p.package_id, ctx, false), per = reqPeriod_(p);
  var cm = mapBy_('classes'), now = Date.now(), sess = {}, pkgAy = normYear_(pkg.academic_year) || per.academic_year;
  dbWhere_('exam_sessions', function (s) { return s.package_id === pkg.id; }).forEach(function (s) { sess[s.student_id] = s; });
  var total = dbWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; }).length;
  var sum = { total: 0, belum: 0, mengerjakan: 0, selesai: 0, curang: 0 };
  var rows = dbWhere_('students', function (s) { return matchYear_(s.academic_year, pkgAy) && csvHas_(pkg.class_id, s.class_id); }).map(function (st) {
    var s = sess[st.id], state = 'BELUM_LOGIN';
    if (s) state = s.status === 'SELESAI' ? 'SELESAI' : (s.status === 'TERKUNCI' ? 'TERKUNCI' : ((s.cheat_count || 0) > 0 ? 'TERINDIKASI_CURANG' : 'MENGERJAKAN'));
    sum.total++;
    if (state === 'BELUM_LOGIN') sum.belum++; else if (state === 'SELESAI') sum.selesai++; else sum.mengerjakan++;
    if (state === 'TERKUNCI' || state === 'TERINDIKASI_CURANG') sum.curang++;
    return {
      student_id: st.id, name: st.name, nis: st.nis, class_name: (cm[st.class_id] || {}).name || '', session_id: s ? s.id : '', state: state,
      cheat_count: s ? s.cheat_count || 0 : 0, answered: s ? s.answered_count || 0 : 0, total_q: total,
      remaining: s && s.status !== 'SELESAI' ? Math.max(0, Math.round((Date.parse(s.end_time) - now) / 1000)) : null,
      online: !!s && s.status === 'BERLANGSUNG' && (now - Date.parse(s.last_seen)) < 35000,
      score: s && s.status === 'SELESAI' ? s.final_score : null, extra: s ? s.extra_minutes || 0 : 0,
      last_event: s && s.violation_log && s.violation_log.length ? s.violation_log[s.violation_log.length - 1].type : ''
    };
  }).sort(function (a, b) { return a.class_name.localeCompare(b.class_name) || a.name.localeCompare(b.name); });
  return { rows: rows, summary: sum, token: pkgToken_({ id: pkg.id }, ctx), pkg: { id: pkg.id, title: pkg.title, status: pkg.status }, server_now: now_() };
}
function proctorAction_(p, ctx) {
  requireNotKepsek_(ctx);
  var act = p.action, m = Number(p.minutes) || 0, n = 0;
  if (act === 'ADD_TIME_ALL') {
    requirePkg_(p.package_id, ctx, true);
    if (m <= 0) throw new Error('Masukkan jumlah menit.');
    dbWhere_('exam_sessions', function (s) { return s.package_id === p.package_id && s.status !== 'SELESAI'; }).forEach(function (s) {
      dbUpdate_('exam_sessions', s.id, { extra_minutes: (s.extra_minutes || 0) + m, end_time: new Date(Date.parse(s.end_time) + m * 60000).toISOString() }); n++;
    });
    log_(ctx, 'TAMBAH_WAKTU_SEMUA', m + ' menit, ' + n + ' peserta');
    return { affected: n };
  }
  var sess = dbGet_('exam_sessions', p.session_id);
  if (!sess) throw new Error('Peserta belum memulai ujian.');
  requirePkg_(sess.package_id, ctx, true);
  if (act === 'RESET_LOGIN') { if (sess.status === 'SELESAI') throw new Error('Peserta sudah selesai.'); dbUpdate_('exam_sessions', sess.id, { device_id: '' }); }
  else if (act === 'UNLOCK') { if (sess.status === 'SELESAI') throw new Error('Peserta sudah selesai.'); dbUpdate_('exam_sessions', sess.id, { status: 'BERLANGSUNG', cheat_count: 0, device_id: '' }); }
  else if (act === 'ADD_TIME') {
    if (m <= 0) throw new Error('Masukkan jumlah menit.');
    if (sess.status === 'SELESAI') throw new Error('Peserta sudah selesai.');
    dbUpdate_('exam_sessions', sess.id, { extra_minutes: (sess.extra_minutes || 0) + m, end_time: new Date(Date.parse(sess.end_time) + m * 60000).toISOString() });
  } else if (act === 'FORCE_FINISH') { finalize_(sess.id); }
  else throw new Error('Aksi pengawas tidak dikenal.');
  log_(ctx, 'PENGAWAS_' + act, sess.id);
  return true;
}

/* ------------------------------------------------------------------ */
/*  13. ANALISIS HASIL & BUTIR SOAL (psikometri klasik)                */
/* ------------------------------------------------------------------ */
function qualityOf_(P, D) {
  if (P === null || D === null) return 'Belum cukup data';
  if (D < 0.10) return 'Ditolak';
  if (D >= 0.30 && P >= 0.20 && P <= 0.90) return 'Layak Simpan';
  return 'Perlu Revisi';
}
var REMEDIAL_EXTRA_COLS_ = ['remedial_form', 'remedial_score', 'remedial_date', 'remedial_tp', 'enrichment_activity', 'enrichment_product', 'enrichment_note'];
function ensureCols_(name, cols) {
  var t = tbl_(name);
  var missing = cols.filter(function (c) { return t.headers.indexOf(c) < 0; });
  if (!missing.length) return t;
  t.sh.getRange(1, t.headers.length + 1, 1, missing.length).setValues([missing]);
  delete MEMO_[name];
  return tbl_(name);
}
function pgRecKm_(P) {
  if (P === null || P === undefined) return '-';
  if (P > 0.70) return 'Revisi (Mudah)';
  if (P < 0.30) return 'Revisi (Sukar)';
  return 'Dipakai';
}
function analysis_(p, ctx) {
  var pkg = ctx ? requirePkg_(p.package_id, ctx, false) : dbGet_('exam_packages', p.package_id);
  if (!pkg) throw new Error('Paket tidak ditemukan.');
  var pengMin = (p && p.pengayaan_min !== undefined && p.pengayaan_min !== '' && !isNaN(Number(p.pengayaan_min)))
    ? Math.max(50, Math.min(100, Number(p.pengayaan_min)))
    : 90;
  var kkm = Number(pkg.kkm || 75);
  var allFinished = dbWhere_('exam_sessions', function (s) { return s.package_id === pkg.id && s.status === 'SELESAI'; });
  var stm = mapBy_('students'), cm = mapBy_('classes'), qm = mapBy_('questions');
  var clsAvailMap = {};
  allFinished.forEach(function (s) {
    var st = stm[s.student_id] || {}, cl = cm[st.class_id];
    if (cl) clsAvailMap[cl.id] = { id: cl.id, name: cl.name, grade_level: cl.grade_level || '', phase: cl.phase || 'D' };
  });
  var classFilter = String((p && p.class_id) || '');
  var sessions = classFilter
    ? allFinished.filter(function (s) { var st = stm[s.student_id]; return st && st.class_id === classFilter; })
    : allFinished;
  var sset = {}; sessions.forEach(function (s) { sset[s.id] = s; });
  var byQ = {}, bySessQ = {};
  dbWhere_('student_answers', function (a) { return sset[a.session_id]; }).forEach(function (a) {
    (byQ[a.question_id] = byQ[a.question_id] || []).push(a);
    (bySessQ[a.session_id] = bySessQ[a.session_id] || {})[a.question_id] = a;
  });
  var items = dbWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; }).sort(function (a, b) { return a.order_number - b.order_number; });
  var scores = sessions.map(function (s) { return s.final_score || 0; }), n = scores.length;
  var sortedS = sessions.slice().sort(function (a, b) { return (b.final_score || 0) - (a.final_score || 0); });
  var asc = scores.slice().sort(function (a, b) { return a - b; });
  var median = n ? (n % 2 ? asc[(n - 1) / 2] : (asc[n / 2 - 1] + asc[n / 2]) / 2) : 0;
  var pass = scores.filter(function (sc) { return sc >= kkm; }).length;
  var pengCount = scores.filter(function (sc) { return sc >= pengMin; }).length;
  var hist = []; for (var b = 0; b < 10; b++) hist.push(0);
  scores.forEach(function (x) { hist[Math.min(9, Math.floor(x / 10))]++; });
  // Kelley: 27% untuk n >= 30, selain itu 50% atas vs 50% bawah
  var k = n >= 30 ? Math.round(0.27 * n) : Math.floor(n / 2);
  var upSet = {}, loSet = {};
  if (n >= 2 && k >= 1) { sortedS.slice(0, k).forEach(function (s) { upSet[s.id] = true; }); sortedS.slice(n - k).forEach(function (s) { loSet[s.id] = true; }); }
  var ratio = function (a) { return a.max_score ? a.earned_score / a.max_score : 0; };
  var itemsOut = items.map(function (it, idx) {
    var q = qm[it.question_id]; if (!q) return null;
    var arr = byQ[q.id] || [], g = arr.filter(function (a) { return a.is_graded; });
    var P = g.length ? mean_(g.map(ratio)) : null;
    var up = g.filter(function (a) { return upSet[a.session_id]; }), lo = g.filter(function (a) { return loSet[a.session_id]; });
    var D = (up.length && lo.length) ? mean_(up.map(ratio)) - mean_(lo.map(ratio)) : null;
    var dist = null;
    if (q.question_type === 'PG_BIASA' || q.question_type === 'PG_KOMPLEKS') {
      dist = Object.keys(q.options_json || {}).map(function (key) {
        var pick = function (a) { var v = a.answer_json; return Array.isArray(v) ? v.indexOf(key) >= 0 : v === key; };
        var tot = arr.filter(pick).length, isKey = q.question_type === 'PG_BIASA' ? (q.answer_key_json || {}).correct === key : ((q.answer_key_json || {}).correct || []).indexOf(key) >= 0;
        var pct = arr.length ? tot / arr.length : 0;
        return { key: key, total: tot, upper: up.filter(pick).length, lower: lo.filter(pick).length, pct: round_(pct, 3), is_key: isKey, status: isKey ? 'Kunci' : (pct < 0.05 ? 'Tidak berfungsi' : 'Berfungsi') };
      });
    }
    var cat = P === null ? '-' : (P < 0.30 ? 'Sukar' : (P > 0.70 ? 'Mudah' : 'Sedang'));
    var dcat = D === null ? '-' : (D >= 0.40 ? 'Sangat baik' : (D >= 0.30 ? 'Baik' : (D >= 0.20 ? 'Cukup' : 'Jelek')));
    var rightCnt = g.filter(function (a) { return a.max_score > 0 && a.earned_score >= a.max_score; }).length;
    return {
      no: idx + 1, question_id: q.id, type: q.question_type, text: q.question_text, indicator: q.question_indicator || q.material_topic || '', weight: it.weight_score,
      key_ans: q.question_type === 'PG_BIASA' ? String((q.answer_key_json || {}).correct || '') : '',
      n: g.length, right_count: rightCnt, wrong_count: Math.max(0, g.length - rightCnt), pct_correct: g.length ? Math.round(rightCnt / g.length * 100) : 0,
      P: P === null ? null : round_(P, 3), P_cat: cat, rec_km: pgRecKm_(P), D: D === null ? null : round_(D, 3), D_cat: dcat, quality: qualityOf_(P, D), distractors: dist
    };
  }).filter(function (x) { return x; });

  // Matriks 2_ANALISIS_PG Kurikulum Merdeka (khusus PG_BIASA aktif berurutan)
  var pgItems = itemsOut.filter(function (it) { return it.type === 'PG_BIASA' && it.key_ans; });
  var pgKeys = pgItems.map(function (it, pIdx) {
    var rightCnt = 0, wrongCnt = 0;
    sessions.forEach(function (s) {
      var ans = (bySessQ[s.id] || {})[it.question_id];
      var picked = ans && !Array.isArray(ans.answer_json) ? String(ans.answer_json || '').trim().toUpperCase() : '';
      if (picked && picked === String(it.key_ans).toUpperCase()) rightCnt++;
      else wrongCnt++;
    });
    var pVal = n ? round_(rightCnt / n, 3) : null;
    var pCat = pVal === null ? '-' : (pVal > 0.70 ? 'Mudah' : (pVal < 0.30 ? 'Sukar' : 'Sedang'));
    return {
      no: pIdx + 1, pkg_no: it.no, question_id: it.question_id, key: String(it.key_ans).toUpperCase(),
      indicator: it.indicator || '', right_count: rightCnt, wrong_count: wrongCnt,
      P: pVal, P_cat: pCat, pct: n ? Math.round(rightCnt / n * 100) : 0, rec_km: pgRecKm_(pVal)
    };
  });
  var byAlpha = sessions.slice().sort(function (a, b) {
    var sa = stm[a.student_id] || {}, sb = stm[b.student_id] || {};
    var ca = (cm[sa.class_id] || {}).name || '', cb = (cm[sb.class_id] || {}).name || '';
    return ca.localeCompare(cb, 'id', { numeric: true }) || String(sa.name || '').localeCompare(String(sb.name || ''), 'id');
  });
  var matrixRows = byAlpha.map(function (s) {
    var st = stm[s.student_id] || {}, cl = cm[st.class_id] || {};
    var sAnsMap = bySessQ[s.id] || {};
    var pgAns = [], pgOk = [], pgRight = 0, pgWrong = 0;
    pgKeys.forEach(function (pk) {
      var a = sAnsMap[pk.question_id];
      var v = a && !Array.isArray(a.answer_json) ? String(a.answer_json || '').trim().toUpperCase() : '';
      var ok = !!(v && v === pk.key);
      pgAns.push(v || '-'); pgOk.push(ok ? 1 : 0);
      if (ok) pgRight++; else pgWrong++;
    });
    var missIndMap = {}, missNos = [];
    itemsOut.forEach(function (it) {
      var a = sAnsMap[it.question_id];
      if (!a || (a.is_graded && a.max_score > 0 && a.earned_score < a.max_score)) {
        missNos.push(it.no);
        if (it.indicator) missIndMap[it.indicator] = 1;
      }
    });
    var scVal = round_(s.final_score || 0, 1);
    var isPassed = scVal >= kkm;
    var followUp = scVal >= pengMin ? 'PENGAYAAN' : (isPassed ? 'TUNTAS' : 'REMEDIAL');
    var weakList = Object.keys(missIndMap);
    return {
      session_id: s.id, student_id: s.student_id, name: st.name || '-', nis: st.nis || '',
      class_id: st.class_id || '', class_name: cl.name || '', grade_level: cl.grade_level || '',
      pg_answers: pgAns, pg_ok: pgOk, pg_right: pgRight, pg_wrong: pgWrong,
      score: scVal, passed: isPassed, status_kktp: isPassed ? 'TUNTAS' : 'BELUM TUNTAS',
      follow_up: followUp, needs_manual: !!s.needs_manual,
      weak_tp: weakList.length ? weakList.slice(0, 4).join('; ') : (missNos.length ? ('Butir salah no. ' + missNos.slice(0, 8).join(', ')) : '-')
    };
  });

  var groups = {};
  itemsOut.forEach(function (x) { if (x.P === null || !x.indicator) return; (groups[x.indicator] = groups[x.indicator] || []).push(x.P); });
  var indicators = Object.keys(groups).map(function (kk) { return { indicator: kk, mastery: round_(mean_(groups[kk]), 3), error: round_(1 - mean_(groups[kk]), 3), items: groups[kk].length }; }).sort(function (a, b) { return b.error - a.error; });
  var ranking = sortedS.map(function (s, i) {
    var st = stm[s.student_id] || {};
    var scVal = round_(s.final_score || 0, 1);
    return { rank: i + 1, session_id: s.id, student_id: s.student_id, name: st.name || '-', nis: st.nis || '', class_id: st.class_id || '', class_name: (cm[st.class_id] || {}).name || '', score: scVal, passed: scVal >= kkm, follow_up: scVal >= pengMin ? 'PENGAYAAN' : (scVal >= kkm ? 'TUNTAS' : 'REMEDIAL'), cheat: s.cheat_count || 0, needs_manual: s.needs_manual };
  });
  var sch = pub_(dbAll_('school_profiles')[0] || {});
  var creator = dbGet_('users', pkg.created_by) || (ctx ? dbGet_('users', ctx.uid) : null) || {};
  var classesAvail = Object.keys(clsAvailMap).map(function (id) { return clsAvailMap[id]; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); });
  var activeClsObj = classFilter ? (clsAvailMap[classFilter] || cm[classFilter] || {}) : {};
  return {
    pkg: {
      id: pkg.id, title: pkg.title, kkm: kkm, exam_type: pkg.exam_type || '', start_at: pkg.start_at || '',
      subject: (mapBy_('subjects')[pkg.subject_id] || {}).name || '',
      class_id: classFilter, class_name: activeClsObj.name || (classesAvail.map(function (x) { return x.name; }).join(', ') || '-'),
      phase: activeClsObj.phase || 'D', grade_level: activeClsObj.grade_level || '',
      academic_year: sch.academic_year || '', semester: sch.semester || '',
      teacher_name: creator.name || '', teacher_nip: creator.nip || '',
      city: sch.city || '', school_name: sch.school_name || '', headmaster_name: sch.headmaster_name || '', headmaster_nip: sch.headmaster_nip || ''
    },
    classes_avail: classesAvail,
    n: n, group_size: k,
    stats: {
      mean: round_(mean_(scores), 2), sd: round_(sd_(scores), 2), max: n ? asc[n - 1] : 0, min: n ? asc[0] : 0, median: round_(median, 2),
      pass: pass, remedial: n - pass, pengayaan: pengCount, pengayaan_min: pengMin, pass_pct: n ? round_(pass / n * 100, 1) : 0
    },
    hist: { labels: ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80-89', '90-100'], values: hist },
    ranking: ranking, items: itemsOut, indicators: indicators, pending_manual: ranking.filter(function (r) { return r.needs_manual; }).length,
    pg_matrix: { keys: pgKeys, rows: matrixRows }
  };
}
function analysisSave_(p, ctx) {
  var pkg = requirePkg_(p.package_id, ctx, true);
  var a = analysis_(p, ctx), n = 0;
  a.items.forEach(function (it) {
    if (it.P === null || it.D === null) return;
    var q = dbGet_('questions', it.question_id);
    if (q && (isAdmin_(ctx) || q.created_by === ctx.uid)) {
      dbUpdate_('questions', it.question_id, { difficulty_index: it.P, discrimination_index: it.D, quality_status: it.quality }); n++;
    }
  });
  log_(ctx, 'SIMPAN_ANALISIS_BUTIR', a.pkg.title + ' (' + n + ' butir)');
  return { updated: n };
}

/* ------------------------------------------------------------------ */
/*  14. REMEDIAL & PENGAYAAN OTOMATIS                                  */
/* ------------------------------------------------------------------ */
function remedialBuild_(p, ctx) {
  var pkg = requirePkg_(p.package_id, ctx, true);
  ensureCols_('remedial_programs', REMEDIAL_EXTRA_COLS_);
  var sessions = dbWhere_('exam_sessions', function (s) { return s.package_id === pkg.id && s.status === 'SELESAI'; });
  if (!sessions.length) throw new Error('Belum ada peserta yang selesai.');
  var sset = {}; sessions.forEach(function (s) { sset[s.id] = s; });
  var qm = mapBy_('questions'), per = {};
  dbWhere_('student_answers', function (a) { return sset[a.session_id] && a.is_graded; }).forEach(function (a) {
    var q = qm[a.question_id]; if (!q) return;
    var key = q.question_indicator || q.material_topic || 'Materi umum', r = a.max_score ? a.earned_score / a.max_score : 0;
    var o = per[a.session_id] || (per[a.session_id] = {}); (o[key] = o[key] || []).push(r);
  });
  var old = {}; dbWhere_('remedial_programs', function (r) { return r.package_id === pkg.id; }).forEach(function (r) { old[r.student_id] = r; });
  var rows = sessions.map(function (s) {
    var m = per[s.id] || {}, list = Object.keys(m).map(function (k) { return { indicator: k, mastery: round_(mean_(m[k]), 2) }; });
    var weak = list.filter(function (x) { return x.mastery < 0.6; }).sort(function (a, b) { return a.mastery - b.mastery; });
    var strong = list.filter(function (x) { return x.mastery >= 0.8; });
    var rem = (s.final_score || 0) < pkg.kkm;
    var prev = old[s.student_id] || {};
    var defTp = rem ? weak.map(function (x) { return x.indicator; }).join('; ') : '';
    return {
      package_id: pkg.id, student_id: s.student_id, program_type: rem ? 'REMEDIAL' : 'PENGAYAAN', final_score: s.final_score, weak_indicators_json: rem ? weak : strong,
      recommendation: rem ? (weak.length ? 'Pembelajaran ulang dan latihan terbimbing pada: ' + weak.slice(0, 3).map(function (x) { return x.indicator; }).join('; ') + '. Lanjutkan tes remedial setelah pendampingan.' : 'Pendampingan umum dan tes remedial ulang.')
        : (strong.length ? 'Tugas pengayaan HOTS (analisis kasus/proyek mini) untuk pendalaman: ' + strong.slice(0, 2).map(function (x) { return x.indicator; }).join('; ') + '.' : 'Tugas pengayaan berupa studi kasus tingkat lanjut.'),
      remedial_status: prev.remedial_status || 'BARU',
      remedial_form: prev.remedial_form || '',
      remedial_score: prev.remedial_score === undefined ? '' : prev.remedial_score,
      remedial_date: prev.remedial_date || '',
      remedial_tp: prev.remedial_tp || defTp,
      enrichment_activity: prev.enrichment_activity || '',
      enrichment_product: prev.enrichment_product || '',
      enrichment_note: prev.enrichment_note || ''
    };
  });
  withLock_(function () {
    dbDeleteWhere_('remedial_programs', function (r) { return r.package_id === pkg.id; });
    dbInsertMany_('remedial_programs', rows);
  });
  log_(ctx, 'SUSUN_REMEDIAL', pkg.title);
  return remedialList_({ package_id: pkg.id, pengayaan_min: p.pengayaan_min, class_id: p.class_id }, ctx);
}
function remedialList_(p, ctx) {
  var pkg = ctx ? requirePkg_(p.package_id, ctx, false) : dbGet_('exam_packages', p.package_id), stm = mapBy_('students'), cm = mapBy_('classes');
  var classFilter = String((p && p.class_id) || '');
  var list = dbWhere_('remedial_programs', function (r) { return r.package_id === p.package_id; }).map(function (r) {
    var st = stm[r.student_id] || {}, o = pub_(r);
    if (classFilter && st.class_id !== classFilter) return null;
    o.nis = st.nis || ''; o.name = st.name || '-'; o.class_id = st.class_id || ''; o.class_name = (cm[st.class_id] || {}).name || ''; o.parent_phone = st.parent_phone || '';
    o.weak_tp_text = o.remedial_tp || (Array.isArray(o.weak_indicators_json) ? o.weak_indicators_json.map(function (w) { return w.indicator || ''; }).filter(Boolean).join('; ') : '');
    return o;
  }).filter(function (x) { return !!x; }).sort(function (a, b) { return (a.program_type + a.class_name + a.name).localeCompare(b.program_type + b.class_name + b.name, 'id', { numeric: true }); });
  var an = null;
  try { an = analysis_({ package_id: p.package_id, class_id: classFilter, pengayaan_min: p.pengayaan_min }, ctx); } catch (e) {}
  return {
    pkg: (an && an.pkg) ? an.pkg : { id: pkg.id, title: pkg.title, kkm: pkg.kkm },
    list: list, top_weak: (an && an.indicators) ? an.indicators.slice(0, 5) : []
  };
}
function remedialSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var remRec = dbGet_('remedial_programs', p.id);
  if (!remRec) throw new Error('Data program remedial tidak ditemukan.');
  requirePkg_(remRec.package_id, ctx, true);
  ensureCols_('remedial_programs', REMEDIAL_EXTRA_COLS_);
  var patch = {};
  if (p.remedial_status !== undefined) {
    if (['BARU', 'BERLANGSUNG', 'SELESAI'].indexOf(p.remedial_status) < 0) throw new Error('Status tidak valid.');
    patch.remedial_status = p.remedial_status;
  }
  ['remedial_form', 'remedial_date', 'remedial_tp', 'enrichment_activity', 'enrichment_product', 'enrichment_note'].forEach(function (k) {
    if (p[k] !== undefined) patch[k] = String(p[k] || '');
  });
  if (p.remedial_score !== undefined) {
    patch.remedial_score = (p.remedial_score === '' || p.remedial_score === null) ? '' : Number(p.remedial_score);
  }
  dbUpdate_('remedial_programs', p.id, patch);
  return pub_(dbGet_('remedial_programs', p.id));
}
function remedialStatus_(p, ctx) {
  return remedialSave_({ id: p.id, remedial_status: p.status }, ctx) && true;
}
function remedialPackage_(p, ctx) {
  var pkg = requirePkg_(p.package_id, ctx, true), a = analysis_({ package_id: pkg.id }, ctx);
  var weak = a.items.filter(function (x) { return x.P !== null && x.P < 0.6; });
  if (!weak.length) throw new Error('Tidak ada butir soal dengan tingkat penguasaan rendah.');
  var qm = mapBy_('questions'), have = {}, ids = [];
  dbWhere_('exam_package_questions', function (i) { return i.package_id === pkg.id; }).forEach(function (i) { have[i.question_id] = true; });
  weak.forEach(function (w) {
    ids.push(w.question_id);
    var base = qm[w.question_id], extra = 0;
    dbWhere_('questions', function (q) { return (q.created_by === pkg.created_by || q.created_by === ctx.uid) && !have[q.id] && q.subject_id === base.subject_id && q.id !== base.id && ((base.question_indicator && q.question_indicator === base.question_indicator) || (base.material_topic && q.material_topic === base.material_topic)); })
      .slice(0, 2).forEach(function (q) { if (ids.indexOf(q.id) < 0 && extra < 2) { ids.push(q.id); extra++; } });
  });
  var classIds = {};
  dbWhere_('remedial_programs', function (r) { return r.package_id === pkg.id && r.program_type === 'REMEDIAL'; }).forEach(function (r) { var s = dbGet_('students', r.student_id); if (s) classIds[s.class_id] = true; });
  var saved = pkgSave_({
    pkg: { title: 'Remedial - ' + pkg.title, subject_id: pkg.subject_id, class_id: Object.keys(classIds).join(','), exam_type: 'REMEDIAL', duration_minutes: Math.max(15, Math.round(pkg.duration_minutes * ids.length / Math.max(1, a.items.length))), kkm: pkg.kkm, token_interval: pkg.token_interval, status: 'DRAFT', shuffle_questions: true, shuffle_options: true, max_violations: pkg.max_violations, show_result: true },
    items: ids.map(function (id) { return { question_id: id, weight_score: qm[id].max_score || 1 }; }), items_changed: true
  }, ctx);
  return { id: saved.id, title: saved.title, q_count: ids.length };
}

/* ------------------------------------------------------------------ */
/*  15. PENGATURAN & LOG                                               */
/* ------------------------------------------------------------------ */
function settingsGet_() {
  return {
    gemini_model: geminiModel_(), kkm_default: Number(getSetting_('kkm_default', 75)),
    max_violations: Number(getSetting_('max_violations', 3)), token_interval: Number(getSetting_('token_interval', 15)), school_days: Number(getSetting_('school_days', 6)) === 5 ? 5 : 6, ai_limit_user: Number(getSetting_('ai_limit_user', AI_LIMIT_USER_DEF_)), ai_limit_total: Number(getSetting_('ai_limit_total', AI_LIMIT_TOTAL_DEF_)), ai_used_today: aiUsedToday_(), notif_url: getSetting_('notif_url', ''), notif_alpa_limit: Number(getSetting_('notif_alpa_limit', 3)), has_notif_token: !!PropertiesService.getScriptProperties().getProperty('NOTIF_TOKEN'),
    wa_template: getSetting_('wa_template', 'Yth. Bapak/Ibu wali dari {nama}, hasil {ujian} ananda: nilai {nilai}. Status: {status}. Terima kasih. - {sekolah}'),
    notif_template_alpa: getSetting_('notif_template_alpa', 'Yth. Bapak/Ibu wali dari {nama}, ananda tercatat tidak hadir tanpa keterangan {jumlah} kali pada bulan {bulan}. Mohon perhatian Bapak/Ibu. Terima kasih. - {sekolah}'),
    has_key: !!PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY')
  };
}
function settingsSave_(p, ctx) {
  var s = p.data || {};
  if (s.gemini_key && String(s.gemini_key).trim()) PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', String(s.gemini_key).trim());
  if (s.clear_key) PropertiesService.getScriptProperties().deleteProperty('GEMINI_API_KEY');
  if (s.notif_token && String(s.notif_token).trim()) PropertiesService.getScriptProperties().setProperty('NOTIF_TOKEN', String(s.notif_token).trim());
  ['gemini_model', 'kkm_default', 'max_violations', 'token_interval', 'school_days', 'ai_limit_user', 'ai_limit_total', 'notif_url', 'notif_alpa_limit', 'notif_template_alpa', 'wa_template'].forEach(function (k) { if (s[k] !== undefined && s[k] !== '') setSetting_(k, s[k]); });
  log_(ctx, 'SIMPAN_PENGATURAN', '');
  return settingsGet_();
}
function logsList_() { return pubAll_(dbAll_('activity_logs').slice(-300).reverse()); }

/* ------------------------------------------------------------------ */
/*  16. PAKET SOAL (pemetaan Bank Soal) & IMPOR SOAL                    */
/*      Sumber impor: Excel (diproses di klien), Word/PDF, Google Form  */
/* ------------------------------------------------------------------ */
function setList_(p, ctx) {
  p = p || {};
  var sm = mapBy_('subjects'), g = {}, tid = ctx ? scopeTeacher_(p, ctx) : '';
  dbWhere_('questions', function (q) {
    if (!ctx) return true;
    return isSupervisor_(ctx) ? (!tid || q.created_by === tid) : q.created_by === ctx.uid;
  }).forEach(function (q) {
    var n = String(q.set_name || '').trim(), o = g[n] || (g[n] = { name: n, count: 0, subjects: {}, last: '' });
    o.count++; o.subjects[q.subject_id] = 1; if (String(q.created_at) > o.last) o.last = String(q.created_at);
  });
  return Object.keys(g).map(function (k) {
    var o = g[k];
    return { name: o.name, count: o.count, subject_names: Object.keys(o.subjects).map(function (id) { return (sm[id] || {}).name || '-'; }).join(', '), last: o.last };
  }).sort(function (a, b) { return String(b.last).localeCompare(String(a.last)); });
}
function setRename_(p, ctx) {
  requireNotKepsek_(ctx);
  var from = String(p.from || '').trim(), to = String(p.to || '').trim(), n = 0;
  if (!to) throw new Error('Nama paket baru wajib diisi.');
  needSetCol_();
  dbWhere_('questions', function (q) { return String(q.set_name || '').trim() === from && (ctx.role === 'ADMIN' || q.created_by === ctx.uid); }).forEach(function (q) { dbUpdate_('questions', q.id, { set_name: to }); n++; });
  log_(ctx, 'UBAH_NAMA_PAKET', from + ' -> ' + to + ' (' + n + ' soal)');
  return { updated: n };
}

/* ---- Pengurai teks soal (Word/PDF) — format baku + heuristik ---- */
function levelCode_(s) {
  s = String(s || '').toUpperCase();
  if (/C6/.test(s)) return 'L3_C6'; if (/C5/.test(s)) return 'L3_C5'; if (/C4/.test(s)) return 'L3_C4';
  if (/TKA/.test(s)) return 'TKA'; if (/L2|C3/.test(s)) return 'L2'; if (/L1|C1|C2/.test(s)) return 'L1';
  return 'L3_C4';
}
function normAns_(s, type) {
  var x = String(s || '').toUpperCase().replace(/[\s_\-]+/g, '');
  if (type === 'BENAR_SALAH') return /^B/.test(x) ? 'BENAR' : (/^S/.test(x) ? 'SALAH' : '');
  return /^(TIDAK|T)/.test(x) ? 'TIDAK_RELEVAN' : (/^R/.test(x) ? 'RELEVAN' : '');
}
function finishQ_(r, W) {
  var label = 'Soal ' + r.no, t = r.tag, keyU = String(r.key || '').toUpperCase().trim();
  var toks = keyU.split(/[\s,;&\/]+/).filter(function (x) { return x; });
  if (!t) {
    if (r.stmts.length >= 2) t = r.stmts.some(function (s) { return /BENAR|SALAH/.test(s.ans.toUpperCase()); }) ? 'BENAR_SALAH' : 'RELEVAN_TIDAK';
    else if (r.opts.length >= 2) t = toks.filter(function (x) { return /^[A-E]$/.test(x); }).length > 1 ? 'PG_KOMPLEKS' : 'PG_BIASA';
    else t = 'URAIAN';
  }
  var out = {
    question_type: t, question_text: r.text.trim(), explanation_text: r.expl.trim(), scoring_rubric: r.rub.trim(), cp_text: r.cp.trim(), tp_text: r.tp.trim(),
    material_topic: r.topic.trim(), question_indicator: r.ind.trim(), cognitive_level: levelCode_(r.level),
    max_score: Number(String(r.score || '').replace(',', '.')) || QDEF_SCORE_[t], options_json: {}, answer_key_json: {}
  };
  var L = ['A', 'B', 'C', 'D', 'E'];
  if (t === 'PG_BIASA') {
    for (var i = 0; i < 4; i++) out.options_json[L[i]] = r.opts[i] || '';
    var c = toks.filter(function (x) { return /^[A-E]/.test(x); })[0];
    out.answer_key_json = { correct: c ? c.charAt(0) : '' };
    if (!c) W.push(label + ': kunci jawaban tidak ditemukan.');
    if (r.opts.length !== 4) W.push(label + ': ditemukan ' + r.opts.length + ' opsi (PG biasa harus 4 opsi A–D).');
  } else if (t === 'PG_KOMPLEKS') {
    for (var j = 0; j < 5; j++) if (r.opts[j]) out.options_json[L[j]] = r.opts[j];
    var cs = toks.filter(function (x) { return /^[A-E]$/.test(x); });
    out.answer_key_json = { correct: cs };
    if (cs.length < 2) W.push(label + ': PG kompleks perlu minimal 2 kunci (mis. "Kunci: A, C").');
  } else if (t === 'BENAR_SALAH' || t === 'RELEVAN_TIDAK') {
    var sts = r.stmts.length ? r.stmts : r.opts.map(function (o, i) { return { text: o, ans: toks[i] || '' }; });
    var ans = {}, list = sts.map(function (s, i) { return { id: i + 1, text: s.text }; });
    sts.forEach(function (s, i) { ans[i + 1] = normAns_(s.ans || toks[i], t); if (!ans[i + 1]) W.push(label + ' pernyataan ' + (i + 1) + ': kunci tidak terbaca.'); });
    out.options_json = { statements: list }; out.answer_key_json = { answers: ans };
    if (list.length < 2) W.push(label + ': minimal 2 pernyataan.');
  } else {
    out.answer_key_json = { answer: String(r.key || '').trim() };
    if (!out.answer_key_json.answer) W.push(label + ': jawaban model uraian kosong (opsional).');
  }
  return out;
}
function parseQuestionText_(text) {
  var lines = String(text || '').replace(/\r/g, '').split('\n').map(function (x) { return x.replace(/[\u00a0\u200b]/g, ' ').trim(); });
  var TAGS = { PG: 'PG_BIASA', PGK: 'PG_KOMPLEKS', BS: 'BENAR_SALAH', RT: 'RELEVAN_TIDAK', URAIAN: 'URAIAN', ESAI: 'URAIAN', ESSAY: 'URAIAN' };
  var FIELDS = { 'kunci': 'key', 'kunci jawaban': 'key', 'jawaban': 'key', 'pembahasan': 'expl', 'penjelasan': 'expl', 'rubrik': 'rub', 'pedoman penskoran': 'rub', 'penskoran': 'rub', 'skor': 'score', 'level': 'level', 'cp': 'cp', 'tp': 'tp', 'materi': 'topic', 'indikator': 'ind' };
  var items = [], W = [], item = null, q = null, stimBuf = null, pre = [], last = null, count = 0;
  function endQ() { if (!q) return; item.questions.push(finishQ_(q, W)); q = null; last = null; }
  lines.forEach(function (L) {
    if (!L) { if (stimBuf && stimBuf.content.length) stimBuf.content.push(''); return; }
    var m;
    if ((m = /^\[(?:WACANA|TEKS|STIMULUS)\]\s*(.*)$/i.exec(L)) || (m = /^(?:wacana|stimulus)\s*\d*\s*[:.]\s*(.*)$/i.exec(L))) {
      endQ(); stimBuf = { title: (m[1] || '').trim() || 'Wacana', content: [] };
      if (stimBuf.title.length > 100) { stimBuf.content.push(stimBuf.title); stimBuf.title = 'Wacana'; }
      item = null; return;
    }
    var stm = q && /^\(?\d{1,2}[.)]\s*(.+?)\s*[|–—-]\s*(BENAR|SALAH|RELEVAN|TIDAK[\s_]*RELEVAN)\s*$/i.exec(L);
    if (stm) { q.stmts.push({ text: stm[1].trim(), ans: stm[2] }); last = 'stmt'; return; }
    var qm = /^\[(PG|PGK|BS|RT|URAIAN|ESAI|ESSAY)\]\s*(?:(\d{1,3})\s*[.)]\s*)?(.*)$/i.exec(L);
    var plain = !qm && /^(\d{1,3})\s*[.)]\s+(.+)$/.exec(L);
    if (qm || plain) {
      endQ();
      if (stimBuf) { item = { stimulus: { title: stimBuf.title, content_text: stimBuf.content.join('\n').trim(), cognitive_level: '' }, questions: [] }; items.push(item); stimBuf = null; pre = []; }
      else if (!item) {
        var pt = pre.join('\n').trim();
        item = { stimulus: words_(pt) >= 30 ? { title: 'Wacana', content_text: pt, cognitive_level: '' } : null, questions: [] }; items.push(item); pre = [];
      }
      count++;
      q = { tag: qm ? TAGS[qm[1].toUpperCase()] : '', text: qm ? qm[3] : plain[2], opts: [], stmts: [], key: '', expl: '', rub: '', score: '', level: '', cp: '', tp: '', topic: '', ind: '', no: count };
      last = 'text'; return;
    }
    if (q) {
      var mm = /^(kunci(?:\s*jawaban)?|jawaban|pembahasan|penjelasan|rubrik|pedoman\s*penskoran|penskoran|skor|level|cp|tp|materi|indikator)\s*[:=]\s*(.*)$/i.exec(L);
      if (mm) { var f = FIELDS[mm[1].toLowerCase().replace(/\s+/g, ' ')]; q[f] = mm[2]; last = f; return; }
      var om = /^\(?([A-Za-z])[.)]\s+(.+)$/.exec(L);
      if (om && !q.stmts.length && last !== 'expl' && last !== 'rub') { q.opts.push(om[2]); last = 'opt'; return; }
      if (last === 'text') q.text += ' ' + L;
      else if (last === 'opt') q.opts[q.opts.length - 1] += ' ' + L;
      else if (last === 'stmt') q.stmts[q.stmts.length - 1].text += ' ' + L;
      else if (last) q[last] += (q[last] ? '\n' : '') + L;
      return;
    }
    if (stimBuf) stimBuf.content.push(L); else pre.push(L);
  });
  endQ();
  if (stimBuf) W.push('Wacana "' + stimBuf.title + '" tidak diikuti soal dan diabaikan.');
  items = items.filter(function (it) { return it.questions.length; });
  if (!items.length) W.push('Tidak ada soal terdeteksi. Gunakan format template (lihat tombol Unduh Template Word).');
  return { items: items, warnings: W, total: items.reduce(function (a, b) { return a + b.questions.length; }, 0) };
}

/** Teks dokumen Google dengan penomoran otomatis (1. / A.) dipulihkan, tabel dijadikan baris "sel | sel". */
function docToText_(body) {
  var out = [], counters = {};
  for (var i = 0; i < body.getNumChildren(); i++) {
    var ch = body.getChild(i), ty = ch.getType();
    if (ty === DocumentApp.ElementType.PARAGRAPH) out.push(ch.asParagraph().getText());
    else if (ty === DocumentApp.ElementType.LIST_ITEM) {
      var li = ch.asListItem(), lid = li.getListId(), lvl = li.getNestingLevel(), key = lid + '|' + lvl;
      Object.keys(counters).forEach(function (k) { if (k.indexOf(lid + '|') === 0 && Number(k.split('|')[1]) > lvl) delete counters[k]; });
      counters[key] = (counters[key] || 0) + 1;
      var g = li.getGlyphType(), n = counters[key], pre = '';
      if (g === DocumentApp.GlyphType.NUMBER) pre = n + '. ';
      else if (g === DocumentApp.GlyphType.LATIN_UPPER) pre = String.fromCharCode(64 + ((n - 1) % 26) + 1) + '. ';
      else if (g === DocumentApp.GlyphType.LATIN_LOWER) pre = String.fromCharCode(96 + ((n - 1) % 26) + 1) + '. ';
      out.push(pre + li.getText());
    } else if (ty === DocumentApp.ElementType.TABLE) {
      var t = ch.asTable();
      for (var r = 0; r < t.getNumRows(); r++) { var cells = []; for (var c = 0; c < t.getRow(r).getNumCells(); c++) cells.push(t.getRow(r).getCell(c).getText().trim()); out.push(cells.join(' | ')); }
    }
  }
  return out.join('\n');
}
/** Word/PDF -> Google Doc sementara (PDF melalui OCR Google) -> teks -> parser. */
function importDoc_(p, ctx) {
  if (!p.b64 || p.b64.length > 12000000) throw new Error('Berkas kosong atau terlalu besar (maks ±8 MB).');
  var mime = p.mime || (/\.pdf$/i.test(p.name || '') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  var boundary = 'smartedu' + uid_(), meta = { name: 'impor-' + uid_(), mimeType: 'application/vnd.google-apps.document' };
  var payload = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + boundary + '\r\nContent-Type: ' + mime + '\r\nContent-Transfer-Encoding: base64\r\n\r\n' + p.b64 + '\r\n--' + boundary + '--';
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&ocrLanguage=id', {
    method: 'post', contentType: 'multipart/related; boundary=' + boundary, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: payload, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('Konversi berkas gagal (HTTP ' + r.getResponseCode() + '). Pastikan berkas .docx/.pdf valid, lalu jalankan authorizeAll() dan terbitkan ulang.');
  var id = JSON.parse(r.getContentText()).id, text;
  try { text = docToText_(DocumentApp.openById(id).getBody()); } finally { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} }
  var res = parseQuestionText_(text);
  log_(ctx, 'IMPOR_DOKUMEN', (p.name || '') + ' (' + res.total + ' soal)');
  res.chars = text.length;
  return res;
}
/** Template Word (format baku) yang dapat diisi lalu diimpor kembali. */
function templateDoc_(p, ctx) {
  var lines = [
    'TEMPLATE IMPOR SOAL — SMARTEDU ENTERPRISE',
    'PETUNJUK: hapus contoh di bawah, ganti dengan soal Anda. Baris petunjuk ini diabaikan saat impor. Setiap soal diawali [PG], [PGK], [BS], [RT], atau [URAIAN] lalu nomor.',
    'Opsi ditulis A. B. C. D. (PGK sampai E). Kunci pada baris "Kunci:". Pernyataan [BS]/[RT] ditulis: 1) pernyataan | BENAR  (atau SALAH / RELEVAN / TIDAK RELEVAN).',
    'Opsional per soal: Pembahasan:, Skor:, Level: (C4/C5/C6/TKA), CP:, TP:, Materi:, Indikator:, Rubrik: (uraian).',
    '',
    '[WACANA] Contoh Judul Wacana',
    'Tuliskan isi wacana/teks stimulus di sini. Beberapa soal setelahnya akan memakai wacana yang sama sampai muncul [WACANA] berikutnya.',
    '',
    '[PG] 1. Contoh soal pilihan ganda: manakah pernyataan yang paling tepat berdasarkan wacana?',
    'A. Opsi pertama',
    'B. Opsi kedua',
    'C. Opsi ketiga',
    'D. Opsi keempat',
    'Kunci: B',
    'Pembahasan: Alasan mengapa B benar.',
    'Level: C4',
    'Indikator: Disajikan teks, peserta didik dapat menganalisis ... dengan tepat.',
    '',
    '[PGK] 2. Contoh PG kompleks: pilih SEMUA pernyataan yang benar.',
    'A. Pernyataan satu',
    'B. Pernyataan dua',
    'C. Pernyataan tiga',
    'D. Pernyataan empat',
    'E. Pernyataan lima',
    'Kunci: A, C',
    '',
    '[BS] 3. Tentukan Benar atau Salah setiap pernyataan berikut.',
    '1) Pernyataan pertama | BENAR',
    '2) Pernyataan kedua | SALAH',
    '3) Pernyataan ketiga | BENAR',
    '',
    '[RT] 4. Tentukan relevan atau tidak relevan informasi berikut terhadap permasalahan.',
    '1) Informasi pertama | RELEVAN',
    '2) Informasi kedua | TIDAK RELEVAN',
    '',
    '[URAIAN] 5. Contoh soal uraian: jelaskan alasan Anda.',
    'Kunci: Jawaban model singkat.',
    'Rubrik: Skor 4 bila ...; skor 2 bila ...; skor 0 bila ...',
    'Skor: 4'
  ];
  var doc = DocumentApp.create('tmp-template-' + uid_()), body = doc.getBody();
  body.clear(); lines.forEach(function (l, i) { var pp = body.appendParagraph(l); if (i === 0) { pp.setBold(true); pp.setFontSize(14); } else if (i >= 1 && i <= 3) { pp.setItalic(true); pp.setFontSize(10); } });
  doc.saveAndClose();
  var file = DriveApp.getFileById(doc.getId()), bytes;
  try { bytes = exportDocBytes_(doc.getId(), 'docx'); } finally { file.setTrashed(true); }
  return { name: 'Template-Impor-Soal.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', b64: Utilities.base64Encode(bytes) };
}

/* ---- Impor dari Google Form ---- */
function importForm_(p, ctx) {
  var url = String(p.url || '').trim();
  if (/\/forms\/d\/e\//.test(url)) throw new Error('Gunakan tautan MODE EDIT (…/forms/d/ID/edit), bukan tautan pengisian (…/d/e/…/viewform).');
  var m = /\/forms\/d\/([\w-]+)/.exec(url) || /^([\w-]{20,})$/.exec(url), form;
  if (!m) throw new Error('Tautan Google Form tidak valid.');
  try { form = FormApp.openById(m[1]); } catch (e) { throw new Error('Form tidak dapat dibuka. Pastikan akun pemilik skrip memiliki akses edit ke form tersebut (bagikan form ke akun itu).'); }
  var T = FormApp.ItemType, items = [], W = [], item = null, stim = null, no = 0;
  function startItem(st) { item = { stimulus: st, questions: [] }; items.push(item); }
  function cur() { if (!item) startItem(null); return item; }
  function clean(t) { return String(t || '').replace(/^\s*\d+\s*[.)]\s*/, '').trim(); }
  function opt(t) { return String(t || '').replace(/^\s*[A-E]\s*[.)]\s+/, '').trim(); }
  function fb(it) { try { var f = it.getFeedbackForIncorrect(); return f ? f.getText() : ''; } catch (e) { return ''; } }
  function pts(it) { try { return it.getPoints(); } catch (e) { return 0; } }
  form.getItems().forEach(function (it) {
    var ty = it.getType(), title = it.getTitle() || '', help = it.getHelpText() || '';
    if (ty === T.PAGE_BREAK || ty === T.SECTION_HEADER) {
      if (help.trim()) { startItem({ title: title.replace(/^Wacana\s*:\s*/i, '').trim() || 'Wacana', content_text: help.trim(), cognitive_level: '' }); }
      return;
    }
    if (ty === T.TEXT && /^(nama|kelas|absen|nis|nomor|email|no\.)/i.test(title.trim())) return;
    no++;
    var label = 'Soal ' + no, q = null;
    if (ty === T.MULTIPLE_CHOICE || ty === T.LIST) {
      var a = ty === T.LIST ? it.asListItem() : it.asMultipleChoiceItem(), ch = a.getChoices(), ob = { A: '', B: '', C: '', D: '' }, key = '';
      ch.forEach(function (c, i) { if (i < 4) { ob['ABCD'.charAt(i)] = opt(c.getValue()); if (ty === T.MULTIPLE_CHOICE && c.isCorrectAnswer()) key = 'ABCD'.charAt(i); } });
      if (ch.length !== 4) W.push(label + ': ' + ch.length + ' pilihan (PG biasa harus 4; kelebihan dipotong).');
      if (!key) W.push(label + ': kunci jawaban belum ditandai di Form — pilih kunci pada pratinjau.');
      q = { question_type: 'PG_BIASA', question_text: clean(title), options_json: ob, answer_key_json: { correct: key } };
    } else if (ty === T.CHECKBOX) {
      var cb = it.asCheckboxItem(), cc = cb.getChoices(), o2 = {}, ks = [];
      cc.forEach(function (c, i) { if (i < 5) { var l = 'ABCDE'.charAt(i); o2[l] = opt(c.getValue()); if (c.isCorrectAnswer()) ks.push(l); } });
      if (ks.length < 2) W.push(label + ': PG kompleks perlu minimal 2 kunci — periksa pada pratinjau.');
      q = { question_type: 'PG_KOMPLEKS', question_text: clean(title).replace(/\s*\(pilih lebih dari satu\)\s*$/i, ''), options_json: o2, answer_key_json: { correct: ks } };
    } else if (ty === T.GRID) {
      var g = it.asGridItem(), rows = g.getRows(), cols = g.getColumns().map(function (x) { return String(x).toUpperCase(); });
      var bs = cols.some(function (x) { return /BENAR/.test(x); }), rt = cols.some(function (x) { return /RELEVAN/.test(x); }), t2 = rt && !bs ? 'RELEVAN_TIDAK' : 'BENAR_SALAH';
      var km = /Kunci guru:\s*([^)]*)\)/i.exec(help), ans = {}, sts = rows.map(function (r, i) { return { id: i + 1, text: String(r).replace(/^\s*\d+\s*[.)]\s*/, '') }; });
      if (km) km[1].split(/;/).forEach(function (pr) { var z = pr.split('='); if (z.length === 2) ans[Number(z[0])] = normAns_(z[1], t2); });
      sts.forEach(function (s) { if (!ans[s.id]) { ans[s.id] = ''; } });
      if (!km) W.push(label + ': kunci pernyataan (grid) tidak tersedia di Form — isi pada pratinjau.');
      q = { question_type: t2, question_text: clean(title), options_json: { statements: sts }, answer_key_json: { answers: ans } };
    } else if (ty === T.PARAGRAPH_TEXT || ty === T.TEXT) {
      var rub = /Pedoman penskoran \(guru\):\s*([\s\S]*)$/i.exec(help);
      q = { question_type: 'URAIAN', question_text: clean(title), options_json: {}, answer_key_json: { answer: '' }, scoring_rubric: rub ? rub[1].trim() : '' };
    } else return;
    q.explanation_text = fb(it); q.cognitive_level = 'L3_C4';
    var pt = pts(it); q.max_score = pt > 0 ? pt : QDEF_SCORE_[q.question_type];
    cur().questions.push(q);
  });
  items = items.filter(function (x) { return x.questions.length; });
  if (!items.length) W.push('Tidak ada pertanyaan yang dapat dibaca dari Form ini.');
  log_(ctx, 'IMPOR_GOOGLE_FORM', form.getTitle());
  return { title: form.getTitle(), items: items, warnings: W, total: no };
}

/** Alamat Web App untuk dibagikan: guru/admin (biasa) dan siswa (?mode=siswa). */
function appLinks_() {
  var u = ScriptApp.getService().getUrl();
  return { staff: u, siswa: u + (u.indexOf('?') >= 0 ? '&' : '?') + 'mode=siswa' };
}

/* ------------------------------------------------------------------ */
/*  17. IMPOR PENGGUNA (GURU/ADMIN) DARI EXCEL                          */
/* ------------------------------------------------------------------ */
function genPass_() {
  var a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789', s = '';
  for (var i = 0; i < 8; i++) s += a.charAt(Math.floor(Math.random() * a.length));
  return s;
}
function usersImport_(p, ctx) {
  requireNotKepsek_(ctx);
  var rows = p.rows || [], out = { added: 0, updated: 0, errors: [], accounts: [] }, seen = {}, existing = {}, ins = [];
  if (rows.length > 500) throw new Error('Maksimal 500 baris per impor.');
  var needAssignedCol = rows.some(function (r) { return String(r.assigned_classes || r.kelas || r.class_name || '').trim() !== ''; });
  if (needAssignedCol) ensureUserAssignedCol_();
  dbAll_('users').forEach(function (u) { existing[String(u.username).toLowerCase()] = u; });
  rows.forEach(function (r, i) {
    try {
      var name = String(r.name || '').trim(), nip = String(r.nip || '').trim(), email = String(r.email || '').trim();
      if (!name) throw new Error('nama kosong');
      var uname = String(r.username || '').trim() || nip.replace(/\s+/g, '');
      if (!uname) throw new Error('username dan NIP sama-sama kosong');
      var key = uname.toLowerCase(); if (seen[key]) throw new Error('username "' + uname + '" ganda di dalam berkas'); seen[key] = 1;
      var roleTxt = String(r.role || '').trim();
      var role = /^(KEPSEK|KEPALA\s*SEKOLAH)/i.test(roleTxt) ? 'KEPSEK' : (/^(TAS|TU|TATA\s*USAHA)/i.test(roleTxt) ? 'TAS' : (/^ADMIN/i.test(roleTxt) ? 'ADMIN' : 'GURU'));
      var st = String(r.status || '').trim().toUpperCase(), ex = existing[key];
      var active = st ? !/^(NON|TIDAK|0|FALSE|N$|OFF)/.test(st) : (ex ? ex.is_active : true);
      var pw = String(r.password || '').trim();
      if (pw && pw.length < 6) throw new Error('password minimal 6 karakter');
      var rawCls = String(r.assigned_classes !== undefined ? r.assigned_classes : (r.kelas !== undefined ? r.kelas : (r.class_name || ''))).trim();
      var hasCls = rawCls !== '';
      var normCls = hasCls ? normUserAssignedClasses_(rawCls) : '';
      if (ex) {
        var self = ex.id === ctx.uid;   // akun yang sedang dipakai tidak boleh diturunkan/dinonaktifkan lewat impor
        var patch = { name: name, nip: nip, email: email, role: self ? ex.role : role, is_active: self ? true : active };
        if (hasCls) patch.assigned_classes = normCls;
        dbUpdate_('users', ex.id, patch);
        if (pw) { setPassword_(ex.id, pw); out.accounts.push({ name: name, username: ex.username, password: pw, role: self ? ex.role : role, generated: false, status: 'diperbarui' }); }
        out.updated++;
      } else {
        var gen = !pw; pw = pw || genPass_();
        var salt = uid_() + uid_();
        var obj = { name: name, nip: nip, email: email, role: role, username: uname, salt: salt, password_hash: hash_(salt, pw), apps_script_url: '', is_active: active };
        if (hasCls) obj.assigned_classes = normCls;
        ins.push(obj);
        out.accounts.push({ name: name, username: uname, password: pw, role: role, generated: gen, status: 'baru' });
        out.added++;
      }
    } catch (e) { out.errors.push('Baris ' + (i + 1) + ': ' + e.message); }
  });
  dbInsertMany_('users', ins);
  log_(ctx, 'IMPOR_PENGGUNA', out.added + ' baru, ' + out.updated + ' diperbarui');
  return out;
}

/* ------------------------------------------------------------------ */
/*  18. PENILAIAN — Daftar Nilai (formatif, sumatif, SAS, rapor, rank) */
/* ------------------------------------------------------------------ */
function gradeCodes_() {
  var a = [], l, t;
  for (l = 1; l <= 4; l++) for (t = 1; t <= 4; t++) a.push('F' + l + '_' + t);
  for (l = 1; l <= 4; l++) a.push('S' + l);
  a.push('SAS');
  return a;
}
function gradeCfgDefault_() { return { lm_names: ['', '', '', ''], tp_texts: {}, dates: {}, weights: { f: 30, s: 40, sas: 30 }, notes: '' }; }
/** Nilai akhir = rata-rata tertimbang komponen yang terisi (formatif, sumatif lingkup materi, SAS), dibulatkan. */
function computeFinal_(sc, cfg) {
  var f = [], s = [], w = (cfg && cfg.weights) || { f: 30, s: 40, sas: 30 }, parts = [];
  gradeCodes_().forEach(function (c) {
    var v = sc[c]; if (v === null || v === undefined || v === '') return; v = Number(v); if (isNaN(v)) return;
    if (/^F/.test(c)) f.push(v); else if (/^S\d$/.test(c)) s.push(v);
  });
  if (f.length) parts.push([mean_(f), Number(w.f) || 0]);
  if (s.length) parts.push([mean_(s), Number(w.s) || 0]);
  if (sc.SAS !== null && sc.SAS !== undefined && sc.SAS !== '' && !isNaN(Number(sc.SAS))) parts.push([Number(sc.SAS), Number(w.sas) || 0]);
  var tw = parts.reduce(function (a, p) { return a + p[1]; }, 0);
  if (!parts.length || !tw) return null;
  return Math.round(parts.reduce(function (a, p) { return a + p[0] * p[1]; }, 0) / tw);
}
function gradeSheet_(p, ctx) {
  if (!p.class_id || !p.subject_id) throw new Error('Pilih kelas dan mata pelajaran.');
  var cls = dbGet_('classes', p.class_id), sub = dbGet_('subjects', p.subject_id);
  if (!cls || !sub) throw new Error('Kelas atau mapel tidak ditemukan.');
  if (!isSupervisor_(ctx) && !canAccessClass_(ctx, cls.id)) throw new Error('Kelas ' + cls.name + ' bukan kelas tanggung jawab Anda.');
  var targetUid = (isSupervisor_(ctx) && p.teacher_id) ? String(p.teacher_id) : ctx.uid;
  var per = reqPeriod_(p), actPer = schoolPeriod_(), sch = dbAll_('school_profiles')[0] || {}, me = dbGet_('users', targetUid) || {};
  var year = per.academic_year;
  var sem = per.is_archive ? per.semester : (normSem_(p.semester || per.semester) || per.semester);
  var isArchSheet = !samePeriod_(year, sem, actPer.academic_year, actPer.semester);
  var sheet = dbWhere_('grade_sheets', function (x) {
    return x.teacher_id === targetUid && x.class_id === cls.id && x.subject_id === sub.id && matchPeriod_(x.academic_year, x.semester, { academic_year: year, semester: sem });
  })[0];
  if (!sheet) {
    if (isArchSheet || ctx.role === 'KEPSEK' || (isSupervisor_(ctx) && targetUid !== ctx.uid)) {
      sheet = { id: '', teacher_id: targetUid, class_id: cls.id, subject_id: sub.id, academic_year: year, semester: sem, kkm: Number(getSetting_('kkm_default', 75)), config_json: gradeCfgDefault_() };
    } else {
      sheet = dbInsert_('grade_sheets', { teacher_id: targetUid, class_id: cls.id, subject_id: sub.id, academic_year: year, semester: sem, kkm: Number(getSetting_('kkm_default', 75)), config_json: gradeCfgDefault_(), updated_at: now_() });
    }
  }
  var cfg = sheet.config_json && typeof sheet.config_json === 'object' ? sheet.config_json : gradeCfgDefault_(), base = gradeCfgDefault_();
  Object.keys(base).forEach(function (k) { if (cfg[k] === undefined || cfg[k] === null) cfg[k] = base[k]; });
  var gm = {};
  if (sheet.id) dbWhere_('grades', function (g) { return g.sheet_id === sheet.id; }).forEach(function (g) { gm[g.student_id] = g; });
  var students = dbWhere_('students', function (s) { return s.class_id === cls.id && matchYear_(s.academic_year, year); }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id'); }).map(function (s) {
    return { id: s.id, nis: s.nis, nisn: s.nisn, name: s.name, gender: s.gender, scores: (gm[s.id] && gm[s.id].scores_json && typeof gm[s.id].scores_json === 'object') ? gm[s.id].scores_json : {} };
  });
  return {
    sheet: { id: sheet.id, kkm: sheet.kkm, config: cfg, teacher_id: targetUid },
    readonly: isArchSheet || ctx.role === 'KEPSEK' || !sheet.id,
    missing_sheet: !sheet.id,
    students: students,
    header: {
      school: { school_name: sch.school_name || '', address: sch.address || '', city: sch.city || '', headmaster_name: sch.headmaster_name || '', headmaster_nip: sch.headmaster_nip || '' },
      teacher: { name: me.name || ctx.name, nip: me.nip || '' },
      cls: { id: cls.id, name: cls.name, homeroom: cls.homeroom_teacher || '', homeroom_nip: cls.homeroom_nip || '', grade_level: cls.grade_level },
      subject: { id: sub.id, name: sub.name }, academic_year: year, semester: sem, kkm: sheet.kkm
    }
  };
}
function gradeSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var sheet = dbGet_('grade_sheets', p.sheet_id);
  if (!sheet || (!isAdmin_(ctx) && sheet.teacher_id !== ctx.uid)) throw new Error('Lembar nilai tidak ditemukan atau bukan milik Anda.');
  var actPer = schoolPeriod_();
  if (normYear_(sheet.academic_year) && !samePeriod_(sheet.academic_year, sheet.semester || actPer.semester, actPer.academic_year, actPer.semester)) {
    throw new Error('Mode Arsip (Hanya Baca): Nilai periode ' + (sheet.semester || '') + ' ' + sheet.academic_year + ' tidak dapat diubah.');
  }
  var cfg = sheet.config_json && typeof sheet.config_json === 'object' ? sheet.config_json : gradeCfgDefault_(), patch = { updated_at: now_() };
  if (p.config) {
    var c = p.config, codes = gradeCodes_(), ok = {};
    cfg.lm_names = [0, 1, 2, 3].map(function (i) { return String((c.lm_names || [])[i] || '').slice(0, 150); });
    cfg.tp_texts = {}; Object.keys(c.tp_texts || {}).forEach(function (k) { if (/^LM[1-4]TP[1-4]$/.test(k)) cfg.tp_texts[k] = String(c.tp_texts[k] || '').slice(0, 400); });
    cfg.dates = {}; Object.keys(c.dates || {}).forEach(function (k) { if (codes.indexOf(k) >= 0 && String(c.dates[k] || '').trim()) cfg.dates[k] = String(c.dates[k]).slice(0, 12); });
    var w = c.weights || {}; cfg.weights = { f: Math.max(0, Number(w.f) || 0), s: Math.max(0, Number(w.s) || 0), sas: Math.max(0, Number(w.sas) || 0) };
    cfg.notes = String(c.notes || '').slice(0, 600);
    patch.config_json = cfg;
  }
  if (p.kkm !== undefined && p.kkm !== null && p.kkm !== '') patch.kkm = Math.max(0, Math.min(100, Number(p.kkm) || 0));
  dbUpdate_('grade_sheets', sheet.id, patch);
  var kkm = patch.kkm !== undefined ? patch.kkm : sheet.kkm, codes2 = gradeCodes_(), saved = 0, ins = [];
  var gm = {}; dbWhere_('grades', function (g) { return g.sheet_id === sheet.id; }).forEach(function (g) { gm[g.student_id] = g; });
  (p.students || []).forEach(function (st) {
    var stu = dbGet_('students', st.student_id); if (!stu) return;
    var sc = {}; codes2.forEach(function (code) { var v = (st.scores || {})[code]; if (v === null || v === undefined || v === '') return; v = Number(v); if (!isNaN(v)) sc[code] = Math.max(0, Math.min(100, Math.round(v * 100) / 100)); });
    var fin = computeFinal_(sc, cfg), row = { scores_json: sc, final_score: fin, status: fin === null ? '' : (fin >= kkm ? 'TUNTAS' : 'TIDAK TUNTAS'), updated_at: now_() };
    if (gm[st.student_id]) dbUpdate_('grades', gm[st.student_id].id, row); else { row.sheet_id = sheet.id; row.student_id = st.student_id; ins.push(row); }
    saved++;
  });
  dbInsertMany_('grades', ins);
  log_(ctx, 'SIMPAN_NILAI', (dbGet_('subjects', sheet.subject_id) || {}).name + ' / ' + (dbGet_('classes', sheet.class_id) || {}).name + ' (' + saved + ' siswa)');
  return { saved: saved, at: now_() };
}
/** Nilai akhir ujian CBT (sesi selesai) per siswa, untuk diisikan ke kolom penilaian. */
function gradeFromExam_(p, ctx) {
  var pkg = ctx ? requirePkg_(p.package_id, ctx, false) : dbGet_('exam_packages', p.package_id);
  if (!pkg) throw new Error('Paket ujian tidak ditemukan.');
  var out = {};
  dbWhere_('exam_sessions', function (s) { return s.package_id === pkg.id && s.status === 'SELESAI'; }).forEach(function (s) { out[s.student_id] = Math.round(Number(s.final_score) || 0); });
  return { title: pkg.title, scores: out };
}

/* ------------------------------------------------------------------ */
/*  19. REKAP PRESENSI HARIAN (format Daftar Hadir Siswa per bulan)     */
/* ------------------------------------------------------------------ */
/** Status harian per siswa = gabungan seluruh jurnal pada tanggal itu; prioritas A > S > I > H. */
function presenceMonthly_(p, ctx) {
  if (!p.month || !p.class_id) throw new Error('Pilih bulan dan kelas.');
  var cls = dbGet_('classes', p.class_id);
  if (!cls) throw new Error('Kelas tidak ditemukan.');
  if (!isSupervisor_(ctx) && !canAccessClass_(ctx, cls.id)) throw new Error('Kelas ' + cls.name + ' bukan kelas tanggung jawab Anda.');
  var tid = scopeTeacher_(p, ctx), reqPer = reqPeriod_(p);
  var sch = dbAll_('school_profiles')[0] || {}, me = tid ? (dbGet_('users', tid) || {}) : (isSupervisor_(ctx) ? { name: 'Semua Guru', nip: '' } : (dbGet_('users', ctx.uid) || {}));
  var js = dbWhere_('teaching_journals', function (j) {
    return matchPeriod_(j.academic_year, j.semester, reqPer) && String(j.date).slice(0, 7) === p.month && j.class_id === cls.id && (!p.subject_id || j.subject_id === p.subject_id) && (isSupervisor_(ctx) ? (!tid || j.teacher_id === tid) : j.teacher_id === ctx.uid);
  });
  var jdate = {}, hasDay = {}; js.forEach(function (j) { jdate[j.id] = String(j.date).slice(8, 10); hasDay[jdate[j.id]] = (hasDay[jdate[j.id]] || 0) + 1; });
  var rank = { H: 1, I: 2, S: 3, A: 4 }, per = {};
  dbWhere_('attendances', function (a) { return jdate[a.journal_id]; }).forEach(function (a) {
    var d = jdate[a.journal_id], m = per[a.student_id] || (per[a.student_id] = {}), st = a.status || 'H';
    if (!m[d] || rank[st] > rank[m[d]]) m[d] = st;
  });
  var parts = p.month.split('-'), daysInMonth = new Date(Number(parts[0]), Number(parts[1]), 0).getDate();
  var students = dbWhere_('students', function (s) { return s.class_id === cls.id && matchYear_(s.academic_year, reqPer.academic_year); }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id'); }).map(function (s) {
    var m = per[s.id] || {}, c = { H: 0, S: 0, I: 0, A: 0 };
    Object.keys(m).forEach(function (d) { c[m[d]] = (c[m[d]] || 0) + 1; });
    var tot = c.H + c.S + c.I + c.A;
    return { id: s.id, nis: s.nis, nisn: s.nisn, name: s.name, gender: s.gender, days: m, H: c.H, S: c.S, I: c.I, A: c.A, pct: tot ? round_(c.H / tot * 100, 1) : null };
  });
  var subj = p.subject_id ? ((dbGet_('subjects', p.subject_id) || {}).name || '') : '';
  return {
    month: p.month, year: Number(parts[0]), monthNo: Number(parts[1]), daysInMonth: daysInMonth, sessions: js.length, hasDay: hasDay, students: students, subject: subj,
    holidays: monthHolidays_(p.month, daysInMonth), effective: effectiveDays_(Number(parts[0]), Number(parts[1]), daysInMonth),
    header: {
      school: { school_name: sch.school_name || '', address: sch.address || '', city: sch.city || '', headmaster_name: sch.headmaster_name || '', headmaster_nip: sch.headmaster_nip || '' },
      teacher: { name: me.name || ctx.name, nip: me.nip || '' },
      cls: { name: cls.name, homeroom: cls.homeroom_teacher || '', homeroom_nip: cls.homeroom_nip || '' },
      academic_year: reqPer.academic_year || sch.academic_year || '', semester: reqPer.semester || sch.semester || ''
    }
  };
}

/* ------------------------------------------------------------------ */
/*  20. PAKET UJIAN DARI PAKET SOAL BANK                                */
/* ------------------------------------------------------------------ */
/** Membuat paket ujian (DRAFT) dari seluruh soal pada satu paket soal bernama; wacana tetap utuh & berurutan. */
function pkgFromSet_(p, ctx) {
  requireNotKepsek_(ctx);
  var nm = String(p.set_name || '').trim();
  if (!nm) throw new Error('Pilih paket soal yang bernama.');
  var all = packageQuestions_({ set_name: nm, teacher_id: p.teacher_id }, ctx);
  if (!all.length) throw new Error('Paket soal "' + nm + '" tidak berisi soal.');
  var cnt = {}; all.forEach(function (q) { cnt[q.subject_id] = (cnt[q.subject_id] || 0) + 1; });
  var subj = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
  var qs = all.filter(function (q) { return q.subject_id === subj; });
  var mins = { PG_BIASA: 1.5, PG_KOMPLEKS: 2, BENAR_SALAH: 2, RELEVAN_TIDAK: 2, URAIAN: 5 };
  var est = Math.max(15, Math.ceil(qs.reduce(function (a, q) { return a + (mins[q.question_type] || 2); }, 0) / 5) * 5);
  var dur = Number(p.duration_minutes) > 0 ? Number(p.duration_minutes) : est;
  var saved = pkgSave_({
    pkg: {
      title: String(p.title || '').trim() || ('Ujian - ' + nm), subject_id: subj, class_id: (p.class_ids || []).join(','), exam_type: p.exam_type || 'PH', duration_minutes: dur,
      kkm: Number(getSetting_('kkm_default', 75)), token_interval: Number(getSetting_('token_interval', 15)), max_violations: Number(getSetting_('max_violations', 3)),
      status: 'DRAFT', shuffle_questions: true, shuffle_options: true, show_result: false
    },
    items: qs.map(function (q) { return { question_id: q.id, weight_score: q.max_score || 1 }; }), items_changed: true
  }, ctx);
  log_(ctx, 'PAKET_UJIAN_DARI_BANK', nm + ' (' + qs.length + ' soal)');
  return { id: saved.id, title: saved.title, q_count: qs.length, duration: dur, skipped: all.length - qs.length };
}

/* ------------------------------------------------------------------ */
/*  21. CADANGAN OTOMATIS DATABASE                                      */
/* ------------------------------------------------------------------ */
var BACKUP_PREFIX_ = 'CADANGAN SmartEdu ';
function backupFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('BACKUP_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('SmartEdu Backup'); props.setProperty('BACKUP_FOLDER_ID', f.getId());
  return f;
}
function backupFiles_(folder) {
  var out = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (String(f.getName()).indexOf(BACKUP_PREFIX_) === 0) out.push(f); }
  return out.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
}
/** Menyalin Spreadsheet database ke folder "SmartEdu Backup" dan menyisakan N cadangan terbaru. */
function doBackup_(source, ctx) {
  var props = PropertiesService.getScriptProperties(), ssId = props.getProperty('SS_ID');
  if (!ssId) throw new Error('Database belum disiapkan.');
  var name = BACKUP_PREFIX_ + Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HHmm') + ' (' + source + ')';
  var folder = backupFolder_(), copy = DriveApp.getFileById(ssId).makeCopy(name, folder);
  var keep = Math.max(3, Number(getSetting_('backup_keep', 14)) || 14), files = backupFiles_(folder), removed = 0;
  files.slice(keep).forEach(function (f) { f.setTrashed(true); removed++; });
  var info = { time: now_(), ok: true, name: name, id: copy.getId(), url: copy.getUrl(), source: source, kept: Math.min(files.length, keep), removed: removed };
  props.setProperty('LAST_BACKUP', JSON.stringify(info));
  log_(ctx || null, 'CADANGAN', name);
  return info;
}
/** Dipanggil oleh pemicu harian (dan dapat dijalankan manual dari editor). */
function backupDatabase() {
  try { return doBackup_('otomatis', null); }
  catch (e) {
    PropertiesService.getScriptProperties().setProperty('LAST_BACKUP', JSON.stringify({ time: now_(), ok: false, msg: String(e && e.message ? e.message : e) }));
    try { log_(null, 'CADANGAN_GAGAL', String(e && e.message ? e.message : e)); } catch (x) {}
    throw e;
  }
}
function backupTriggers_() { return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'backupDatabase'; }); }
function backupStatus_() {
  var props = PropertiesService.getScriptProperties(), last = null;
  try { last = JSON.parse(props.getProperty('LAST_BACKUP') || 'null'); } catch (e) {}
  var folder = backupFolder_(), list = backupFiles_(folder).slice(0, 15).map(function (f) {
    return { id: f.getId(), name: f.getName(), created: f.getDateCreated().toISOString(), url: f.getUrl() };
  });
  return {
    last: last, auto: backupTriggers_().length > 0, hour: Number(getSetting_('backup_hour', 2)), keep: Number(getSetting_('backup_keep', 14)),
    tz: Session.getScriptTimeZone(), folder_url: folder.getUrl(), backups: list, active: activeDbInfo_()
  };
}
function backupRun_(p, ctx) { doBackup_('manual', ctx); return backupStatus_(); }
/** Mengaktifkan/mematikan cadangan harian (idempoten) dan menyimpan jumlah cadangan yang dipertahankan. */
function backupTrigger_(p, ctx) {
  if (p.keep !== undefined && p.keep !== '') setSetting_('backup_keep', Math.max(3, Math.min(60, Number(p.keep) || 14)));
  var hour = Math.max(0, Math.min(23, Number(p.hour))); if (isNaN(hour)) hour = Number(getSetting_('backup_hour', 2));
  backupTriggers_().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (p.enable) { ScriptApp.newTrigger('backupDatabase').timeBased().everyDays(1).atHour(hour).create(); setSetting_('backup_hour', hour); }
  log_(ctx, p.enable ? 'CADANGAN_HARIAN_AKTIF' : 'CADANGAN_HARIAN_MATI', 'jam ' + hour);
  return backupStatus_();
}

/* ------------------------------------------------------------------ */
/*  22. KALENDER AKADEMIK (libur nasional, cuti bersama, libur sekolah) */
/* ------------------------------------------------------------------ */
function ymdDiff_(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
function ymdAdd_(s, n) { var d = new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000); return d.toISOString().slice(0, 10); }
/** Peta tanggal libur pada rentang [from,to]: { 'YYYY-MM-DD': {title,type} } (hanya agenda bertanda libur). */
function calHolidays_(from, to) {
  var map = {};
  dbWhere_('calendar_events', function (e) { return e.is_holiday && e.start_date <= to && (e.end_date || e.start_date) >= from; }).forEach(function (e) {
    var d = e.start_date < from ? from : e.start_date, end = (e.end_date || e.start_date) > to ? to : (e.end_date || e.start_date), g = 0;
    while (d <= end && g++ < 400) { if (!map[d] || e.type === 'LIBUR_NASIONAL') map[d] = { title: e.title, type: e.type }; d = ymdAdd_(d, 1); }
  });
  return map;
}
function monthHolidays_(month, n) {
  var all = calHolidays_(month + '-01', month + '-' + ('0' + n).slice(-2)), out = {};
  Object.keys(all).forEach(function (k) { out[k.slice(8, 10)] = all[k]; });
  return out;
}
/** Hari efektif = bukan Minggu, bukan Sabtu (bila sekolah 5 hari), bukan hari libur. */
function effectiveDays_(y, m, n) {
  var five = Number(getSetting_('school_days', 6)) === 5, hol = monthHolidays_(y + '-' + ('0' + m).slice(-2), n), c = 0;
  for (var d = 1; d <= n; d++) {
    var dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (dow === 0 || (five && dow === 6) || hol[('0' + d).slice(-2)]) continue;
    c++;
  }
  return c;
}
/** Daftar resmi — sumber: SKB 3 Menteri. Tanggal Idul Fitri/Idul Adha dapat disesuaikan oleh Menteri Agama (verifikasi ulang). */
function holidaySeed_() {
  var S26 = 'SKB 3 Menteri No. 1497/2/5 Tahun 2025 (libur 2026)', S27 = 'SKB 3 Menteri No. 1205/3/2 Tahun 2026 (libur 2027)', LN = 'LIBUR_NASIONAL', CB = 'CUTI_BERSAMA';
  return [
    ['2026-08-17', '2026-08-17', 'Proklamasi Kemerdekaan RI', LN, S26], ['2026-08-25', '2026-08-25', 'Maulid Nabi Muhammad SAW', LN, S26],
    ['2026-12-24', '2026-12-24', 'Cuti Bersama Kelahiran Yesus Kristus (Natal)', CB, S26], ['2026-12-25', '2026-12-25', 'Kelahiran Yesus Kristus (Natal)', LN, S26],
    ['2027-01-01', '2027-01-01', 'Tahun Baru 2027 Masehi', LN, S27], ['2027-01-05', '2027-01-05', 'Isra Mikraj Nabi Muhammad SAW 1448 H', LN, S27],
    ['2027-02-05', '2027-02-05', 'Cuti Bersama Tahun Baru Imlek 2578 Kongzili', CB, S27], ['2027-02-06', '2027-02-06', 'Tahun Baru Imlek 2578 Kongzili', LN, S27],
    ['2027-03-08', '2027-03-08', 'Hari Suci Nyepi (Tahun Baru Saka 1949)', LN, S27], ['2027-03-09', '2027-03-09', 'Cuti Bersama Idul Fitri 1448 H', CB, S27],
    ['2027-03-10', '2027-03-11', 'Idul Fitri 1448 H', LN, S27], ['2027-03-12', '2027-03-12', 'Cuti Bersama Idul Fitri 1448 H', CB, S27], ['2027-03-15', '2027-03-15', 'Cuti Bersama Idul Fitri 1448 H', CB, S27],
    ['2027-03-25', '2027-03-25', 'Cuti Bersama Wafat Yesus Kristus', CB, S27], ['2027-03-26', '2027-03-26', 'Wafat Yesus Kristus', LN, S27], ['2027-03-28', '2027-03-28', 'Kebangkitan Yesus Kristus (Paskah)', LN, S27],
    ['2027-05-01', '2027-05-01', 'Hari Buruh Internasional', LN, S27], ['2027-05-06', '2027-05-06', 'Kenaikan Yesus Kristus', LN, S27],
    ['2027-05-17', '2027-05-17', 'Idul Adha 1448 H', LN, S27], ['2027-05-18', '2027-05-18', 'Cuti Bersama Idul Adha 1448 H', CB, S27], ['2027-05-19', '2027-05-19', 'Cuti Bersama Hari Raya Waisak 2571 BE', CB, S27],
    ['2027-05-20', '2027-05-20', 'Hari Raya Waisak 2571 BE', LN, S27], ['2027-06-01', '2027-06-01', 'Hari Lahir Pancasila', LN, S27], ['2027-06-06', '2027-06-06', '1 Muharam Tahun Baru Islam 1449 H', LN, S27],
    ['2027-08-15', '2027-08-15', 'Maulid Nabi Muhammad SAW', LN, S27], ['2027-08-17', '2027-08-17', 'Proklamasi Kemerdekaan RI', LN, S27],
    ['2027-12-24', '2027-12-24', 'Cuti Bersama Kelahiran Yesus Kristus (Natal)', CB, S27], ['2027-12-25', '2027-12-25', 'Kelahiran Yesus Kristus (Natal)', LN, S27], ['2027-12-26', '2027-12-26', 'Isra Mikraj Nabi Muhammad SAW 1449 H', LN, S27]
  ];
}
/** Memuat libur nasional/cuti bersama resmi (idempoten: tanggal+judul yang sama dilewati). */
function calendarSeed_(p, ctx) {
  var have = {}; dbAll_('calendar_events').forEach(function (e) { have[e.start_date + '|' + e.title] = 1; });
  var rows = [], skipped = 0;
  holidaySeed_().forEach(function (r) {
    if (have[r[0] + '|' + r[2]]) { skipped++; return; }
    rows.push({ start_date: r[0], end_date: r[1], title: r[2], type: r[3], is_holiday: true, source: r[4], notes: '', created_by: ctx.uid });
  });
  dbInsertMany_('calendar_events', rows);
  log_(ctx, 'MUAT_LIBUR_NASIONAL', rows.length + ' ditambah, ' + skipped + ' dilewati');
  return { added: rows.length, skipped: skipped };
}

/* ------------------------------------------------------------------ */
/*  23. GENERATOR PERANGKAT AJAR: ATP, PROTA, PROMES, MODUL AJAR        */
/*      Prota & Promes dihitung dari Kalender Akademik (deterministik)  */
/* ------------------------------------------------------------------ */
var DPL_PM_ = ['Keimanan dan Ketakwaan terhadap Tuhan YME', 'Kewargaan', 'Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Kesehatan', 'Komunikasi'];
var DPL_KM_ = ['Beriman, Bertakwa kepada Tuhan YME, dan Berakhlak Mulia', 'Berkebinekaan Global', 'Bergotong Royong', 'Mandiri', 'Bernalar Kritis', 'Kreatif'];
var DOC_TYPES_ = ['ATP', 'MODUL_AJAR'];

function docList_(p, ctx) {
  var sm = mapBy_('subjects'), um = mapBy_('users'), tid = scopeTeacher_(p, ctx), per = reqPeriod_(p);
  return dbWhere_('teaching_docs', function (d) {
    return matchPeriod_(d.academic_year, d.semester, per) && (isSupervisor_(ctx) ? (!tid || d.teacher_id === tid) : d.teacher_id === ctx.uid) && (!p.doc_type || d.doc_type === p.doc_type);
  })
    .sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); })
    .map(function (d) {
      var o = pub_(d); delete o.content_json;
      o.subject_name = (sm[d.subject_id] || {}).name || '-';
      o.teacher_name = (um[d.teacher_id] || {}).name || '-';
      o.can_edit = !per.is_archive && (isAdmin_(ctx) || (ctx.role === 'GURU' && d.teacher_id === ctx.uid));
      return o;
    });
}
function docGet_(p, ctx) {
  var d = dbGet_('teaching_docs', p.id);
  if (!d || !canReadOwned_(d.teacher_id, ctx)) throw new Error('Dokumen tidak ditemukan.');
  var o = pub_(d);
  o.subject_name = (dbGet_('subjects', d.subject_id) || {}).name || '-';
  o.teacher_name = (dbGet_('users', d.teacher_id) || {}).name || '-';
  o.can_edit = !reqPeriod_(p).is_archive && (isAdmin_(ctx) || (ctx.role === 'GURU' && d.teacher_id === ctx.uid));
  return o;
}
function docSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var d = p.doc || {}, per = reqPeriod_(p);
  if (DOC_TYPES_.indexOf(d.doc_type) < 0) throw new Error('Jenis dokumen tidak valid.');
  if (!String(d.title || '').trim()) throw new Error('Judul dokumen wajib diisi.');
  if (!d.subject_id || !dbGet_('subjects', d.subject_id)) throw new Error('Pilih mata pelajaran.');
  if (!d.content || typeof d.content !== 'object') throw new Error('Isi dokumen kosong.');
  var cpr = cpFind_(d.subject_id, d.grade_level);
  d.content.cp_status = (cpr && cpr.status === 'DIVERIFIKASI') ? 'DIVERIFIKASI' : 'BELUM_DIVERIFIKASI';
  d.content.cp_source = cpr ? (cpr.source || '') : '';
  var js = JSON.stringify(d.content); if (js.length > 45000) throw new Error('Dokumen terlalu besar untuk disimpan (maks. ±45 KB). Ringkas isinya.');
  var cur = d.id ? dbGet_('teaching_docs', d.id) : null, saved;
  var data = {
    doc_type: d.doc_type, title: String(d.title).trim().slice(0, 200), subject_id: d.subject_id, grade_level: Number(d.grade_level) || 7,
    semester: normSem_(d.semester) || (cur && normSem_(cur.semester)) || per.semester,
    academic_year: normYear_(d.academic_year) || (cur && normYear_(cur.academic_year)) || per.academic_year,
    content_json: d.content, updated_at: now_()
  };
  if (cur) { if (!isAdmin_(ctx) && cur.teacher_id !== ctx.uid) throw new Error('Hanya pemilik yang dapat mengubah.'); if (JSON.stringify(cur.content_json) !== JSON.stringify(data.content_json) || cur.title !== data.title) versionArchive_(cur); saved = dbUpdate_('teaching_docs', cur.id, data); }
  else { data.teacher_id = ctx.uid; saved = dbInsert_('teaching_docs', data); }
  log_(ctx, 'SIMPAN_PERANGKAT_' + data.doc_type, data.title);
  return { id: saved.id, updated_at: saved.updated_at };
}
function docDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var d = dbGet_('teaching_docs', p.id);
  if (!d) return true;
  if (!isAdmin_(ctx) && d.teacher_id !== ctx.uid) throw new Error('Hanya pemilik yang dapat menghapus.');
  dbDelete_('teaching_docs', d.id); dbDeleteWhere_('teaching_doc_versions', function (v) { return v.doc_id === d.id; }); log_(ctx, 'HAPUS_PERANGKAT', d.title);
  return true;
}

/* ---- Kalender -> pekan efektif -> kapasitas JP ---- */
function planWeeks_(start, end) {
  var five = Number(getSetting_('school_days', 6)) === 5, hol = calHolidays_(start, end), weeks = [], guard = 0;
  var dow = new Date(start + 'T00:00:00Z').getUTCDay(), mon = ymdAdd_(start, -((dow + 6) % 7));
  for (; mon <= end && guard++ < 60; mon = ymdAdd_(mon, 7)) {
    var eff = 0;
    for (var i = 0; i < (five ? 5 : 6); i++) { var d = ymdAdd_(mon, i); if (d < start || d > end || hol[d]) continue; eff++; }
    weeks.push({ mon: mon, eff: eff });
  }
  return weeks;
}
function checkRange_(r, label) {
  var re = /^\d{4}-\d{2}-\d{2}$/;
  if (!r || !re.test(String(r.start)) || !re.test(String(r.end))) throw new Error('Tanggal ' + label + ' tidak valid.');
  if (r.end < r.start) throw new Error('Tanggal selesai ' + label + ' harus setelah tanggal mulai.');
  if (ymdDiff_(r.start, r.end) > 260) throw new Error('Rentang ' + label + ' terlalu panjang.');
}
/** Kapasitas JP per pekan = JP/pekan x (hari efektif pekan itu / hari sekolah per pekan), dibulatkan. */
function semesterInfo_(r, jpw, days) {
  var weeks = planWeeks_(r.start, r.end), cap = 0;
  weeks.forEach(function (w) { w.cap = Math.round(jpw * w.eff / days); cap += w.cap; });
  return { start: r.start, end: r.end, weeks: weeks, capacity: cap };
}
/** Prota (pembagian JP per semester) dan Promes (penjadwalan per pekan) dari baris ATP. */
function planSchedule_(p) {
  var jpw = Number(p.jp_per_week);
  if (!(jpw > 0) || jpw > 40) throw new Error('JP per pekan harus antara 1 dan 40.');
  var five = Number(getSetting_('school_days', 6)) === 5, days = five ? 5 : 6, reserve = Math.max(0, Number(p.reserve) || 0);
  checkRange_(p.ganjil, 'semester Ganjil'); checkRange_(p.genap, 'semester Genap');
  var info = { Ganjil: semesterInfo_(p.ganjil, jpw, days), Genap: semesterInfo_(p.genap, jpw, days) };
  info.Ganjil.net = Math.max(0, info.Ganjil.capacity - reserve); info.Genap.net = Math.max(0, info.Genap.capacity - reserve);
  var rows = (p.rows || []).map(function (r, i) {
    return { kode: String(r.kode || ('TP ' + (i + 1))), lingkup: String(r.lingkup || ''), tp: String(r.tp || ''), materi: String(r.materi || ''), dpl: Array.isArray(r.dpl) ? r.dpl : [], asesmen: String(r.asesmen || ''), jp: Math.max(1, Math.round(Number(r.jp) || 1)), semester: r.semester === 'Genap' ? 'Genap' : (r.semester === 'Ganjil' ? 'Ganjil' : '') };
  });
  var used = { Ganjil: 0, Genap: 0 }, spill = false;
  rows.forEach(function (r) { if (r.semester) used[r.semester] += r.jp; });
  rows.forEach(function (r) {   // pembagian otomatis berurutan: isi Ganjil sampai penuh, sisanya Genap
    if (r.semester) return;
    if (!spill && used.Ganjil + r.jp <= info.Ganjil.net) { r.semester = 'Ganjil'; used.Ganjil += r.jp; } else { spill = true; r.semester = 'Genap'; used.Genap += r.jp; }
  });
  var out = { days: days, jp_per_week: jpw, reserve: reserve, rows: rows, warnings: [] };
  ['Ganjil', 'Genap'].forEach(function (sem) {
    var list = rows.filter(function (r) { return r.semester === sem; }), q = list.map(function (r) { return { r: r, rem: r.jp }; }), qi = 0, months = [], mm = {}, total = 0;
    list.forEach(function (r) { total += r.jp; });
    info[sem].weeks.forEach(function (w) {
      var left = w.cap, items = [];
      while (left > 0 && qi < q.length) { var it = q[qi], use = Math.min(left, it.rem); items.push({ kode: it.r.kode, jp: use }); it.rem -= use; left -= use; if (it.rem === 0) qi++; }
      var key = (w.mon < info[sem].start ? info[sem].start : w.mon).slice(0, 7);
      if (!mm[key]) { mm[key] = { key: key, weeks: [] }; months.push(mm[key]); }
      mm[key].weeks.push({ mon: w.mon, eff: w.eff, cap: w.cap, items: items });
    });
    var unsched = []; for (; qi < q.length; qi++) unsched.push({ kode: q[qi].r.kode, jp: q[qi].rem });
    var unJp = unsched.reduce(function (a, x) { return a + x.jp; }, 0);
    out[sem.toLowerCase()] = { start: info[sem].start, end: info[sem].end, weeks_count: info[sem].weeks.length, capacity: info[sem].capacity, net: info[sem].net, total_jp: total, remaining: info[sem].net - total, unscheduled: unsched, months: months };
    if (total > info[sem].net) out.warnings.push('Semester ' + sem + ': total ' + total + ' JP melebihi kapasitas bersih ' + info[sem].net + ' JP (kapasitas ' + info[sem].capacity + ' JP dikurangi cadangan ' + reserve + ' JP). Kurangi JP/TP atau pindahkan TP ke semester lain.');
    if (unJp > 0) out.warnings.push('Semester ' + sem + ': ' + unJp + ' JP tidak terjadwal pada pekan efektif.');
  });
  return out;
}
/** Menyesuaikan JP baris ATP agar jumlahnya tepat = target (metode sisa terbesar, minimal 1 JP/baris). */
function scaleJp_(rows, target) {
  target = Math.round(Number(target) || 0);
  if (!rows.length || target < rows.length) return rows;
  var sum = rows.reduce(function (a, r) { return a + (Number(r.jp) || 1); }, 0), f = target / sum;
  var parts = rows.map(function (r, i) { var raw = (Number(r.jp) || 1) * f; return { i: i, base: Math.max(1, Math.floor(raw)), frac: raw - Math.floor(raw) }; });
  var cur = parts.reduce(function (a, x) { return a + x.base; }, 0);
  var order = parts.slice().sort(function (a, b) { return b.frac - a.frac; }), k = 0, guard = 0;
  while (cur < target && guard++ < 5000) { order[k % order.length].base++; cur++; k++; }
  k = 0; guard = 0;
  while (cur > target && guard++ < 5000) { var cand = order[order.length - 1 - (k % order.length)]; if (cand.base > 1) { cand.base--; cur--; } k++; }
  parts.forEach(function (x) { rows[x.i].jp = x.base; });
  return rows;
}

/* ---- AI: ATP & Modul Ajar ---- */
function dplList_(fw) { return fw === 'KM' ? DPL_KM_ : DPL_PM_; }
function listOf_(v, max) { return (Array.isArray(v) ? v : (v ? [v] : [])).map(function (x) { return String(x).trim(); }).filter(function (x) { return x; }).slice(0, max || 12); }
function aiAtp_(p, ctx) {
  var sub = dbGet_('subjects', p.subject_id); if (!sub) throw new Error('Pilih mata pelajaran.');
  var grade = Number(p.grade_level) || 7, fw = p.framework === 'KM' ? 'KM' : 'PM', cp = String(p.cp || '').trim();
  if (cp.length < 15) throw new Error('Isi Capaian Pembelajaran (CP) minimal satu kalimat lengkap.');
  var n = Math.max(4, Math.min(24, Number(p.tp_count) || 12)), target = Math.round(Number(p.total_jp) || 0), dpl = dplList_(fw);
  var sys = 'Anda perancang kurikulum SMP/MTs Indonesia yang ahli menyusun Alur Tujuan Pembelajaran (ATP) berdasarkan Capaian Pembelajaran (CP) Kemendikdasmen. Keluaran HANYA JSON valid tanpa markdown. Gunakan bahasa Indonesia baku. Tujuan pembelajaran (TP) harus operasional (kata kerja terukur), berurutan dari sederhana ke kompleks, dan tidak keluar dari CP.';
  var prompt = 'Susun ATP satu tahun ajaran.\n- Mata pelajaran: ' + sub.name + '\n- Kelas: ' + grade + ' (Fase D)\n- Kerangka: ' + (fw === 'KM' ? 'Kurikulum Merdeka (Profil Pelajar Pancasila)' : 'Pembelajaran Mendalam (memahami, mengaplikasi, merefleksi) dengan Dimensi Profil Lulusan') + '\n- Capaian Pembelajaran:\n' + cp +
    '\n- Jumlah TP yang diinginkan: sekitar ' + n + (target ? '\n- Total alokasi waktu satu tahun: ' + target + ' JP (jumlah jp seluruh TP harus mendekati angka ini)' : '') + (p.materi ? '\n- Materi/lingkup yang wajib tercakup: ' + p.materi : '') + (p.extra ? '\n- Catatan guru: ' + p.extra : '') +
    '\n\nDaftar dimensi yang boleh dipakai pada "dpl" (pilih 1-3 per TP, tulis persis): ' + dpl.join(' | ') +
    '\n\nFormat keluaran:\n{"rows":[{"lingkup":"nama lingkup materi/BAB","tp":"Peserta didik mampu ...","materi":"materi pokok","dpl":["..."],"jp":4,"asesmen":"bentuk asesmen formatif dan sumatif singkat"}]}\nUrutkan baris sesuai alur pembelajaran; kelompokkan TP ke lingkup materi (BAB) yang konsisten (maksimal 8 lingkup).';
  var data = parseJson_(callGemini_(sys, prompt, true)), raw = Array.isArray(data) ? data : (data.rows || []);
  var rows = raw.slice(0, 30).map(function (r, i) {
    var d = listOf_(r.dpl, 3).map(function (x) { var hit = dpl.filter(function (y) { return y.toLowerCase() === x.toLowerCase() || y.toLowerCase().indexOf(x.toLowerCase()) === 0; })[0]; return hit || ''; }).filter(function (x) { return x; });
    return { kode: 'TP ' + grade + '.' + (i + 1), lingkup: String(r.lingkup || '').trim(), tp: String(r.tp || '').trim(), materi: String(r.materi || '').trim(), dpl: d, jp: Math.max(1, Math.round(Number(r.jp) || 2)), asesmen: String(r.asesmen || '').trim(), semester: '' };
  }).filter(function (r) { return r.tp; });
  rows.forEach(function (r, i) { r.kode = 'TP ' + grade + '.' + (i + 1); });   // nomor berurutan setelah baris kosong dibuang
  if (!rows.length) throw new Error('AI tidak menghasilkan TP. Coba perjelas CP lalu generate ulang.');
  if (target) scaleJp_(rows, target);
  var kualitas = [];
  rows.forEach(function (r) { if (r.jp > 8) kualitas.push(r.kode + ' mendapat ' + r.jp + ' JP; pertimbangkan dipecah menjadi dua TP.'); });
  log_(ctx, 'AI_ATP', sub.name + ' kls ' + grade + ' (' + rows.length + ' TP)');
  return { rows: rows, total_jp: rows.reduce(function (a, r) { return a + r.jp; }, 0), target: target, kualitas: kualitas };
}
function aiModul_(p, ctx) {
  var sub = dbGet_('subjects', p.subject_id); if (!sub) throw new Error('Pilih mata pelajaran.');
  var tp = String(p.tp || '').trim(); if (tp.length < 10) throw new Error('Tujuan pembelajaran wajib diisi.');
  var grade = Number(p.grade_level) || 7, fw = p.framework === 'KM' ? 'KM' : 'PM', jp = Math.max(1, Math.round(Number(p.jp) || 4)), meet = Math.max(1, Math.min(8, Math.round(Number(p.pertemuan) || Math.ceil(jp / 2)))), dpl = dplList_(fw);
  var sys = 'Anda guru ahli perancang modul ajar SMP/MTs. Keluaran HANYA JSON valid tanpa markdown, bahasa Indonesia baku. Isi harus konkret, operasional, dan dapat langsung dipakai di kelas (bukan kalimat umum). Kegiatan pembelajaran memuat alokasi menit yang realistis.';
  var steps = fw === 'KM' ? '"inti":[{"tahap":"Kegiatan Inti","menit":60,"langkah":["..."]}]' : '"inti":[{"tahap":"Memahami","menit":30,"langkah":["..."]},{"tahap":"Mengaplikasi","menit":40,"langkah":["..."]},{"tahap":"Merefleksi","menit":20,"langkah":["..."]}]';
  var prompt = 'Susun modul ajar untuk SATU tujuan pembelajaran.\n- Mapel: ' + sub.name + ', Kelas ' + grade + ' (Fase D)\n- Kerangka: ' + (fw === 'KM' ? 'Kurikulum Merdeka' : 'Pembelajaran Mendalam (prinsip berkesadaran, bermakna, menggembirakan; pengalaman memahami-mengaplikasi-merefleksi)') +
    '\n- Tujuan pembelajaran: ' + tp + (p.materi ? '\n- Materi pokok: ' + p.materi : '') + (p.cp ? '\n- CP terkait: ' + p.cp : '') + '\n- Alokasi: ' + jp + ' JP (1 JP = 40 menit) dalam ' + meet + ' pertemuan' + (p.extra ? '\n- Catatan guru: ' + p.extra : '') +
    '\n- Dimensi yang boleh dipakai pada "dpl" (pilih 2-3, tulis persis): ' + dpl.join(' | ') +
    '\n\nFormat keluaran (ikuti persis kunci ini):\n{"kompetensi_awal":"...","dpl":["..."],"sarana":["..."],"target_peserta":"...","model":"nama model/strategi + alasan singkat","tujuan":["..."],"pemahaman_bermakna":["..."],"pertanyaan_pemantik":["..."],' +
    '"kegiatan":{"pendahuluan":{"menit":10,"langkah":["..."]},' + steps + ',"penutup":{"menit":10,"langkah":["..."]}},"asesmen":{"diagnostik":["..."],"formatif":["..."],"sumatif":["..."]},"pengayaan":["..."],"remedial":["..."],"refleksi_guru":["..."],"refleksi_siswa":["..."],' +
    '"lkpd":{"judul":"...","petunjuk":"...","tugas":["..."]},"bahan_bacaan":"ringkasan materi 100-150 kata","glosarium":[{"istilah":"...","arti":"..."}],"pustaka":["..."]}';
  var d = parseJson_(callGemini_(sys, prompt, true));
  var steps2 = (d.kegiatan && Array.isArray(d.kegiatan.inti) ? d.kegiatan.inti : []).slice(0, 5).map(function (s) { return { tahap: String(s.tahap || 'Kegiatan Inti'), menit: Math.max(5, Math.round(Number(s.menit) || 30)), langkah: listOf_(s.langkah, 10) }; });
  var kg = d.kegiatan || {};
  var out = {
    kompetensi_awal: String(d.kompetensi_awal || ''), dpl: listOf_(d.dpl, 4).map(function (x) { return dpl.filter(function (y) { return y.toLowerCase() === x.toLowerCase() || y.toLowerCase().indexOf(x.toLowerCase()) === 0; })[0] || ''; }).filter(function (x) { return x; }),
    sarana: listOf_(d.sarana, 8), target_peserta: String(d.target_peserta || ''), model: String(d.model || ''), tujuan: listOf_(d.tujuan, 6).length ? listOf_(d.tujuan, 6) : [tp],
    pemahaman_bermakna: listOf_(d.pemahaman_bermakna, 6), pertanyaan_pemantik: listOf_(d.pertanyaan_pemantik, 6),
    kegiatan: { pendahuluan: { menit: Math.max(5, Math.round(Number((kg.pendahuluan || {}).menit) || 10)), langkah: listOf_((kg.pendahuluan || {}).langkah, 8) }, inti: steps2, penutup: { menit: Math.max(5, Math.round(Number((kg.penutup || {}).menit) || 10)), langkah: listOf_((kg.penutup || {}).langkah, 8) } },
    asesmen: { diagnostik: listOf_((d.asesmen || {}).diagnostik, 6), formatif: listOf_((d.asesmen || {}).formatif, 6), sumatif: listOf_((d.asesmen || {}).sumatif, 6) },
    pengayaan: listOf_(d.pengayaan, 5), remedial: listOf_(d.remedial, 5), refleksi_guru: listOf_(d.refleksi_guru, 6), refleksi_siswa: listOf_(d.refleksi_siswa, 6),
    lkpd: { judul: String((d.lkpd || {}).judul || ''), petunjuk: String((d.lkpd || {}).petunjuk || ''), tugas: listOf_((d.lkpd || {}).tugas, 8) }, bahan_bacaan: String(d.bahan_bacaan || ''),
    glosarium: (Array.isArray(d.glosarium) ? d.glosarium : []).slice(0, 10).map(function (g) { return { istilah: String(g.istilah || ''), arti: String(g.arti || '') }; }).filter(function (g) { return g.istilah; }), pustaka: listOf_(d.pustaka, 6),
    meta: { tp: tp, materi: String(p.materi || ''), jp: jp, pertemuan: meet, framework: fw }
  };
  if (!out.kegiatan.inti.length) throw new Error('AI tidak menghasilkan kegiatan inti. Coba generate ulang.');
  // Pemeriksaan mutu otomatis: alokasi menit harus = JP x 40 menit; bagian kosong ditandai.
  var kual = [], target = jp * 40, pre = out.kegiatan.pendahuluan.menit, pen = out.kegiatan.penutup.menit, inti = out.kegiatan.inti;
  var sumInti = inti.reduce(function (a, x) { return a + x.menit; }, 0), curTotal = pre + sumInti + pen;
  if (curTotal !== target) {
    var room = Math.max(20, target - pre - pen), f = room / sumInti;
    inti.forEach(function (x) { x.menit = Math.max(5, Math.round(x.menit * f)); });
    var diff = target - (out.kegiatan.pendahuluan.menit + inti.reduce(function (a, x) { return a + x.menit; }, 0) + out.kegiatan.penutup.menit);
    inti[inti.length - 1].menit = Math.max(5, inti[inti.length - 1].menit + diff);
    kual.push('Alokasi menit disesuaikan dari ' + curTotal + ' ke ' + target + ' menit (' + jp + ' JP).');
  }
  if (!out.dpl.length) kual.push('Dimensi Profil belum terisi.');
  if (!out.tujuan.length) kual.push('Tujuan pembelajaran belum dirumuskan.');
  if (!out.asesmen.sumatif.length) kual.push('Asesmen sumatif kosong.');
  if (!out.lkpd.tugas.length) kual.push('LKPD belum berisi tugas.');
  if (!out.glosarium.length) kual.push('Glosarium kosong.');
  out.kualitas = kual;
  log_(ctx, 'AI_MODUL_AJAR', sub.name + ' kls ' + grade);
  return out;
}

/* ------------------------------------------------------------------ */
/*  24. JAM & JADWAL PELAJARAN                                          */
/* ------------------------------------------------------------------ */
var HARI_ID_ = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function t2m_(t) { var m = /^(\d{2}):(\d{2})$/.exec(String(t || '')); if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null; return Number(m[1]) * 60 + Number(m[2]); }
/** Jam bawaan: 8 JP x 40 menit mulai 07.00, istirahat 09.00 dan 11.30. */
function ensureDefaultSlots_() {
  if (dbAll_('schedule_slots').length) return;
  var def = [['JP', '07:00', '07:40'], ['JP', '07:40', '08:20'], ['JP', '08:20', '09:00'], ['ISTIRAHAT', '09:00', '09:30'], ['JP', '09:30', '10:10'], ['JP', '10:10', '10:50'], ['JP', '10:50', '11:30'], ['ISTIRAHAT', '11:30', '12:00'], ['JP', '12:00', '12:40'], ['JP', '12:40', '13:20']];
  dbInsertMany_('schedule_slots', normSlots_(def.map(function (d) { return { type: d[0], start: d[1], end: d[2] }; })));
}
/** Validasi & penomoran ulang: urut waktu, tidak tumpang tindih, JP bernomor berurutan. */
function normSlots_(list) {
  if (!Array.isArray(list) || !list.length) throw new Error('Daftar jam kosong.');
  if (list.length > 30) throw new Error('Maksimal 30 baris jam.');
  var rows = list.map(function (r, i) {
    var type = r.type === 'ISTIRAHAT' ? 'ISTIRAHAT' : 'JP', a = t2m_(r.start), b = t2m_(r.end);
    if (a === null || b === null) throw new Error('Baris ' + (i + 1) + ': format jam harus HH:MM.');
    if (b <= a) throw new Error('Baris ' + (i + 1) + ': jam selesai harus setelah jam mulai.');
    return { type: type, a: a, b: b, label: String(r.label || '').trim().slice(0, 40) };
  }).sort(function (x, y) { return x.a - y.a; });
  for (var i = 1; i < rows.length; i++) if (rows[i].a < rows[i - 1].b) throw new Error('Jam tumpang tindih: ' + m2t_(rows[i - 1].a) + '–' + m2t_(rows[i - 1].b) + ' dan ' + m2t_(rows[i].a) + '–' + m2t_(rows[i].b) + '.');
  var jp = 0, br = 0;
  rows = rows.map(function (r, i) {
    var o = { ord: i + 1, type: r.type, start_time: m2t_(r.a), end_time: m2t_(r.b), jp_no: 0, label: '' };
    if (r.type === 'JP') { jp++; o.jp_no = jp; o.label = 'Jam ' + jp; } else { br++; o.label = r.label || ('ISTIRAHAT ' + br); }
    return o;
  });
  if (!jp) throw new Error('Minimal satu jam pelajaran (JP).');
  if (jp > 14) throw new Error('Maksimal 14 jam pelajaran.');
  return rows;
}
function m2t_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
function schedulePeriod_() { var s = schoolPeriod_(); return { academic_year: s.academic_year, semester: s.semester }; }
function scheduleSlots_() { ensureDefaultSlots_(); return dbAll_('schedule_slots').slice().sort(function (a, b) { return a.ord - b.ord; }); }
function scheduleDays_() { return Number(getSetting_('school_days', 6)) === 5 ? 5 : 6; }
function periodEntries_(per) { return dbWhere_('schedule_entries', function (e) { return matchPeriod_(e.academic_year, e.semester, per); }); }

function scheduleGet_(p, ctx) {
  var per = reqPeriod_(p), slots = scheduleSlots_(), isSup = isSupervisor_(ctx), isA = ctx.role === 'ADMIN', mode = p.mode === 'class' ? 'class' : 'teacher';
  var all = periodEntries_(per), um = mapBy_('users'), cm = mapByYearClasses_(per.academic_year), sm = mapBy_('subjects'), counts = { teacher: {}, 'class': {} };
  all.forEach(function (e) { counts.teacher[e.teacher_id] = (counts.teacher[e.teacher_id] || 0) + 1; counts['class'][e.class_id] = (counts['class'][e.class_id] || 0) + 1; });
  var teachersList = isSup ? dbAll_('users').filter(function (x) { return x.is_active && x.role !== 'KEPSEK'; }).map(function (x) { return { id: x.id, name: x.name, nip: x.nip || '' }; }) : [{ id: ctx.uid, name: (um[ctx.uid] || {}).name || ctx.name, nip: (um[ctx.uid] || {}).nip || '' }];
  var tid = isSup ? (p.id || (ctx.role === 'KEPSEK' && teachersList[0] ? teachersList[0].id : ctx.uid)) : ctx.uid, cid = p.id, entity, entries;
  if (mode === 'class') {
    var c = cm[cid]; if (!c) throw new Error('Pilih kelas.');
    entity = { id: c.id, name: c.name, homeroom: c.homeroom_teacher || '', homeroom_nip: c.homeroom_nip || '' };
    entries = all.filter(function (e) { return e.class_id === cid; });
  } else {
    var u = um[tid]; if (!u) throw new Error('Pilih guru.');
    entity = { id: u.id, name: u.name, nip: u.nip || '' };
    entries = all.filter(function (e) { return e.teacher_id === tid; });
  }
  var names = {}; Object.keys(um).forEach(function (k) { names[k] = um[k].name; });
  var periods = {}; dbAll_('schedule_entries').forEach(function (e) { var ay = normYear_(e.academic_year) || per.academic_year, sm2 = normSem_(e.semester) || 'Ganjil'; var k = ay + '|' + sm2; periods[k] = (periods[k] || 0) + 1; });
  return {
    period: { academic_year: per.academic_year, semester: per.semester }, slots: pubAll_(slots), days: scheduleDays_(), mode: mode, entity: entity, can_edit_slots: !per.is_archive && isA, can_edit: !per.is_archive && (isA || ctx.role === 'GURU'), is_admin: isA, is_supervisor: isSup, is_archive: !!per.is_archive, me: ctx.uid,
    entries: entries.filter(function (e) { return cm[e.class_id] && sm[e.subject_id]; }).map(function (e) {
      var o = pub_(e);
      o.subject_name = sm[e.subject_id].name;
      o.class_name = cm[e.class_id].name;
      o.teacher_name = (!isSup && mode === 'class' && e.teacher_id !== ctx.uid) ? 'Terisi (Guru lain)' : (names[e.teacher_id] || '-');
      o.can_edit = !per.is_archive && (isA || (ctx.role === 'GURU' && e.teacher_id === ctx.uid));
      return o;
    }),
    teachers: teachersList,
    counts: counts, periods: isA ? Object.keys(periods).map(function (k) { var a = k.split('|'); return { academic_year: a[0], semester: a[1], count: periods[k] }; }) : []
  };
}
function slotLabel_(slots, jp) { var s = slots.filter(function (x) { return x.type === 'JP' && x.jp_no === jp; })[0]; return s ? s.label + ' (' + s.start_time + '–' + s.end_time + ')' : 'Jam ' + jp; }
function scheduleSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var per = schedulePeriod_(), slots = scheduleSlots_(), isA = ctx.role === 'ADMIN', days = scheduleDays_();
  var maxJp = slots.reduce(function (a, s) { return Math.max(a, s.jp_no || 0); }, 0);
  var teacherId = isA ? (p.teacher_id || '') : ctx.uid, teacher = dbGet_('users', teacherId), cls = dbGet_('classes', p.class_id), sub = dbGet_('subjects', p.subject_id);
  if (!teacher) throw new Error('Pilih guru pengampu.'); if (!cls) throw new Error('Pilih kelas.'); if (!sub) throw new Error('Pilih mata pelajaran.');
  if (!isA) {
    var ass = parseAssignedClassIds_(teacher.assigned_classes);
    if (ass.explicit && !ass.all && ass.ids.indexOf(cls.id) < 0 && !isHomeroomOf_(ctx, cls, teacher)) {
      throw new Error('Kelas ' + cls.name + ' belum termasuk Kelas Tanggung Jawab Anda. Hubungi Admin.');
    }
  }
  var others = periodEntries_(per);
  function clash(day, jp, selfId) {
    var t = others.filter(function (e) { return e.id !== selfId && e.day === day && e.jp_no === jp && e.teacher_id === teacher.id; })[0];
    if (t) throw new Error('Bentrok: ' + teacher.name + ' sudah mengajar ' + ((dbGet_('classes', t.class_id) || {}).name || '?') + ' (' + ((dbGet_('subjects', t.subject_id) || {}).name || '?') + ') pada ' + HARI_ID_[day] + ' ' + slotLabel_(slots, jp) + '.');
    var c = others.filter(function (e) { return e.id !== selfId && e.day === day && e.jp_no === jp && e.class_id === cls.id; })[0];
    if (c) throw new Error('Bentrok: kelas ' + cls.name + ' pada ' + HARI_ID_[day] + ' ' + slotLabel_(slots, jp) + ' sudah diisi ' + ((dbGet_('users', c.teacher_id) || {}).name || '?') + ' (' + ((dbGet_('subjects', c.subject_id) || {}).name || '?') + ').');
  }
  if (p.id) {   // ubah kelas/mapel (dan guru oleh admin) pada satu jam
    var e0 = dbGet_('schedule_entries', p.id);
    if (!e0) throw new Error('Jadwal tidak ditemukan.');
    if (!isA && e0.teacher_id !== ctx.uid) throw new Error('Hanya pemilik jadwal yang dapat mengubah.');
    clash(e0.day, e0.jp_no, e0.id);
    dbUpdate_('schedule_entries', e0.id, { class_id: cls.id, subject_id: sub.id, teacher_id: teacher.id });
    log_(ctx, 'UBAH_JADWAL', teacher.name + ' ' + cls.name); return { updated: 1 };
  }
  var day = Math.round(Number(p.day)), jp = Math.round(Number(p.jp_no)), count = Math.max(1, Math.min(6, Math.round(Number(p.count) || 1)));
  if (!(day >= 1 && day <= days)) throw new Error('Hari tidak valid (jadwal ' + days + ' hari/pekan).');
  var valid = {}; slots.forEach(function (s) { if (s.type === 'JP') valid[s.jp_no] = 1; });
  var rows = [];
  for (var i = 0; i < count; i++) {
    if (!valid[jp + i]) throw new Error('Jam ke-' + (jp + i) + ' tidak tersedia (maksimal jam ke-' + maxJp + ').');
    clash(day, jp + i, null);
    rows.push({ academic_year: per.academic_year, semester: per.semester, teacher_id: teacher.id, class_id: cls.id, subject_id: sub.id, day: day, jp_no: jp + i, created_by: ctx.uid });
  }
  dbInsertMany_('schedule_entries', rows);
  log_(ctx, 'ISI_JADWAL', teacher.name + ' / ' + cls.name + ' ' + HARI_ID_[day] + ' jam ' + jp + (count > 1 ? '–' + (jp + count - 1) : ''));
  return { added: rows.length };
}
function scheduleDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var e = dbGet_('schedule_entries', p.id);
  if (!e) return { deleted: 0 };
  if (ctx.role !== 'ADMIN' && e.teacher_id !== ctx.uid) throw new Error('Hanya pemilik jadwal yang dapat menghapus.');
  var ids = [e.id];
  if (p.block) {   // seluruh jam berurutan yang sama (guru, kelas, mapel, hari)
    var same = periodEntries_({ academic_year: e.academic_year, semester: e.semester }).filter(function (x) { return x.teacher_id === e.teacher_id && x.class_id === e.class_id && x.subject_id === e.subject_id && x.day === e.day; });
    var byJp = {}; same.forEach(function (x) { byJp[x.jp_no] = x; });
    ids = [e.id]; var k = e.jp_no - 1; while (byJp[k]) { ids.push(byJp[k].id); k--; } k = e.jp_no + 1; while (byJp[k]) { ids.push(byJp[k].id); k++; }
  }
  var n = dbDeleteWhere_('schedule_entries', function (x) { return ids.indexOf(x.id) >= 0; });
  log_(ctx, 'HAPUS_JADWAL', HARI_ID_[e.day] + ' jam ' + e.jp_no + ' (' + n + ' jam)');
  return { deleted: n };
}
/** Admin: mengganti seluruh pengaturan jam. Bila JP berkurang, jadwal yang memakai JP yang hilang dihapus (wajib konfirmasi). */
function slotsSave_(p, ctx) {
  var rows = normSlots_(p.slots), maxJp = rows.reduce(function (a, r) { return Math.max(a, r.jp_no); }, 0), per = schedulePeriod_();
  var orphan = dbAll_('schedule_entries').filter(function (e) { return e.jp_no > maxJp; });
  if (orphan.length && !p.force) throw new Error('ORPHAN:' + orphan.length + ' jadwal memakai jam ke-' + (maxJp + 1) + ' dst. yang akan dihapus. Konfirmasi untuk melanjutkan.');
  withLock_(function () {
    if (orphan.length) dbDeleteWhere_('schedule_entries', function (e) { return e.jp_no > maxJp; });
    dbDeleteWhere_('schedule_slots', function () { return true; });
    dbInsertMany_('schedule_slots', rows);
  });
  log_(ctx, 'ATUR_JAM_PELAJARAN', maxJp + ' JP, ' + rows.filter(function (r) { return r.type === 'ISTIRAHAT'; }).length + ' istirahat');
  return { slots: pubAll_(rows), removed: orphan.length };
}
/** Admin: menyalin jadwal dari semester lain ke semester berjalan (jam yang bentrok dilewati). */
function scheduleCopy_(p, ctx) {
  var per = schedulePeriod_();
  if (p.from_year === per.academic_year && normSem_(p.from_semester) === per.semester) throw new Error('Sumber sama dengan semester berjalan.');
  var srcPer = { academic_year: p.from_year, semester: normSem_(p.from_semester) || 'Ganjil' };
  var src = dbWhere_('schedule_entries', function (e) { return matchPeriod_(e.academic_year, e.semester, srcPer); });
  if (!src.length) throw new Error('Tidak ada jadwal pada semester sumber.');
  var cur = periodEntries_(per), key = function (e, f) { return e.day + '|' + e.jp_no + '|' + e[f]; }, tk = {}, ck = {};
  cur.forEach(function (e) { tk[key(e, 'teacher_id')] = 1; ck[key(e, 'class_id')] = 1; });
  var tgtClasses = mapByYearClasses_(per.academic_year), byNm = {}, allCls = mapBy_('classes');
  Object.keys(tgtClasses).forEach(function (id) { byNm[normClassKey_(tgtClasses[id].name)] = id; });
  var add = [], skipped = 0, maxJp = scheduleSlots_().reduce(function (a, s) { return Math.max(a, s.jp_no || 0); }, 0), days = scheduleDays_();
  src.forEach(function (e) {
    var tgtCid = tgtClasses[e.class_id] ? e.class_id : (allCls[e.class_id] ? (byNm[normClassKey_(allCls[e.class_id].name)] || '') : '');
    if (e.jp_no > maxJp || e.day > days || !tgtCid || tk[key(e, 'teacher_id')] || ck[e.day + '|' + e.jp_no + '|' + tgtCid] || !dbGet_('users', e.teacher_id) || !dbGet_('subjects', e.subject_id)) { skipped++; return; }
    tk[key(e, 'teacher_id')] = 1; ck[e.day + '|' + e.jp_no + '|' + tgtCid] = 1;
    add.push({ academic_year: per.academic_year, semester: per.semester, teacher_id: e.teacher_id, class_id: tgtCid, subject_id: e.subject_id, day: e.day, jp_no: e.jp_no, created_by: ctx.uid });
  });
  dbInsertMany_('schedule_entries', add);
  log_(ctx, 'SALIN_JADWAL', p.from_year + ' ' + p.from_semester + ' -> ' + per.academic_year + ' ' + per.semester + ' (' + add.length + ')');
  return { copied: add.length, skipped: skipped };
}

/* ------------------------------------------------------------------ */
/*  25. LEGER NILAI & RAPOR                                             */
/* ------------------------------------------------------------------ */
/** Nilai akhir per (siswa, mapel) dari lembar Penilaian guru mana pun pada kelas & semester tsb. */
function legerData_(classId, year, sem) {
  var target = { academic_year: normYear_(year), semester: normSem_(sem) || 'Ganjil' };
  var sheets = dbWhere_('grade_sheets', function (g) { return g.class_id === classId && matchPeriod_(g.academic_year, g.semester, target); });
  var byStu = {}, subjects = {};
  sheets.forEach(function (sh) {
    subjects[sh.subject_id] = { subject_id: sh.subject_id, kkm: sh.kkm, teacher_id: sh.teacher_id };
    dbWhere_('grades', function (g) { return g.sheet_id === sh.id; }).forEach(function (g) {
      var o = byStu[g.student_id] || (byStu[g.student_id] = {}); o[sh.subject_id] = { final: g.final_score, status: g.status, sas: (g.scores_json || {}).SAS, kkm: sh.kkm };
    });
  });
  return { sheets: sheets, subjects: subjects, byStu: byStu };
}
function legerGet_(p, ctx) {
  var cls = dbGet_('classes', p.class_id); if (!cls) throw new Error('Pilih kelas.');
  if (!canAccessLegerClass_(ctx, cls)) throw new Error('Leger nilai kelas ' + cls.name + ' hanya dapat diakses oleh Admin, Kepala Sekolah, dan Wali Kelasnya.');
  var per = reqPeriod_(p), year = per.academic_year, sem = per.is_archive ? per.semester : (normSem_(p.semester || per.semester) || per.semester);
  var L = legerData_(cls.id, year, sem), um = mapBy_('users'), sm = mapBy_('subjects');
  var subIds = Object.keys(L.subjects).sort(function (a, b) { return String((sm[a] || {}).name || '').localeCompare(String((sm[b] || {}).name || '')); });
  var students = dbWhere_('students', function (s) { return s.class_id === cls.id && matchYear_(s.academic_year, year); }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id'); });
  var rows = students.map(function (st) {
    var m = L.byStu[st.id] || {}, vals = [], cells = subIds.map(function (sid) { var c = m[sid]; if (c && c.final !== null && c.final !== undefined) vals.push(Number(c.final)); return { subject_id: sid, final: c ? c.final : null, status: c ? c.status : '' }; });
    var avg = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length * 10) / 10 : null;
    return { id: st.id, nis: st.nis, nisn: st.nisn, name: st.name, gender: st.gender, cells: cells, filled: vals.length, avg: avg, tuntas: subIds.filter(function (sid) { var c = m[sid]; return c && c.status === 'TUNTAS'; }).length };
  });
  var ranked = rows.filter(function (r) { return r.avg !== null; }).slice().sort(function (a, b) { return b.avg - a.avg; });
  ranked.forEach(function (r, i) { r.rank = (i > 0 && ranked[i - 1].avg === r.avg) ? ranked[i - 1].rank : i + 1; });
  var missing = subIds.length ? students.length - rows.filter(function (r) { return r.filled > 0; }).length : 0;
  var sch = pub_(dbAll_('school_profiles')[0] || {});
  sch.academic_year = year; sch.semester = sem;
  return {
    class: { id: cls.id, name: cls.name, homeroom: cls.homeroom_teacher || '', homeroom_nip: cls.homeroom_nip || '' }, academic_year: year, semester: sem,
    subjects: subIds.map(function (sid) { return { subject_id: sid, name: (sm[sid] || {}).name || '-', kkm: L.subjects[sid].kkm, teacher: (um[L.subjects[sid].teacher_id] || {}).name || '-' }; }),
    rows: rows, ranked: ranked.length, empty_students: missing,
    school: sch
  };
}
/** Rapor per siswa: nilai tiap mapel + deskripsi capaian otomatis + catatan wali kelas (disimpan). */
function raporGet_(p, ctx) {
  var st = dbGet_('students', p.student_id); if (!st) throw new Error('Pilih siswa.');
  var cls = dbGet_('classes', st.class_id) || {};
  if (!canAccessLegerClass_(ctx, cls)) throw new Error('Rapor siswa kelas ' + (cls.name || '') + ' hanya dapat diakses oleh Admin, Kepala Sekolah, dan Wali Kelasnya.');
  var per = reqPeriod_(p), actPer = schoolPeriod_(), year = per.academic_year, sem = per.is_archive ? per.semester : (normSem_(p.semester || per.semester) || per.semester);
  var isArchView = !samePeriod_(year, sem, actPer.academic_year, actPer.semester);
  var L = legerData_(cls.id, year, sem), sm = mapBy_('subjects'), m = L.byStu[st.id] || {}, um = mapBy_('users');
  var items = Object.keys(L.subjects).map(function (sid) {
    var c = m[sid] || {}, f = c.final, kkm = L.subjects[sid].kkm;
    return { subject_id: sid, name: (sm[sid] || {}).name || '-', kkm: kkm, final: (f === null || f === undefined) ? null : Number(f), status: c.status || '', teacher: (um[L.subjects[sid].teacher_id] || {}).name || '-', desc: raporDesc_(f, kkm, (sm[sid] || {}).name || '') };
  });
  var rec = dbWhere_('rapor_notes', function (n) { return n.student_id === st.id && matchPeriod_(n.academic_year, n.semester, { academic_year: year, semester: sem }); })[0] || null;
  var sch = pub_(dbAll_('school_profiles')[0] || {});
  sch.academic_year = year; sch.semester = sem;
  return {
    student: { id: st.id, name: st.name, nis: st.nis, nisn: st.nisn, class_name: cls.name || '', gender: st.gender },
    academic_year: year, semester: sem, items: items, can_edit: !isArchView && (isAdmin_(ctx) || isHomeroomOf_(ctx, cls)),
    note: rec ? rec.note : '', attitude: rec ? rec.attitude : '', ekskul: rec ? rec.ekskul : '', absen: rec ? rec.absen : { S: 0, I: 0, A: 0 },
    homeroom: cls.homeroom_teacher || '', homeroom_nip: cls.homeroom_nip || '', school: sch, kkm_all: items.length ? items[0].kkm : 75
  };
}
/** Deskripsi capaian otomatis: menyebut kekuatan (≥ KKM+10) atau yang perlu ditingkatkan (< KKM). */
function raporDesc_(f, kkm, name) {
  if (f === null || f === undefined || f === '') return 'Belum ada nilai.';
  f = Number(f);
  if (f >= kkm + 10) return 'Menunjukkan penguasaan yang sangat baik pada ' + name + '.';
  if (f >= kkm) return 'Mencapai ketuntasan pada ' + name + ', dan dapat terus ditingkatkan.';
  return 'Belum mencapai KKM pada ' + name + '; perlu pendampingan dan remedial.';
}
function raporSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var st = dbGet_('students', p.student_id); if (!st) throw new Error('Siswa tidak ditemukan.');
  var cls = dbGet_('classes', st.class_id) || {};
  var per = reqPeriod_(p), actPer = schoolPeriod_(), year = per.academic_year, sem = per.is_archive ? per.semester : (normSem_(p.semester || per.semester) || per.semester);
  if (!samePeriod_(year, sem, actPer.academic_year, actPer.semester)) {
    throw new Error('Mode Arsip (Hanya Baca): Catatan rapor periode lalu tidak dapat diubah.');
  }
  if (ctx.role !== 'ADMIN' && !isHomeroomOf_(ctx, cls)) {
    throw new Error('Catatan rapor hanya dapat diisi oleh Wali Kelas ' + (cls.name || '') + ' atau Admin.');
  }
  var data = { note: String(p.note || '').slice(0, 800), attitude: String(p.attitude || '').slice(0, 300), ekskul: String(p.ekskul || '').slice(0, 300), absen: { S: Math.max(0, Math.round(Number((p.absen || {}).S) || 0)), I: Math.max(0, Math.round(Number((p.absen || {}).I) || 0)), A: Math.max(0, Math.round(Number((p.absen || {}).A) || 0)) }, updated_at: now_() };
  var cur = dbWhere_('rapor_notes', function (n) { return n.student_id === st.id && matchPeriod_(n.academic_year, n.semester, { academic_year: year, semester: sem }); })[0];
  if (cur) dbUpdate_('rapor_notes', cur.id, data); else dbInsert_('rapor_notes', Object.assign({ student_id: st.id, class_id: cls.id, academic_year: year, semester: sem }, data));
  log_(ctx, 'SIMPAN_RAPOR', st.name);
  return { saved: true };
}

/* ------------------------------------------------------------------ */
/*  26. LAPORAN BULANAN (ringkasan kegiatan guru per bulan)              */
/* ------------------------------------------------------------------ */
function monthlyReport_(p, ctx) {
  if (!p.month || !/^\d{4}-\d{2}$/.test(String(p.month))) throw new Error('Pilih bulan.');
  var uid = isSupervisor_(ctx) && p.teacher_id ? p.teacher_id : ctx.uid, me = dbGet_('users', uid) || {};
  var per = reqPeriod_(p);
  var sch = dbAll_('school_profiles')[0] || {}, sm = mapBy_('subjects'), cm = mapByYearClasses_(per.academic_year), stm = studentsInYear_(per.academic_year);
  var js = dbWhere_('teaching_journals', function (j) { return matchPeriod_(j.academic_year, j.semester, per) && j.teacher_id === uid && String(j.date).slice(0, 7) === p.month && (!p.class_id || j.class_id === p.class_id); });
  var jdate = {}; js.forEach(function (j) { jdate[j.id] = true; });
  var att = { H: 0, S: 0, I: 0, A: 0 }; dbWhere_('attendances', function (a) { return jdate[a.journal_id]; }).forEach(function (a) { att[a.status] = (att[a.status] || 0) + 1; });
  // per kelas & mapel
  var byClass = {};
  js.forEach(function (j) {
    var key = j.class_id + '|' + j.subject_id, o = byClass[key] || (byClass[key] = { class_id: j.class_id, class_name: (cm[j.class_id] || {}).name || '-', subject_name: (sm[j.subject_id] || {}).name || '-', sessions: 0, dates: {}, topics: [] });
    o.sessions++; o.dates[String(j.date).slice(8, 10)] = 1; if (o.topics.length < 6 && j.topic) o.topics.push(String(j.date) + ': ' + j.topic);
  });
  var sessRows = Object.keys(byClass).map(function (k) { var o = byClass[k]; o.days = Object.keys(o.dates).length; delete o.dates; return o; }).sort(function (a, b) { return a.class_name.localeCompare(b.class_name, 'id', { numeric: true }) || a.subject_name.localeCompare(b.subject_name); });
  // presensi per kelas (H = hadir dari total)
  var presTot = { H: 0, S: 0, I: 0, A: 0 }; sessRows.forEach(function (r) { r.att = { H: 0, S: 0, I: 0, A: 0 }; });
  var jcls = {}; js.forEach(function (j) { jcls[j.id] = j.class_id + '|' + j.subject_id; });
  dbWhere_('attendances', function (a) { return jdate[a.journal_id]; }).forEach(function (a) { var r = byClass[jcls[a.journal_id]]; if (r) { r.att[a.status] = (r.att[a.status] || 0) + 1; } presTot[a.status] = (presTot[a.status] || 0) + 1; });
  sessRows.forEach(function (r) { var t = r.att.H + r.att.S + r.att.I + r.att.A; r.pct = t ? Math.round(r.att.H / t * 1000) / 10 : null; });
  // nilai: lembar penilaian guru ini pada periode ini & bulan itu
  var grades = dbWhere_('grade_sheets', function (g) { return matchPeriod_(g.academic_year, g.semester, per) && g.teacher_id === uid && String(g.updated_at || '').slice(0, 7) === p.month && (!p.class_id || g.class_id === p.class_id); }).map(function (g) {
    var gs = dbWhere_('grades', function (x) { return x.sheet_id === g.id; }), fins = gs.map(function (x) { return x.final_score; }).filter(function (v) { return v !== null && v !== undefined; });
    var tuntas = gs.filter(function (x) { return x.status === 'TUNTAS'; }).length;
    return { class_name: (cm[g.class_id] || {}).name || '-', subject_name: (sm[g.subject_id] || {}).name || '-', kkm: g.kkm, filled: fins.length, total: stm.filter(function (s) { return s.class_id === g.class_id; }).length, avg: fins.length ? Math.round(fins.reduce(function (a, b) { return a + b; }, 0) / fins.length * 10) / 10 : null, tuntas: tuntas };
  }).sort(function (a, b) { return a.class_name.localeCompare(b.class_name, 'id', { numeric: true }); });
  // kegiatan lain: agenda kalender & ujian yang selesai bulan itu
  var exams = dbWhere_('exam_packages', function (k) { return matchPeriod_(k.academic_year, k.semester, per) && k.created_by === uid && String(k.start_at || '').slice(0, 7) === p.month; }).map(function (k) { return { title: k.title, subject_name: (sm[k.subject_id] || {}).name || '-', status: k.status, start: k.start_at }; });
  var cal = dbWhere_('calendar_events', function (e) { return e.is_holiday && String(e.start_date).slice(0, 7) <= p.month && String(e.end_date || e.start_date).slice(0, 7) >= p.month; }).map(function (e) { return { title: e.title, start: e.start_date, end: e.end_date || e.start_date }; });
  return {
    month: p.month, teacher: { name: me.name || ctx.name, nip: me.nip || '' }, school: { school_name: sch.school_name || '', address: sch.address || '', city: sch.city || '', headmaster_name: sch.headmaster_name || '', headmaster_nip: sch.headmaster_nip || '', academic_year: per.academic_year || sch.academic_year || '', semester: per.semester || sch.semester || '' },
    totals: { journals: js.length, classes: Object.keys(byClass).length ? Object.keys(byClass).map(function (k) { return k.split('|')[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).length : 0, meetings_days: Object.keys(js.reduce(function (a, j) { a[String(j.date)] = 1; return a; }, {})).length, att: presTot },
    sessions: sessRows, grades: grades, exams: exams, holidays: cal
  };
}

/* ------------------------------------------------------------------ */
/*  27. BACKUP & PEMULIHAN (menu admin)                                 */
/* ------------------------------------------------------------------ */
function activeDbInfo_() {
  var id = PropertiesService.getScriptProperties().getProperty('SS_ID') || '';
  try { var ss = SpreadsheetApp.openById(id); return { id: id, name: ss.getName(), url: ss.getUrl() }; }
  catch (e) { return { id: id, name: '', url: id ? 'https://docs.google.com/spreadsheets/d/' + id : '' }; }
}
/** Pemulihan: salinan cadangan menjadi database aktif. Wajib ketik PULIHKAN; cadangan pengaman dibuat lebih dulu. */
function backupRestore_(p, ctx) {
  var fid = String(p.file_id || '').trim();
  if (!/^[\w-]{10,}$/.test(fid)) throw new Error('ID cadangan tidak valid.');
  if (String(p.confirm || '').trim() !== 'PULIHKAN') throw new Error('Ketik PULIHKAN (huruf kapital) untuk mengonfirmasi pemulihan.');
  var props = PropertiesService.getScriptProperties(), cur = props.getProperty('SS_ID') || '';
  if (fid === cur) throw new Error('Cadangan ini sudah menjadi database aktif.');
  try { DriveApp.getFileById(fid); } catch (e) { throw new Error('Berkas cadangan tidak dapat diakses.'); }
  var ss; try { ss = SpreadsheetApp.openById(fid); } catch (e) { throw new Error('Berkas cadangan tidak dapat dibuka.'); }
  ['users', 'students', 'questions', 'school_profiles'].forEach(function (n) {
    if (!ss.getSheetByName(n)) throw new Error('Berkas ini bukan cadangan SmartEdu (sheet "' + n + '" tidak ada).');
  });
  return withLock_(function () {
    var safety = doBackup_('sebelum pemulihan', ctx);   // pengaman: kondisi sekarang tetap bisa dipulihkan
    props.setProperty('PREV_SS_ID', cur);
    props.setProperty('SS_ID', fid);
    MEMO_ = {}; SS_ = null;
    setupDatabase();                                    // melengkapi tabel/kolom baru bila cadangan berasal dari versi lama
    log_(ctx, 'PEMULIHAN', fid + ' (pengaman: ' + safety.name + ')');
    return { restored: fid, safety: safety.name, safety_id: safety.id };
  });
}
/** Menghapus satu cadangan (dipindah ke sampah Drive). Database aktif tidak bisa dihapus. */
function backupDelete_(p, ctx) {
  var fid = String(p.file_id || '').trim();
  if (!fid) throw new Error('ID cadangan wajib diisi.');
  if (fid === (PropertiesService.getScriptProperties().getProperty('SS_ID') || '')) throw new Error('Database aktif tidak dapat dihapus.');
  var hit = backupFiles_(backupFolder_()).filter(function (f) { return f.getId() === fid; })[0];
  if (!hit) throw new Error('Cadangan tidak ditemukan di folder SmartEdu Backup.');
  var name = hit.getName(); hit.setTrashed(true);
  log_(ctx, 'HAPUS_CADANGAN', name);
  return { deleted: fid };
}

function normBackupCell_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return isFinite(v) ? v : '';
  return clip_(String(v));
}

function backupSheetGroup_(name) {
  if (getSchema_()[name]) return 'smartedu';
  if (getLjkSheetDefs_()[name]) return 'ljk';
  if (/^(Rekap |Semua Rekap)/i.test(name)) return 'rekap';
  return 'other';
}

/** Mengambil metadata seluruh sheet aktif (29 tabel SmartEdu + 6 sheet LJK + sheet rekap) untuk backup portabel. */
function backupExportMeta_(p, ctx) {
  var ss = ss_();
  var schema = getSchema_(), ljk = getLjkSheetDefs_();
  var order = { smartedu: 1, ljk: 2, rekap: 3, other: 4 };
  var list = ss.getSheets().map(function (sh) {
    var nm = sh.getName();
    return {
      name: nm,
      group: backupSheetGroup_(nm),
      rows: Math.max(0, sh.getLastRow() - 1),
      cols: sh.getLastColumn(),
      is_core: !!(schema[nm] || ljk[nm])
    };
  }).sort(function (a, b) {
    return (order[a.group] - order[b.group]) || a.name.localeCompare(b.name, 'id');
  });
  var sch = {};
  try { sch = pub_(dbAll_('school_profiles')[0] || {}); } catch (e) {}
  log_(ctx, 'CADANGAN_EKSPOR', list.length + ' sheet disiapkan untuk unduhan');
  return {
    app: 'smartedu-26',
    v: 1,
    version: typeof SETUP_VERSION_ !== 'undefined' ? SETUP_VERSION_ : '2.1.0',
    exported_at: now_(),
    exported_by: (ctx && ctx.name) || 'Admin',
    active: activeDbInfo_(),
    school: sch,
    sheets: list
  };
}

/** Mengekspor isi sheet mentah secara bertahap (aman batas ukuran & timeout GAS). */
function backupExportBatch_(p, ctx) {
  var reqs = Array.isArray(p.requests) ? p.requests : (Array.isArray(p.names) ? p.names.map(function (n) { return { name: n }; }) : []);
  if (!reqs.length) throw new Error('Daftar sheet ekspor kosong.');
  var ss = ss_();
  var items = reqs.map(function (req) {
    var nm = String((req && req.name) || '').trim();
    var sh = ss.getSheetByName(nm);
    if (!sh) return { name: nm, missing: true, headers: [], rows: [], total_rows: 0, next_row: null };
    var lr = sh.getLastRow(), lc = sh.getLastColumn();
    if (lr < 1 || lc < 1) return { name: nm, headers: [], rows: [], total_rows: 0, next_row: null };
    var headers = sh.getRange(1, 1, 1, lc).getValues()[0].map(function (h) { return String(h === null || h === undefined ? '' : h); });
    var totalRows = Math.max(0, lr - 1);
    var startRow = Math.max(2, Number(req.start_row || 2));
    var limit = Math.max(1, Math.min(2000, Number(req.limit || 1000)));
    var rows = [], nextRow = null;
    if (startRow <= lr) {
      var count = Math.min(limit, lr - startRow + 1);
      var vals = sh.getRange(startRow, 1, count, lc).getValues();
      rows = vals.map(function (row) { return row.map(normBackupCell_); });
      if (startRow + count - 1 < lr) nextRow = startRow + count;
    }
    return { name: nm, group: backupSheetGroup_(nm), headers: startRow === 2 ? headers : undefined, rows: rows, total_rows: totalRows, next_row: nextRow };
  });
  return { items: items };
}

/** Tahap 1 Pemulihan Berkas: validasi tabel inti + wajib buat cadangan pengaman di Drive dulu. */
function backupRestorePrepare_(p, ctx) {
  if (String(p.confirm || '').trim() !== 'PULIHKAN') throw new Error('Ketik PULIHKAN (huruf kapital) untuk mengonfirmasi pemulihan.');
  var names = Array.isArray(p.sheet_names) ? p.sheet_names.map(function (x) { return String(x || '').trim(); }) : [];
  ['users', 'students', 'classes', 'school_profiles'].forEach(function (reqName) {
    if (names.indexOf(reqName) < 0) throw new Error('Berkas ini bukan cadangan lengkap SmartEdu (tabel "' + reqName + '" tidak ditemukan).');
  });
  return withLock_(function () {
    var safety = doBackup_('sebelum pemulihan berkas', ctx);
    return { safety: safety.name, safety_id: safety.id, safety_url: safety.url };
  });
}

function defaultHeadersForSheet_(nm) {
  var s = getSchema_()[nm];
  if (s && s.cols) return s.cols.split(',');
  var l = getLjkSheetDefs_()[nm];
  return l ? l.slice() : [];
}

/** Tahap 2 Pemulihan Berkas: menulis sheet per batch secara non-destruktif; jalankan setupDatabase() di akhir. */
function backupRestoreBatch_(p, ctx) {
  var items = Array.isArray(p.items) ? p.items : [];
  return withLock_(function () {
    var ss = ss_();
    var written = 0;
    items.forEach(function (it) {
      var nm = String((it && it.name) || '').trim();
      if (!nm || nm.length > 90) return;
      var sh = ss.getSheetByName(nm) || ss.insertSheet(nm);
      var headers = Array.isArray(it.headers) && it.headers.length ? it.headers.map(String) : defaultHeadersForSheet_(nm);
      var rows = Array.isArray(it.rows) ? it.rows : [];
      var colCount = headers.length || (rows[0] ? rows[0].length : 0);
      if (colCount < 1) {
        if (it.mode !== 'append') sh.clearContents();
        return;
      }
      if (sh.getMaxColumns() < colCount) sh.insertColumnsAfter(sh.getMaxColumns(), colCount - sh.getMaxColumns());
      if (it.mode !== 'append') {
        sh.clearContents();
        if (headers.length) {
          var hr = sh.getRange(1, 1, 1, colCount);
          hr.setValues([headers.slice(0, colCount)]);
          hr.setFontWeight('bold').setBackground('#1e293b').setFontColor('#ffffff').setHorizontalAlignment('center');
          sh.setFrozenRows(1);
        }
      }
      if (rows.length) {
        var normRows = rows.map(function (r) {
          var arr = Array.isArray(r) ? r : [];
          var out = new Array(colCount);
          for (var c = 0; c < colCount; c++) out[c] = normBackupCell_(arr[c]);
          return out;
        });
        var startRow = it.mode === 'append' ? Math.max(2, sh.getLastRow() + 1) : 2;
        var needRows = startRow + normRows.length - 1;
        if (sh.getMaxRows() < needRows) sh.insertRowsAfter(sh.getMaxRows(), needRows - sh.getMaxRows() + 50);
        var rng = sh.getRange(startRow, 1, normRows.length, colCount);
        rng.setNumberFormat('@');
        rng.setValues(normRows);
        written += normRows.length;
      }
    });
    if (p.finish) {
      MEMO_ = {}; SS_ = null;
      setupDatabase();
      log_(ctx, 'PEMULIHAN_BERKAS', String(p.meta_desc || 'Pemulihan seluruh data dari berkas lokal'));
    }
    return { ok: true, sheets: items.length, rows: written, finished: !!p.finish };
  });
}

/* ---- Isi otomatis perangkat ajar: CP, materi, jumlah TP (AI). Total JP dihitung di klien dari kalender. ---- */
function aiAutofill_(p, ctx) {
  var sub = dbGet_('subjects', p.subject_id); if (!sub) throw new Error('Pilih mata pelajaran.');
  var grade = Number(p.grade_level) || 7, fw = p.framework === 'KM' ? 'KM' : 'PM';
  var ver = cpFind_(sub.id, grade);
  if (ver && ver.status === 'DIVERIFIKASI') {   // CP resmi sudah diverifikasi: dipakai ulang, tanpa panggilan AI
    return { cp: ver.cp_text, materi: '', tp_count: 12, verify: false, cp_status: 'DIVERIFIKASI', source: ver.source || '', from: 'verified' };
  }
  var sys = 'Anda ahli kurikulum SMP Indonesia. Keluaran HANYA JSON valid tanpa markdown, bahasa Indonesia baku. Rumusan CP harus mengikuti Capaian Pembelajaran resmi Kemendikdasmen untuk mapel dan fase yang diminta. Jika tidak yakin dengan rumusan persisnya, tulis rumusan yang paling mendekati dan beri "perlu_verifikasi": true.';
  var prompt = 'Untuk mata pelajaran ' + sub.name + ', Fase D (kelas ' + grade + '), kerangka ' + (fw === 'KM' ? 'Kurikulum Merdeka' : 'Pembelajaran Mendalam') + '.\n' +
    'Keluarkan JSON dengan kunci persis: {"cp":"rumusan CP fase D, 2-4 kalimat","materi":"lingkup materi dipisah titik koma, maksimal 6","tp_count":angka 8 sampai 14,"perlu_verifikasi":true}';
  var d = parseJson_(callGemini_(sys, prompt, true));
  var cp = String(d.cp || '').trim();
  if (cp.length < 15) throw new Error('AI tidak menghasilkan CP. Coba lagi.');
  log_(ctx, 'AI_ISI_OTOMATIS', sub.name + ' kls ' + grade);
  return { cp: cp, materi: String(d.materi || '').trim(), tp_count: Math.max(4, Math.min(24, Math.round(Number(d.tp_count) || 12))), verify: true, cp_status: 'BELUM_DIVERIFIKASI', source: '', from: 'ai' };
}

/* ------------------------------------------------------------------ */
/*  28. VERIFIKASI CP & KUOTA AI                                        */
/* ------------------------------------------------------------------ */
var CUR_UID_ = '';
var AI_LIMIT_USER_DEF_ = 60, AI_LIMIT_TOTAL_DEF_ = 400;
/** Menghitung satu panggilan AI untuk pengguna aktif; menolak bila batas harian per guru/sekolah tercapai. */
function aiQuotaCheck_() {
  var day = today_(), uid = CUR_UID_ || 'sistem', lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var perUser = Number(getSetting_('ai_limit_user', AI_LIMIT_USER_DEF_)) || AI_LIMIT_USER_DEF_;
    var total = Number(getSetting_('ai_limit_total', AI_LIMIT_TOTAL_DEF_)) || AI_LIMIT_TOTAL_DEF_;
    var rows = dbWhere_('ai_usage', function (u) { return u.day === day; });
    var mine = rows.filter(function (u) { return u.user_id === uid; })[0], mineN = mine ? (Number(mine.calls) || 0) : 0;
    var all = rows.reduce(function (a, u) { return a + (Number(u.calls) || 0); }, 0);
    if (mineN >= perUser) throw new Error('Kuota AI harian Anda sudah habis (' + mineN + ' dari ' + perUser + '). Coba lagi besok, atau minta admin menaikkan batas di Pengaturan.');
    if (all >= total) throw new Error('Kuota AI harian sekolah sudah habis (' + all + ' dari ' + total + '). Coba lagi besok.');
    if (mine) dbUpdate_('ai_usage', mine.id, { calls: mineN + 1, updated_at: now_() });
    else dbInsert_('ai_usage', { day: day, user_id: uid, calls: 1, updated_at: now_() });
  } finally { lock.releaseLock(); }
}
function aiUsedToday_() {
  var day = today_();
  return dbWhere_('ai_usage', function (u) { return u.day === day; }).reduce(function (a, u) { return a + (Number(u.calls) || 0); }, 0);
}
function aiUsage_(p, ctx) {
  var day = today_(), uid = ctx.uid;
  var mine = dbWhere_('ai_usage', function (u) { return u.day === day && u.user_id === uid; })[0];
  return {
    day: day, mine: mine ? (Number(mine.calls) || 0) : 0, limit_user: Number(getSetting_('ai_limit_user', AI_LIMIT_USER_DEF_)) || AI_LIMIT_USER_DEF_,
    all: aiUsedToday_(), limit_total: Number(getSetting_('ai_limit_total', AI_LIMIT_TOTAL_DEF_)) || AI_LIMIT_TOTAL_DEF_
  };
}
/** CP per mapel & kelas: satu rekor untuk setiap pasangan. */
function cpFind_(subjectId, grade) {
  return dbWhere_('cp_refs', function (c) { return c.subject_id === subjectId && Number(c.grade_level) === Number(grade); })[0] || null;
}
function cpGet_(p, ctx) {
  var r = cpFind_(p.subject_id, p.grade_level);
  return r ? pub_(r) : null;
}
/** Menyimpan CP. Guru menyimpan draft; hanya admin yang dapat memverifikasi dan mengubah CP yang sudah diverifikasi. */
function cpSave_(p, ctx) {
  requireNotKepsek_(ctx);
  if (!dbGet_('subjects', p.subject_id)) throw new Error('Mata pelajaran tidak ditemukan.');
  var grade = Number(p.grade_level) || 7, text = String(p.cp_text || '').trim();
  if (text.length < 15) throw new Error('Teks CP minimal satu kalimat lengkap.');
  var source = String(p.source || '').trim().slice(0, 200), verify = !!p.verify;
  if (verify && ctx.role !== 'ADMIN') throw new Error('Hanya admin yang dapat memverifikasi CP.');
  var cur = cpFind_(p.subject_id, grade);
  if (cur && cur.status === 'DIVERIFIKASI' && ctx.role !== 'ADMIN') throw new Error('CP yang sudah diverifikasi hanya dapat diubah oleh admin.');
  var data = { subject_id: p.subject_id, grade_level: grade, cp_text: text, source: source, status: verify ? 'DIVERIFIKASI' : 'DRAFT',
    verified_by: verify ? (ctx.name || ctx.uid) : '', verified_at: verify ? now_() : '', updated_at: now_() };
  var saved = cur ? dbUpdate_('cp_refs', cur.id, data) : dbInsert_('cp_refs', Object.assign({ created_at: now_() }, data));
  log_(ctx, verify ? 'VERIFIKASI_CP' : 'SIMPAN_CP_DRAFT', (dbGet_('subjects', p.subject_id) || {}).name + ' kls ' + grade);
  return pub_(saved);
}

/* ------------------------------------------------------------------ */
/*  29. RIWAYAT VERSI DOKUMEN & PAKET OTOMATIS YANG BISA DILANJUTKAN   */
/* ------------------------------------------------------------------ */
var VERSI_MAKS_ = 10;
/** Menyimpan isi lama dokumen sebelum diperbarui; hanya VERSI_MAKS_ versi terbaru yang disimpan. */
/** Urutan versi memakai nomor urut (seq), bukan waktu, karena beberapa simpan bisa terjadi dalam milidetik yang sama. */
function versionsOf_(docId) {
  return dbWhere_('teaching_doc_versions', function (v) { return v.doc_id === docId; }).sort(function (a, b) { return (Number(b.seq) || 0) - (Number(a.seq) || 0); });
}
function versionArchive_(cur) {
  var last = versionsOf_(cur.id)[0], seq = last ? (Number(last.seq) || 0) + 1 : 1;
  dbInsert_('teaching_doc_versions', { doc_id: cur.id, teacher_id: cur.teacher_id, title: cur.title, content_json: cur.content_json, saved_at: now_(), seq: seq });
  versionsOf_(cur.id).slice(VERSI_MAKS_).forEach(function (v) { dbDelete_('teaching_doc_versions', v.id); });
}
function docOwned_(id, ctx, forWrite) {
  var d = dbGet_('teaching_docs', id);
  if (!d) throw new Error('Dokumen tidak ditemukan.');
  if (forWrite) requireOwnerOrAdmin_(d.teacher_id, ctx, 'Hanya pemilik dokumen yang dapat mengubah.');
  else if (!canReadOwned_(d.teacher_id, ctx)) throw new Error('Dokumen tidak ditemukan.');
  return d;
}
function docVersions_(p, ctx) {
  docOwned_(p.id, ctx, false);
  return versionsOf_(p.id).map(function (v) { return { id: v.id, title: v.title, saved_at: v.saved_at }; });
}
/** Mengembalikan dokumen ke versi tertentu; keadaan sekarang ikut diarsipkan (bisa dibatalkan lagi). */
function docVersionRestore_(p, ctx) {
  var cur = docOwned_(p.doc_id, ctx, true), v = dbGet_('teaching_doc_versions', p.version_id);
  if (!v || v.doc_id !== cur.id) throw new Error('Versi tidak ditemukan.');
  versionArchive_(cur);
  dbUpdate_('teaching_docs', cur.id, { title: v.title, content_json: v.content_json, updated_at: now_() });
  log_(ctx, 'PULIHKAN_VERSI_DOKUMEN', v.title);
  return { id: cur.id };
}

/* ---- Paket otomatis: status disimpan per modul agar bisa dilanjutkan ---- */
function paketStart_(p, ctx) {
  requireNotKepsek_(ctx);
  if (!dbGet_('subjects', p.subject_id)) throw new Error('Mata pelajaran tidak ditemukan.');
  var rows = Array.isArray(p.rows) ? p.rows.slice(0, 30) : [];
  if (!rows.length) throw new Error('ATP kosong.');
  var per = reqPeriod_(p);
  var job = dbInsert_('paket_jobs', { teacher_id: ctx.uid, subject_id: p.subject_id, grade_level: Number(p.grade_level) || 7,
    academic_year: per.academic_year || '', semester: per.semester || '', rows_json: rows, done_json: {}, total: rows.length, status: 'BERJALAN', created_at: now_(), updated_at: now_() });
  log_(ctx, 'PAKET_MULAI', rows.length + ' TP');
  return pub_(job);
}
function paketOwned_(id, ctx) {
  requireNotKepsek_(ctx);
  var j = dbGet_('paket_jobs', id);
  if (!j || j.teacher_id !== ctx.uid) throw new Error('Paket tidak ditemukan.');
  return j;
}
/** Menyimpan satu modul hasil (atau catatan galat) ke paket; modul langsung menjadi dokumen. */
function paketModulSave_(p, ctx) {
  var j = paketOwned_(p.job_id, ctx), i = Number(p.index), done = j.done_json || {};
  if (!(i >= 0 && i < j.total)) throw new Error('Indeks TP tidak valid.');
  if (p.modul) {
    var m = p.modul, row = (j.rows_json || [])[i] || {};
    var doc = docSave_({ doc: { doc_type: 'MODUL_AJAR', title: 'Modul ' + (row.kode || 'TP' + (i + 1)) + ' — ' + String((m.meta || {}).tp || row.tp || '').slice(0, 60),
      subject_id: j.subject_id, grade_level: j.grade_level, semester: j.semester, academic_year: j.academic_year, content: m } }, ctx);
    done[i] = doc.id;
  } else {
    done[i] = 'ERR:' + String(p.error || 'galat').slice(0, 200);
  }
  dbUpdate_('paket_jobs', j.id, { done_json: done, updated_at: now_() });
  return { doc_id: done[i] };
}
function paketLatest_(p, ctx) {
  var per = reqPeriod_(p);
  var jobs = dbWhere_('paket_jobs', function (x) { return x.teacher_id === ctx.uid && x.status === 'BERJALAN' && matchPeriod_(x.academic_year, x.semester, per); })
    .sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); });
  var j = jobs[0]; if (!j) return null;
  var doneOk = Object.keys(j.done_json || {}).filter(function (k) { return String((j.done_json || {})[k]).indexOf('ERR:') !== 0; }).length;
  return { id: j.id, subject_id: j.subject_id, subject_name: (dbGet_('subjects', j.subject_id) || {}).name || '-', grade_level: j.grade_level, total: j.total, done: doneOk, updated_at: j.updated_at };
}
/** Data paket untuk dilanjutkan: ATP, indeks yang sudah selesai, dan isi modul yang sudah tersimpan. */
function paketGet_(p, ctx) {
  var j = paketOwned_(p.job_id, ctx), done = j.done_json || {}, mods = {};
  Object.keys(done).forEach(function (k) {
    var v = done[k]; if (String(v).indexOf('ERR:') === 0) return;
    var d = dbGet_('teaching_docs', v); if (d) mods[k] = d.content_json;
  });
  return { id: j.id, subject_id: j.subject_id, grade_level: j.grade_level, academic_year: j.academic_year, semester: j.semester, rows: j.rows_json || [], done: done, mods: mods };
}
function paketFinish_(p, ctx) {
  var j = paketOwned_(p.job_id, ctx), st = p.status === 'SELESAI' ? 'SELESAI' : 'DIHENTIKAN';
  dbUpdate_('paket_jobs', j.id, { status: st, updated_at: now_() });
  return { status: st };
}

/* ------------------------------------------------------------------ */
/*  30. PEMANTAUAN SEKOLAH (Kepala Sekolah) & NOTIFIKASI WALI           */
/* ------------------------------------------------------------------ */
/** Ringkasan kelengkapan per guru pada bulan tertentu: jurnal, presensi, dan lembar nilai. Hanya baca. */
function pemantauan_(p, ctx) {
  var month = /^\d{4}-\d{2}$/.test(String(p.month || '')) ? p.month : month_(), per = reqPeriod_(p);
  var allJs = dbWhere_('teaching_journals', function (j) { return matchPeriod_(j.academic_year, j.semester, per); });
  var js = allJs.filter(function (j) { return String(j.date).slice(0, 7) === month; });
  if (per.is_archive && !js.length && allJs.length) {
    var ms2 = allJs.map(function (j) { return String(j.date || '').slice(0, 7); }).filter(Boolean).sort();
    if (ms2.length) { month = ms2[ms2.length - 1]; js = allJs.filter(function (j) { return String(j.date).slice(0, 7) === month; }); }
  }
  var byT = {}; js.forEach(function (j) { var o = byT[j.teacher_id] || (byT[j.teacher_id] = { jurnal: 0, days: {} }); o.jurnal++; o.days[String(j.date)] = 1; });
  var sheets = dbWhere_('grade_sheets', function (g) { return matchPeriod_(g.academic_year, g.semester, per); });
  var gcount = {}; dbAll_('grades').forEach(function (g) { gcount[g.sheet_id] = gcount[g.sheet_id] || { n: 0, filled: 0 }; gcount[g.sheet_id].n++; if (g.final_score !== null && g.final_score !== undefined && g.final_score !== '') gcount[g.sheet_id].filled++; });
  var stList = studentsInYear_(per.academic_year);
  var stCount = {}; stList.forEach(function (s) { stCount[s.class_id] = (stCount[s.class_id] || 0) + 1; });
  var cm = mapByYearClasses_(per.academic_year), sm = mapBy_('subjects');
  var guru = dbWhere_('users', function (u) { return u.role === 'GURU' && u.is_active; }).map(function (u) {
    var j = byT[u.id] || { jurnal: 0, days: {} }, mine = sheets.filter(function (g) { return g.teacher_id === u.id; });
    var lembar = mine.length, kosong = mine.filter(function (g) { var c = gcount[g.id] || { filled: 0 }; return c.filled < (stCount[g.class_id] || 0); }).length;
    var status = j.jurnal === 0 ? 'Belum ada jurnal bulan ini' : (kosong > 0 ? 'Nilai belum lengkap (' + kosong + ' lembar)' : 'Lengkap');
    return { id: u.id, name: u.name, nip: u.nip || '', jurnal: j.jurnal, hari: Object.keys(j.days).length, lembar: lembar, lembar_kosong: kosong, status: status, perhatian: j.jurnal === 0 || kosong > 0 };
  }).sort(function (a, b) { return (b.perhatian - a.perhatian) || a.name.localeCompare(b.name, 'id'); });
  var limit = Number(getSetting_('notif_alpa_limit', 3)) || 3;
  var jm = {}; js.forEach(function (j) { jm[j.id] = 1; });
  var alpaBulan = {}; dbWhere_('attendances', function (a) { return a.status === 'A' && jm[a.journal_id]; }).forEach(function (a) { alpaBulan[a.student_id] = (alpaBulan[a.student_id] || 0) + 1; });
  var siswaAlpa = stList.filter(function (s) { return (alpaBulan[s.id] || 0) >= limit; }).map(function (s) { return { name: s.name, kelas: (cm[s.class_id] || {}).name || '-', alpa: alpaBulan[s.id], wali: s.parent_phone ? 'ada' : 'tidak ada' }; }).sort(function (a, b) { return b.alpa - a.alpa; }).slice(0, 30);
  var sch = pub_(dbAll_('school_profiles')[0] || {});
  sch.academic_year = per.academic_year; sch.semester = per.semester;
  return {
    month: month, period: { academic_year: per.academic_year, semester: per.semester }, guru: guru,
    totals: { guru: guru.length, perhatian: guru.filter(function (g) { return g.perhatian; }).length, jurnal: js.length, siswa_alpa: siswaAlpa.length, batas_alpa: limit },
    siswa_alpa: siswaAlpa, school: sch
  };
}
/** Menyusun antrian notifikasi wali: alpa berulang pada bulan berjalan (tidak digandakan). */
function notifBuild_(p, ctx) {
  var limit = Number(getSetting_('notif_alpa_limit', 3)) || 3, month = month_(), per = reqPeriod_(p), sch = dbAll_('school_profiles')[0] || {};
  var tpl = getSetting_('notif_template_alpa', 'Yth. Bapak/Ibu wali dari {nama}, ananda tercatat tidak hadir tanpa keterangan {jumlah} kali pada bulan {bulan}. Mohon perhatian Bapak/Ibu. Terima kasih. - {sekolah}');
  var js = dbWhere_('teaching_journals', function (j) { return matchPeriod_(j.academic_year, j.semester, per) && String(j.date).slice(0, 7) === month; }), jm = {}; js.forEach(function (j) { jm[j.id] = 1; });
  var cnt = {}; dbWhere_('attendances', function (a) { return a.status === 'A' && jm[a.journal_id]; }).forEach(function (a) { cnt[a.student_id] = (cnt[a.student_id] || 0) + 1; });
  var existing = {}; dbAll_('notif_items').forEach(function (n) { existing[n.key] = 1; });
  var added = 0, skipped = 0, rows = [];
  studentsInYear_(per.academic_year).forEach(function (s) {
    var n = cnt[s.id] || 0; if (n < limit) return;
    var key = 'ALPA|' + s.id + '|' + month;
    if (existing[key]) return;
    var phone = normPhone_(s.parent_phone);
    if (!phone) { skipped++; return; }
    var msg = tpl.replace('{nama}', s.name).replace('{jumlah}', n).replace('{bulan}', month).replace('{sekolah}', sch.school_name || '');
    rows.push({ student_id: s.id, class_id: s.class_id, type: 'ALPA', month: month, key: key, phone: phone, message: msg, status: 'MENUNGGU', error: '', created_at: now_(), sent_at: '' });
    existing[key] = 1; added++;
  });
  dbInsertMany_('notif_items', rows);
  log_(ctx, 'SUSUN_NOTIFIKASI', added + ' baru, ' + skipped + ' tanpa nomor wali');
  return { added: added, skipped_no_phone: skipped };
}
function normPhone_(v) {
  var d = String(v || '').replace(/\D/g, ''); if (!d) return '';
  if (d.charAt(0) === '0') d = '62' + d.slice(1);
  return d.length >= 9 ? d : '';
}
function notifList_(p, ctx) {
  return dbAll_('notif_items').sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 200).map(function (n) {
    var st = dbGet_('students', n.student_id) || {}, cl = dbGet_('classes', n.class_id) || {};
    var o = pub_(n); o.student_name = st.name || '-'; o.class_name = cl.name || '-'; return o;
  });
}
/** Mengirim antrian ke penyedia WhatsApp Gateway yang dikonfigurasi (URL + token). Format permintaan: POST {target, message}. */
function notifSend_(p, ctx) {
  var url = getSetting_('notif_url', ''), token = PropertiesService.getScriptProperties().getProperty('NOTIF_TOKEN') || '';
  if (!url) throw new Error('Penyedia WhatsApp belum diatur. Isi alamat API di Pengaturan → Notifikasi WhatsApp.');
  var items = dbWhere_('notif_items', function (n) { return n.status === 'MENUNGGU' || n.status === 'GAGAL'; }).slice(0, 100), ok = 0, fail = 0;
  items.forEach(function (n) {
    try {
      var r = UrlFetchApp.fetch(url, { method: 'post', headers: token ? { Authorization: token } : {}, payload: { target: n.phone, message: n.message }, muteHttpExceptions: true });
      var code = r.getResponseCode();
      if (code >= 200 && code < 300) { dbUpdate_('notif_items', n.id, { status: 'TERKIRIM', error: '', sent_at: now_() }); ok++; }
      else { dbUpdate_('notif_items', n.id, { status: 'GAGAL', error: 'HTTP ' + code }); fail++; }
    } catch (e) { dbUpdate_('notif_items', n.id, { status: 'GAGAL', error: String(e.message || e).slice(0, 200) }); fail++; }
  });
  log_(ctx, 'KIRIM_NOTIFIKASI', ok + ' terkirim, ' + fail + ' gagal');
  return { sent: ok, failed: fail, remaining: dbWhere_('notif_items', function (n) { return n.status === 'MENUNGGU' || n.status === 'GAGAL'; }).length };
}
/** Pemicu harian: menyusun lalu mengirim bila penyedia sudah diatur. Pasang dengan installNotifTrigger() di setup.gs. */
function notifDaily() {
  notifBuild_({}, null);
  if (getSetting_('notif_url', '')) notifSend_({}, null);
}

/* ------------------------------------------------------------------ */
/*  31. DIREKTORI DATA GURU & DATA WALI KELAS (v2.2.16)                */
/* ------------------------------------------------------------------ */
function ljkPinPresenceMap_() {
  var out = {};
  try {
    var sh = ss_().getSheetByName('LjkPins');
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
        if (r[1] && r[3]) out[String(r[1])] = true;
      });
    }
  } catch (e) {}
  return out;
}

function formatAssignedSummary_(raw, clsById, optAy) {
  var txt = String(raw || '').trim();
  if (!txt) return { label: 'Otomatis (Jadwal/Wali)', names: [], is_all: false, explicit: false };
  var p = parseAssignedClassIds_(txt, optAy);
  if (p.all) return { label: 'Semua Kelas (ALL)', names: ['Semua Kelas'], is_all: true, explicit: true };
  var names = p.ids.map(function (id) { return (clsById[id] || {}).name || ''; }).filter(Boolean);
  return { label: names.length ? names.join(', ') : 'Belum dipilih', names: names, is_all: false, explicit: true };
}

/** Direktori Data Guru terkurasi: menggabungkan profil pendidik, tugas wali kelas, mapel/JP jadwal, dan kelas tanggung jawab. */
function teachersDirectory_(p, ctx) {
  var isSup = isSupervisor_(ctx), isA = isAdmin_(ctx), per = reqPeriod_(p);
  var classes = classesInYear_(per.academic_year).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); });
  var clsById = mapByYearClasses_(per.academic_year), subjById = mapBy_('subjects');
  var entries = periodEntries_(per);
  var pinMap = isSup ? ljkPinPresenceMap_() : {};
  var byT = {};
  entries.forEach(function (e) {
    if (!e.teacher_id) return;
    var o = byT[e.teacher_id] || (byT[e.teacher_id] = { subMap: {}, clsMap: {}, jp: 0 });
    o.jp++;
    if (e.subject_id && subjById[e.subject_id]) o.subMap[subjById[e.subject_id].name] = 1;
    if (e.class_id && clsById[e.class_id]) o.clsMap[clsById[e.class_id].name] = 1;
  });
  var users = dbWhere_('users', function (u) {
    return u.role === 'GURU' && (isSup || u.is_active);
  }).sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'id'); });
  var rows = users.map(function (u) {
    var hr = classes.filter(function (c) { return isHomeroomOf_(ctx, c, u); }).map(function (c) { return { id: c.id, name: c.name }; });
    var sch = byT[u.id] || { subMap: {}, clsMap: {}, jp: 0 };
    var subjects = Object.keys(sch.subMap).sort();
    var schedCls = Object.keys(sch.clsMap).sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); });
    var asgn = formatAssignedSummary_(u.assigned_classes, clsById, per.academic_year);
    var item = {
      id: u.id,
      name: u.name || '',
      nip: u.nip || '',
      role: 'GURU',
      is_active: !!u.is_active,
      homeroom_classes: hr,
      subjects: subjects,
      schedule_classes: schedCls,
      jp_count: sch.jp,
      assigned_classes: u.assigned_classes || '',
      assigned_label: asgn.label,
      has_scope: !!(hr.length || schedCls.length || (asgn.explicit && (asgn.is_all || asgn.names.length))),
      is_me: !!(ctx && u.id === ctx.uid),
      can_edit: !per.is_archive && isA
    };
    if (isSup) {
      item.email = u.email || '';
      item.has_ljk_pin = !!pinMap[u.id];
    }
    if (isA) item.username = u.username || '';
    return item;
  });
  var activeRows = rows.filter(function (r) { return r.is_active; });
  var schProf = pub_(dbAll_('school_profiles')[0] || {});
  schProf.academic_year = per.academic_year; schProf.semester = per.semester;
  return {
    rows: rows,
    period: { academic_year: per.academic_year, semester: per.semester },
    school: schProf,
    is_admin: isA,
    is_supervisor: isSup,
    totals: {
      total: activeRows.length,
      inactive: rows.length - activeRows.length,
      scheduled: activeRows.filter(function (r) { return r.jp_count > 0; }).length,
      homerooms: activeRows.filter(function (r) { return r.homeroom_classes.length > 0; }).length,
      unscoped: activeRows.filter(function (r) { return !r.has_scope; }).length
    }
  };
}

/** Direktori Data Wali Kelas per rombel: status penetapan, jumlah siswa L/P, dan keterhubungan ke akun guru. */
function homeroomsDirectory_(p, ctx) {
  var isSup = isSupervisor_(ctx), isA = isAdmin_(ctx), per = reqPeriod_(p);
  var st = studentSummary_(ctx);
  var users = dbAll_('users'), byId = mapBy_('users'), byNip = {};
  users.forEach(function (u) {
    var k = normNip_(u.nip);
    if (k && (!byNip[k] || (!byNip[k].is_active && u.is_active) || (byNip[k].role !== 'GURU' && u.role === 'GURU'))) {
      byNip[k] = u;
    }
  });
  var linkedCount = 0, assignedCount = 0, emptyCount = 0;
  var rows = st.perClass.map(function (c) {
    var matched = (c.homeroom_teacher_id && byId[c.homeroom_teacher_id]) || (c.homeroom_nip ? byNip[normNip_(c.homeroom_nip)] : null) || null;
    var hasText = !!(String(c.homeroom_teacher || '').trim() || String(c.homeroom_nip || '').trim() || matched);
    var status = !hasText ? 'EMPTY' : (matched ? (matched.is_active ? 'LINKED' : 'INACTIVE') : 'UNLINKED');
    if (hasText) assignedCount++; else emptyCount++;
    if (status === 'LINKED') linkedCount++;
    return {
      id: c.id,
      name: c.name,
      grade_level: c.grade_level,
      phase: c.phase,
      academic_year: c.academic_year,
      homeroom_teacher: c.homeroom_teacher || (matched ? matched.name : ''),
      homeroom_nip: c.homeroom_nip || (matched ? (matched.nip || '') : ''),
      homeroom_teacher_id: c.homeroom_teacher_id || (matched ? matched.id : ''),
      link_status: status,
      matched_user: matched ? { id: matched.id, name: matched.name, nip: matched.nip || '', is_active: !!matched.is_active } : null,
      student_total: c.total,
      student_l: c.l,
      student_p: c.p,
      in_scope: c.in_scope,
      is_my_homeroom: c.is_homeroom,
      can_edit: !per.is_archive && isA
    };
  });
  var eligible = isA ? users.filter(function (u) { return u.is_active && u.role !== 'KEPSEK'; }).map(function (u) {
    return { id: u.id, name: u.name || '', nip: u.nip || '', role: u.role };
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'id'); }) : [];
  var schProf2 = pub_(dbAll_('school_profiles')[0] || {});
  schProf2.academic_year = per.academic_year; schProf2.semester = per.semester;
  return {
    rows: rows,
    teachers: eligible,
    period: { academic_year: per.academic_year, semester: per.semester },
    school: schProf2,
    is_admin: isA,
    is_supervisor: isSup,
    totals: {
      total: rows.length, assigned: assignedCount, linked: linkedCount, empty: emptyCount,
      students: isSup ? st.school.total : st.scope.total,
      students_school: st.school.total,
      students_scope: st.scope.total,
      scope_classes: st.scope.classes,
      orphan_students: isSup ? st.orphanCount : 0
    }
  };
}

/** Menetapkan, memperbarui, atau mengosongkan Wali Kelas (ADMIN only) beserta penyelarasan ID/NIP guru. */
function homeroomAssign_(p, ctx) {
  requireNotKepsek_(ctx);
  if (!isAdmin_(ctx)) throw new Error('Hanya Admin yang dapat menetapkan Wali Kelas.');
  var cls = dbGet_('classes', p.class_id);
  if (!cls) throw new Error('Kelas tidak ditemukan.');
  ensureClassHomeroomCol_();
  var patch;
  if (p.clear) {
    patch = { homeroom_teacher: '', homeroom_nip: '', homeroom_teacher_id: '' };
  } else if (p.teacher_id) {
    var u = dbGet_('users', p.teacher_id);
    if (!u || !u.is_active) throw new Error('Akun guru tidak ditemukan atau nonaktif.');
    patch = { homeroom_teacher: u.name || '', homeroom_nip: String(p.homeroom_nip || u.nip || '').trim(), homeroom_teacher_id: u.id };
    if (p.sync_assigned) {
      var asgn = parseAssignedClassIds_(u.assigned_classes);
      if (asgn.explicit && !asgn.all && asgn.ids.indexOf(cls.id) < 0) {
        ensureUserAssignedCol_();
        dbUpdate_('users', u.id, { assigned_classes: asgn.ids.concat([cls.id]).join(',') });
      }
    }
  } else {
    var name = String(p.homeroom_teacher || '').trim();
    var nip = String(p.homeroom_nip || '').trim();
    if (!name) throw new Error('Pilih guru atau isi nama Wali Kelas.');
    var matched = resolveHomeroomUser_(name, nip);
    if (!nip && matched && matched.nip) nip = String(matched.nip).trim();
    patch = { homeroom_teacher: name, homeroom_nip: nip, homeroom_teacher_id: matched ? matched.id : '' };
  }
  var saved = dbUpdate_('classes', cls.id, patch);
  log_(ctx, 'ATUR_WALI_KELAS', cls.name + ' -> ' + (patch.homeroom_teacher || '(dikosongkan)'));
  return pub_(saved);
}

/* ------------------------------------------------------------------ */
/*  32. SINKRON OTOMATIS SNAPSHOT SIM SEKOLAH PRO (v3.4.0)             */
/* ------------------------------------------------------------------ */
var SIM_SNAPSHOT_COLS_ = ['id', 'scope', 'chunk_index', 'json_chunk', 'updated_at', 'updated_by', 'meta_json'];
var SIM_CHUNK_SIZE_ = 40000;

function generateSyncKeyToken_() {
  return 'sk_' + Utilities.getUuid().replace(/-/g, '') + String(Math.floor(1000 + Math.random() * 9000));
}

function getExistingSimSyncKey_() {
  return String(getSetting_('sim_sync_key', '') || '').trim();
}

function ensureSimSyncKey_() {
  var existing = getExistingSimSyncKey_();
  if (existing) return existing;
  return withLock_(function () {
    delete MEMO_.settings;
    var again = getExistingSimSyncKey_();
    if (again) return again;
    var k = generateSyncKeyToken_();
    setSetting_('sim_sync_key', k);
    return k;
  });
}

function verifySimSyncAccess_(p, ctx, token) {
  if (ctx && ['ADMIN', 'GURU', 'KEPSEK'].indexOf(ctx.role) >= 0) return ctx;
  if (token) {
    var sCtx = getSession_(token);
    if (sCtx && ['ADMIN', 'GURU', 'KEPSEK'].indexOf(sCtx.role) >= 0) {
      try { CacheService.getScriptCache().put('S:' + token, JSON.stringify(sCtx), 21600); } catch (e) {}
      return sCtx;
    }
  }
  var sentKey = String((p && (p.syncKey || p.sync_key)) || '').trim();
  var scopeKey = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var failSync = (typeof throttle_ === 'function') ? throttle_('SYNC:' + scopeKey) : null;
  var expected = getExistingSimSyncKey_();
  if (sentKey && expected && sentKey === expected) {
    return { role: 'SYNC_KEY', uid: 'sync_key', name: 'Perangkat Sinkron' };
  }
  if (failSync) { try { failSync(); } catch (e) {} }
  throw new Error('Autentikasi GAS atau Kunci Sinkron Sekolah tidak valid.');
}

function getQrHmacSecret_() {
  var props = PropertiesService.getScriptProperties();
  var sec = props.getProperty('QR_HMAC_SECRET');
  if (!sec) {
    sec = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty('QR_HMAC_SECRET', sec);
  }
  return sec;
}

function computeQrHmacHex_(payloadStr) {
  var raw = String(payloadStr || '').replace(/\|SIG:[0-9a-fA-F]+$/, '').trim();
  var sigBytes = Utilities.computeHmacSha256Signature(raw, getQrHmacSecret_());
  return sigBytes.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? ('0' + v) : v;
  }).join('').slice(0, 12).toUpperCase();
}

/** Menandatangani kode QR Surat / SK / Rapor dengan HMAC-SHA256 khusus sekolah (anti-pemalsuan). */
function simSignDocumentQr_(p, ctx) {
  var raw = String((p && p.payload) || '').replace(/\|SIG:[0-9a-fA-F]+$/, '').trim();
  if (!raw || raw.indexOf('SIMSEKOLAH|') !== 0) {
    throw new Error('Payload QR wajib diawali header SIMSEKOLAH|.');
  }
  var sig = computeQrHmacHex_(raw);
  log_(ctx, 'SIGN_DOCUMENT_QR', raw.slice(0, 80));
  return { payload: raw, sig: sig, signedQr: raw + '|SIG:' + sig };
}

/** Memverifikasi tanda tangan HMAC-SHA256 pada kode QR publik (untuk cek.html). */
function simVerifyDocumentQr_(p) {
  var raw = String((p && p.qr) || '').trim();
  if (!raw || raw.indexOf('SIMSEKOLAH|') !== 0) {
    return { valid: false, signed: false, reason: 'Format QR tidak diawali SIMSEKOLAH|.' };
  }
  var m = raw.match(/\|SIG:([0-9a-fA-F]{8,64})$/);
  if (!m) {
    return { valid: true, signed: false, reason: 'Format dokumen valid, namun belum memiliki tanda tangan kriptografi HMAC.' };
  }
  var provided = m[1].toUpperCase();
  var base = raw.replace(/\|SIG:[0-9a-fA-F]+$/, '').trim();
  var expected = computeQrHmacHex_(base);
  var ok = (provided === expected);
  return {
    valid: ok,
    signed: true,
    authentic: ok,
    sig: provided,
    reason: ok ? 'Tanda tangan digital HMAC-SHA256 ASLI & cocok dengan server sekolah.' : 'Tanda tangan digital HMAC TIDAK COCOK — dokumen berpotensi telah diubah.'
  };
}

function getSimSnapshotRev_(scope) {
  return Number(getSetting_('sim_snap_rev_' + (scope || 'simpro_default'), 0)) || 0;
}

function getNativeMasterRev_() {
  return Number(getSetting_('sim_native_master_rev', 0)) || 0;
}

function getMergedNativeRev_() {
  return Number(getSetting_('sim_snap_native_merged_rev', 0)) || 0;
}

function bumpNativeMasterRev_() {
  try {
    delete MEMO_.settings;
    var next = getNativeMasterRev_() + 1;
    setSetting_('sim_native_master_rev', next);
    return next;
  } catch (e) { return 0; }
}

function buildNativeMasterOverlay_() {
  var schRow = dbAll_('school_profiles')[0] || {};
  var per = schoolPeriod_();
  var ay = normYear_(schRow.academic_year || per.academic_year) || '2026/2027';
  var classes = classesInYear_(ay).sort(function (a, b) {
    return String(a.name || '').localeCompare(String(b.name || ''), 'id', { numeric: true });
  });
  var clsNameById = {};
  classes.forEach(function (c) { clsNameById[c.id] = c.name; });
  var students = studentsInYear_(ay).sort(function (a, b) {
    return String(clsNameById[a.class_id] || '').localeCompare(String(clsNameById[b.class_id] || ''), 'id', { numeric: true }) ||
      String(a.name || '').localeCompare(String(b.name || ''), 'id');
  }).map(function (s) {
    return {
      id: s.id,
      nis: String(s.nis || ''),
      nisn: String(s.nisn || ''),
      name: String(s.name || ''),
      gender: /^p/i.test(String(s.gender || '')) ? 'P' : 'L',
      className: String(clsNameById[s.class_id] || 'VII-A'),
      birthDate: '',
      parentPhone: String(s.parent_phone || ''),
      status: s.is_blocked ? 'Diblokir' : 'Aktif'
    };
  });
  return {
    school: {
      schoolName: String(schRow.school_name || ''),
      npsn: String(schRow.npsn || ''),
      address: String(schRow.address || ''),
      schoolCity: String(schRow.city || ''),
      principalName: String(schRow.headmaster_name || ''),
      principalNip: String(schRow.headmaster_nip || ''),
      academicYear: ay,
      semester: normSem_(schRow.semester || per.semester) || 'Ganjil'
    },
    classesList: classes.map(function (c) { return c.name; }).filter(Boolean),
    students: students
  };
}

/** Mengembalikan kunci sinkron undangan Guru/TU khusus Admin. */
function simSyncKeyInfo_(p, ctx) {
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  return {
    syncKey: ensureSimSyncKey_(),
    scope: scope,
    rev: getSimSnapshotRev_(scope)
  };
}

/** Memutar ulang kunci undangan sinkron sekolah (tautan lama otomatis tidak berlaku). */
function simSyncRotateKey_(p, ctx) {
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var nextKey = withLock_(function () {
    delete MEMO_.settings;
    var k = generateSyncKeyToken_();
    setSetting_('sim_sync_key', k);
    return k;
  });
  log_(ctx, 'ROTATE_SIM_SYNC_KEY', scope);
  return { syncKey: nextKey, scope: scope, rev: getSimSnapshotRev_(scope) };
}

/** Menyelaraskan Master Data SimStore (Sekolah, Periode, Kelas, Siswa & Jadwal Waka) ke tabel native 26. SmartEdu One. */
function normSimTeacherKey_(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/,\s*(s\.?pd\.?|m\.?pd\.?|s\.?ag\.?|s\.?kom\.?|s\.?e\.?|s\.?si\.?|s\.?h\.?|m\.?m\.?|m\.?si\.?|spd|mpd|gr\.?|dra\.?|drs\.?|hj\.?|h\.?)[\s,.]*/gi, ' ')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wakaDayNameToNum_(dayName) {
  var s = String(dayName || '').trim().toLowerCase();
  if (s.indexOf('senin') === 0 || s === '1') return 1;
  if (s.indexOf('selasa') === 0 || s === '2') return 2;
  if (s.indexOf('rabu') === 0 || s === '3') return 3;
  if (s.indexOf('kamis') === 0 || s === '4') return 4;
  if (s.indexOf('jum') === 0 || s === '5') return 5;
  if (s.indexOf('sabtu') === 0 || s === '6') return 6;
  return 0;
}

function buildSlotsFromWakaBell_(wb) {
  if (!wb || typeof wb !== 'object') return null;
  var startMin = t2m_(String(wb.startHm || '07:00').replace('.', ':'));
  if (startMin === null) startMin = 420;
  var jpMin = Math.min(60, Math.max(20, Number(wb.jpMinutes) || 40));
  var total = Math.min(14, Math.max(3, Number(wb.totalPeriods) || 8));
  var b1a = Number(wb.break1After) || 0, b1m = Number(wb.break1Min) || 0;
  var b2a = Number(wb.break2After) || 0, b2m = Number(wb.break2Min) || 0;
  var cur = startMin;
  if (wb.includeCeremony) cur += 30;
  var out = [];
  for (var p = 1; p <= total; p++) {
    var endP = cur + jpMin;
    out.push({ type: 'JP', start: m2t_(cur), end: m2t_(endP), label: '' });
    cur = endP;
    if (b1m > 0 && p === b1a && p < total) {
      var e1 = cur + Math.min(45, Math.max(5, b1m));
      out.push({ type: 'ISTIRAHAT', start: m2t_(cur), end: m2t_(e1), label: 'Istirahat 1' });
      cur = e1;
    }
    if (b2m > 0 && p === b2a && b2a !== b1a && p < total) {
      var e2 = cur + Math.min(45, Math.max(5, b2m));
      out.push({ type: 'ISTIRAHAT', start: m2t_(cur), end: m2t_(e2), label: 'Istirahat 2' });
      cur = e2;
    }
  }
  return out;
}

function syncSimMasterToNative_(parsedSnap, ctx) {
  var src = (parsedSnap && parsedSnap.data) ? parsedSnap.data : parsedSnap;
  if (!src || typeof src !== 'object') return { synced: false };
  var sch = src.school || {};
  var actPer = (src.activePeriod && src.activePeriod.academicYear) ? src.activePeriod : { academicYear: sch.academicYear, semester: sch.semester };
  var ay = normYear_(actPer.academicYear || sch.academicYear || schoolPeriod_().academic_year) || '2026/2027';
  var sem = normSem_(actPer.semester || sch.semester || schoolPeriod_().semester) || 'Ganjil';

  // 1) Profil Sekolah & Sinkron Periode Akademik (academic_periods)
  try { ensurePeriodTable_(); } catch (ePerTbl) {}
  ['classes', 'students', 'schedule_entries'].forEach(function (tn) {
    try { if (ss_().getSheetByName(tn)) ensureCol_(tn, 'academic_year'); } catch (eCol1) {}
  });
  try { if (ss_().getSheetByName('schedule_entries')) ensureCol_('schedule_entries', 'semester'); } catch (eCol2) {}
  var oldPer = schoolPeriod_();
  if (sch.schoolName || sch.npsn || sch.principalName || actPer.academicYear) {
    var curProf = dbAll_('school_profiles')[0];
    var profPatch = {};
    if (sch.schoolName) profPatch.school_name = String(sch.schoolName);
    if (sch.npsn !== undefined) profPatch.npsn = String(sch.npsn || '');
    if (sch.address !== undefined) profPatch.address = String(sch.address || '');
    if (sch.principalName !== undefined) profPatch.headmaster_name = String(sch.principalName || '');
    if (sch.principalNip !== undefined) profPatch.headmaster_nip = String(sch.principalNip || '');
    if (sch.schoolCity !== undefined) profPatch.city = String(sch.schoolCity || '');
    profPatch.academic_year = ay;
    profPatch.semester = sem;
    if (curProf) dbUpdate_('school_profiles', curProf.id, profPatch);
    else dbInsert_('school_profiles', profPatch);
  }
  if (!samePeriod_(oldPer.academic_year, oldPer.semester, ay, sem)) {
    dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, oldPer.academic_year, oldPer.semester); })
      .forEach(function (r) { dbUpdate_('academic_periods', r.id, { is_active: false, closed_at: r.closed_at || now_() }); });
  }
  var exAp = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, ay, sem); })[0];
  if (exAp) {
    if (!exAp.is_active) dbUpdate_('academic_periods', exAp.id, { is_active: true, closed_at: '' });
  } else {
    dbInsert_('academic_periods', { academic_year: ay, semester: sem, is_active: true, opened_at: now_(), closed_at: '', note: 'Sinkron SIM Sekolah Pro' });
  }
  if (src.periodVault && typeof src.periodVault === 'object') {
    Object.keys(src.periodVault).forEach(function (pk) {
      var pv = src.periodVault[pk] || {};
      var pAy = normYear_(pv.academicYear || pk.split('|')[0]);
      var pSem = normSem_(pv.semester || pk.split('|')[1]);
      if (!pAy || !pSem || samePeriod_(pAy, pSem, ay, sem)) return;
      var hasRow = dbWhere_('academic_periods', function (r) { return samePeriod_(r.academic_year, r.semester, pAy, pSem); })[0];
      if (!hasRow) {
        dbInsert_('academic_periods', { academic_year: pAy, semester: pSem, is_active: false, opened_at: pv.updatedAt || now_(), closed_at: pv.archiveDate || now_(), note: pv.archiveCode ? ('Arsip ' + pv.archiveCode) : 'Periode Tersimpan' });
      }
    });
  }

  // 2) Kelas
  ensureClassHomeroomCol_();
  var classNamesSet = {};
  var wakaClasses = (src.wakaBell && Array.isArray(src.wakaBell.classesList)) ? src.wakaBell.classesList : [];
  wakaClasses.forEach(function (nm) { if (String(nm || '').trim()) classNamesSet[String(nm).trim()] = true; });
  (src.students || []).forEach(function (st) { if (st && String(st.className || '').trim()) classNamesSet[String(st.className).trim()] = true; });
  (src.wakaSchedule || []).forEach(function (wk) { if (wk && String(wk.className || '').trim()) classNamesSet[String(wk.className).trim()] = true; });
  var curClasses = classesInYear_(ay);
  var clsByNorm = {};
  curClasses.forEach(function (c) { clsByNorm[normClassKey_(c.name)] = c; });
  var newClasses = [];
  Object.keys(classNamesSet).forEach(function (nm) {
    var k = normClassKey_(nm);
    if (!k || clsByNorm[k]) return;
    var gr = gradeFromName_(nm);
    var obj = {
      id: uid_(),
      name: nm,
      grade_level: gr,
      phase: phaseForGrade_(gr),
      academic_year: ay,
      homeroom_teacher: '',
      homeroom_nip: '',
      homeroom_teacher_id: ''
    };
    newClasses.push(obj);
    clsByNorm[k] = obj;
  });
  if (newClasses.length) dbInsertMany_('classes', newClasses);

  // 3) Siswa
  ensureCol_('students', 'academic_year');
  var curStudents = studentsInYear_(ay);
  var byId = {}, byNis = {}, byNameCls = {};
  curStudents.forEach(function (s) {
    if (s.id) byId[String(s.id)] = s;
    var n = String(s.nis || '').trim();
    if (n) byNis[n] = s;
    byNameCls[String(s.name || '').trim().toLowerCase() + '|' + String(s.class_id || '')] = s;
  });
  var stuAdded = 0, stuUpdated = 0, toInsert = [];
  (src.students || []).forEach(function (st) {
    if (!st || !String(st.name || '').trim()) return;
    var clsObj = clsByNorm[normClassKey_(st.className || '')];
    var cid = clsObj ? clsObj.id : '';
    if (!cid) return;
    var nis = String(st.nis || '').trim();
    var nameClean = String(st.name).trim();
    var matched = (st.id && byId[String(st.id)]) || (nis && byNis[nis]) || byNameCls[nameClean.toLowerCase() + '|' + cid];
    var gender = /^p/i.test(String(st.gender || '')) ? 'P' : 'L';
    if (matched) {
      var patch = {};
      if (matched.name !== nameClean) patch.name = nameClean;
      if (nis && String(matched.nis || '') !== nis) patch.nis = nis;
      if (st.nisn && String(matched.nisn || '') !== String(st.nisn)) patch.nisn = String(st.nisn);
      if (matched.class_id !== cid) patch.class_id = cid;
      if (matched.gender !== gender) patch.gender = gender;
      if (st.parentPhone && String(matched.parent_phone || '') !== String(st.parentPhone)) patch.parent_phone = String(st.parentPhone);
      if (Object.keys(patch).length) { dbUpdate_('students', matched.id, patch); stuUpdated++; }
    } else {
      var creds = genCred_({ nis: nis, nisn: st.nisn, academic_year: ay });
      toInsert.push({
        id: String(st.id || uid_()),
        user_id: '',
        class_id: cid,
        academic_year: ay,
        nis: nis,
        nisn: String(st.nisn || ''),
        name: nameClean,
        gender: gender,
        parent_phone: String(st.parentPhone || ''),
        exam_username: creds.u,
        exam_password: creds.p,
        is_blocked: false,
        created_at: now_()
      });
      stuAdded++;
    }
  });
  if (toInsert.length) dbInsertMany_('students', toInsert);

  // 4) Jadwal Pelajaran Waka -> schedule_slots, subjects & schedule_entries (26. SmartEdu One)
  var schedSynced = 0;
  if (src.wakaBell && typeof src.wakaBell === 'object' && ss_().getSheetByName('schedule_slots')) {
    try {
      var builtSlots = buildSlotsFromWakaBell_(src.wakaBell);
      if (builtSlots && builtSlots.length) {
        var normSlotRows = normSlots_(builtSlots);
        dbDeleteWhere_('schedule_slots', function () { return true; });
        dbInsertMany_('schedule_slots', normSlotRows);
      }
    } catch (eBell) {}
  }
  if (Array.isArray(src.wakaSchedule) && src.wakaSchedule.length && ss_().getSheetByName('schedule_entries') && ss_().getSheetByName('subjects') && ss_().getSheetByName('users')) {
    try {
      var allUsers = dbAll_('users').filter(function (u) { return u.is_active !== false && u.role !== 'SISWA'; });
      var uByNip = {}, uByExact = {}, uByNorm = {};
      allUsers.forEach(function (u) {
        var nNip = normNip_(u.nip);
        if (nNip && nNip !== '-') uByNip[nNip] = u;
        var ex = String(u.name || '').trim().toLowerCase();
        if (ex) uByExact[ex] = u;
        var nk = normSimTeacherKey_(u.name);
        if (nk && !uByNorm[nk]) uByNorm[nk] = u;
      });
      var allSubjects = dbAll_('subjects');
      var subByKey = {}, newSubjects = [];
      allSubjects.forEach(function (sb) {
        if (sb && sb.name) subByKey[String(sb.name).trim().toLowerCase()] = sb;
      });
      src.wakaSchedule.forEach(function (wk) {
        var sName = String((wk && wk.subject) || '').trim();
        var sLow = sName.toLowerCase();
        if (!sName || subByKey[sLow]) return;
        var sCode = sName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) || ('MP' + (newSubjects.length + 1));
        var newSub = { id: uid_(), name: sName, code: sCode };
        newSubjects.push(newSub);
        subByKey[sLow] = newSub;
      });
      if (newSubjects.length) dbInsertMany_('subjects', newSubjects);

      var maxSlotJp = scheduleSlots_().reduce(function (m, s) { return Math.max(m, s.jp_no || 0); }, 0) || 12;
      var newEntries = [], seenEntry = {};
      src.wakaSchedule.forEach(function (wk) {
        if (!wk || !wk.teacher || !wk.className || !wk.subject) return;
        var dNum = wakaDayNameToNum_(wk.day);
        if (!dNum) return;
        var clsMatch = clsByNorm[normClassKey_(wk.className)];
        var subMatch = subByKey[String(wk.subject).trim().toLowerCase()];
        var tNip = normNip_(wk.teacherNip);
        var uMatch = (tNip && tNip !== '-' && uByNip[tNip]) ||
          uByExact[String(wk.teacher).trim().toLowerCase()] ||
          uByNorm[normSimTeacherKey_(wk.teacher)];
        if (!clsMatch || !subMatch || !uMatch) return;
        var pStart = Math.max(1, Number(wk.period) || 1);
        var jpLen = Math.min(6, Math.max(1, Number(wk.jp) || 1));
        for (var k = 0; k < jpLen; k++) {
          var jn = pStart + k;
          if (jn > maxSlotJp) continue;
          var tk = dNum + '|' + jn + '|T|' + uMatch.id;
          var ck = dNum + '|' + jn + '|C|' + clsMatch.id;
          if (seenEntry[tk] || seenEntry[ck]) continue;
          seenEntry[tk] = 1; seenEntry[ck] = 1;
          newEntries.push({
            id: uid_(),
            academic_year: ay,
            semester: sem,
            teacher_id: uMatch.id,
            class_id: clsMatch.id,
            subject_id: subMatch.id,
            day: dNum,
            jp_no: jn,
            created_by: (ctx && ctx.uid) || 'sync',
            created_at: now_()
          });
        }
      });
      if (newEntries.length) {
        dbDeleteWhere_('schedule_entries', function (e) { return samePeriod_(e.academic_year, e.semester, ay, sem); });
        dbInsertMany_('schedule_entries', newEntries);
        schedSynced = newEntries.length;
      }
    } catch (eSched) {}
  }

  delete MEMO_.__periods; delete MEMO_.__schPer;
  log_(ctx, 'SIM_MASTER_TO_SHEETS', 'kelas +' + newClasses.length + ', siswa +' + stuAdded + '/upd ' + stuUpdated + ', jadwal ' + schedSynced + ' slot');
  return { synced: true, classesAdded: newClasses.length, studentsAdded: stuAdded, studentsUpdated: stuUpdated, scheduleEntriesSynced: schedSynced };
}

function simSyncMasterSheets_(p, ctx) {
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var snap = p && (p.snapshot || p.snapshotJson);
  if (typeof snap === 'string') {
    try { snap = JSON.parse(snap); } catch (e) { snap = null; }
  }
  if (!snap) {
    var rec = simSnapshotGet_({ scope: scope }, ctx, null);
    if (rec && rec.exists && rec.snapshotJson) {
      snap = JSON.parse(rec.snapshotJson);
    }
  }
  if (!snap) throw new Error('Snapshot SimStore belum tersedia untuk diselaraskan ke Sheets.');
  return withLock_(function () {
    return syncSimMasterToNative_(snap, ctx);
  });
}

/** Cek revisi snapshot secara ringan tanpa mengunduh JSON penuh. */
function simSyncStatus_(p, ctx, token) {
  verifySimSyncAccess_(p, ctx, token);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var snapRev = getSimSnapshotRev_(scope);
  var nativeRev = getNativeMasterRev_();
  var mergedNativeRev = getMergedNativeRev_();
  var nativeDelta = nativeRev > mergedNativeRev ? (nativeRev - mergedNativeRev) : 0;
  var sh = ss_().getSheetByName('SimProSnapshots');
  if (!sh || sh.getLastRow() < 2) {
    var hasNativeSeed = dbAll_('students').length > 0 || Boolean((dbAll_('school_profiles')[0] || {}).school_name);
    var initRev = (snapRev + nativeDelta) || (hasNativeSeed ? 1 : 0);
    return {
      exists: hasNativeSeed,
      scope: scope,
      rev: initRev,
      nativeMasterRev: nativeRev,
      updated_at: hasNativeSeed ? now_() : '',
      updated_by: hasNativeSeed ? 'Google Sheets SmartEdu' : '',
      meta: null
    };
  }
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
  var headRow = null;
  var chunks = 0;
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    if (String(r[0] || '') !== '' && String(r[1] || '') === scope) {
      chunks++;
      if (!headRow || Number(r[2] || 0) < Number(headRow[2] || 0)) headRow = r;
    }
  }
  if (!headRow) {
    var hasNativeOnly = dbAll_('students').length > 0 || Boolean((dbAll_('school_profiles')[0] || {}).school_name);
    return {
      exists: hasNativeOnly,
      scope: scope,
      rev: (snapRev + nativeDelta) || (hasNativeOnly ? 1 : 0),
      nativeMasterRev: nativeRev,
      updated_at: hasNativeOnly ? now_() : '',
      updated_by: hasNativeOnly ? 'Google Sheets SmartEdu' : '',
      meta: null
    };
  }
  var metaObj = null;
  try { metaObj = headRow[6] ? JSON.parse(String(headRow[6])) : null; } catch (e) {}
  var effectiveRev = (snapRev || (metaObj && Number(metaObj.rev)) || 1) + nativeDelta;
  return {
    exists: true,
    scope: scope,
    rev: effectiveRev,
    nativeMasterRev: nativeRev,
    chunks: chunks,
    updated_at: String(headRow[4] || ''),
    updated_by: String(headRow[5] || ''),
    meta: metaObj
  };
}

/** Menyimpan snapshot penuh SimStore JSON + logo + modul kustom secara terpecah agar aman batas 50rb karakter Sheets. */
var SIM_ADMIN_MASTER_KEYS_ = [
  'accentTheme', 'kktpThreshold', 'weights', 'staff', 'students',
  'wakaBell', 'wakaSchedule', 'wakaLoads', 'wakaUnavailabilities',
  'substitutes', 'wakaConfig', 'letterSettings', 'announcements',
  'archives', 'effectiveWeeks', 'authorityPolicy', 'kepsekApprovals',
  'yearVault', 'periodVault', 'periodOrder', 'activePeriod', 'archivePolicy',
  'alumni', 'bellConfig'
];
var SIM_GURU_OP_KEYS_ = [
  'documents', 'attendance', 'staffAttendance', 'leaveRequests', 'habits',
  'formativeSessions', 'grades', 'ljkSessions', 'bkPoints',
  'anecdotes', 'journals', 'questions'
];
var SIM_TAS_OP_KEYS_ = [
  'staffAttendance', 'dispositions', 'outgoingLetters', 'financeEntries', 'sarpras'
];

function mergeSnapRowsByIdGas_(baseArr, incomingArr) {
  var out = [];
  var seen = {};
  (Array.isArray(baseArr) ? baseArr : []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var k = String(it.id || '');
    if (k) seen[k] = out.length;
    out.push(it);
  });
  (Array.isArray(incomingArr) ? incomingArr : []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var k = String(it.id || '');
    if (k && seen[k] !== undefined) {
      var cur = out[seen[k]];
      var cTs = String((cur && (cur.updatedAt || cur.createdAt || cur.date)) || '');
      var nTs = String(it.updatedAt || it.createdAt || it.date || '');
      if (!cTs || (nTs && nTs >= cTs)) out[seen[k]] = it;
    } else {
      if (k) seen[k] = out.length;
      out.push(it);
    }
  });
  return out;
}

function syncPresensiGtkSheet_(snap) {
  var data = (snap && snap.data) ? snap.data : snap;
  var rows = (data && Array.isArray(data.staffAttendance)) ? data.staffAttendance : [];
  if (!rows.length) return 0;
  var cols = ['id', 'date', 'staffId', 'name', 'nip', 'role', 'method', 'status', 'checkInTime', 'checkOutTime', 'note'];
  var sh = ensureSheet_(ss_(), 'PresensiGTK', cols);
  var out = rows.slice(0, 5000).map(function (r) {
    return [
      String(r.id || ''), String(r.date || ''), String(r.staffId || ''),
      String(r.name || ''), String(r.nip || ''), String(r.role || ''),
      String(r.method || ''), String(r.status || 'HADIR'),
      String(r.checkInTime || ''), String(r.checkOutTime || ''), String(r.note || '')
    ];
  });
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, cols.length).clearContent();
  }
  if (out.length) {
    sh.getRange(2, 1, out.length, cols.length).setNumberFormat('@').setValues(out);
  }
  SpreadsheetApp.flush();
  return out.length;
}

function simSnapshotSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var rawJson = typeof p.snapshotJson === 'string'
    ? p.snapshotJson
    : (p && p.snapshot !== undefined ? JSON.stringify(p.snapshot) : '');
  if (!rawJson) throw new Error('Data snapshot SIM Sekolah Pro kosong.');
  var parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch (e) {
    throw new Error('Format JSON snapshot tidak valid.');
  }
  if (!parsed || typeof parsed !== 'object' || (!parsed.data && !parsed.state && !parsed.school)) {
    throw new Error('Struktur snapshot SIM Sekolah Pro tidak dikenali.');
  }
  var metaObj = (p && p.meta && typeof p.meta === 'object') ? Object.assign({}, p.meta) : {};
  var stamp = now_();
  var by = String((ctx && ctx.name) || 'GTK') + ' (' + String((ctx && ctx.role) || 'GURU') + ')';
  var syncKey = ensureSimSyncKey_();

  return withLock_(function () {
    delete MEMO_.settings;
    var nextRev = getSimSnapshotRev_(scope) + 1;
    metaObj.rev = nextRev;
    metaObj.publisherRole = String((ctx && ctx.role) || 'GURU');
    metaObj.publisherName = String((ctx && ctx.name) || 'GTK');

    var sh = ensureSheet_(ss_(), 'SimProSnapshots', SIM_SNAPSHOT_COLS_);
    var keepRows = [];
    var existingScopeRows = [];
    if (sh.getLastRow() > 1) {
      var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
      vals.forEach(function (r) {
        if (!r[0]) return;
        if (String(r[1] || '') !== scope) {
          keepRows.push(r.slice(0, SIM_SNAPSHOT_COLS_.length));
        } else {
          existingScopeRows.push(r);
        }
      });
    }

    var existingSnap = null;
    if (existingScopeRows.length) {
      existingScopeRows.sort(function (a, b) { return Number(a[2] || 0) - Number(b[2] || 0); });
      try {
        var existingRaw = existingScopeRows.map(function (r) { return String(r[3] || ''); }).join('');
        existingSnap = existingRaw ? JSON.parse(existingRaw) : null;
      } catch (e) { existingSnap = null; }
    }

    var finalSnap = parsed;
    if (!isAdmin_(ctx)) {
      if (!existingSnap || (!existingSnap.data && !existingSnap.school)) {
        throw new Error('Data inti sekolah belum dipublikasikan oleh Admin. Hubungi Admin untuk Kirim Update terlebih dahulu.');
      }
      var baseData = Object.assign({}, existingSnap.data || existingSnap);
      var incData = Object.assign({}, parsed.data || parsed);
      // Pertahankan seluruh data inti milik Admin (Identitas sekolah, Siswa, GTK/Guru, TAS, Jadwal, Bobot, Kebijakan)
      var roleOps = ctx.role === 'TAS' ? SIM_TAS_OP_KEYS_ : SIM_GURU_OP_KEYS_;
      roleOps.forEach(function (k) {
        if (incData[k] !== undefined) {
          baseData[k] = mergeSnapRowsByIdGas_(baseData[k], incData[k]);
        }
      });
      if (ctx.role === 'TAS' && incData.outgoingMailSeq !== undefined) {
        baseData.outgoingMailSeq = Math.max(Number(baseData.outgoingMailSeq || 1), Number(incData.outgoingMailSeq || 1));
      }
      var nextAgendas = ctx.role === 'TAS' && Array.isArray(parsed.agendas)
        ? mergeSnapRowsByIdGas_(existingSnap.agendas, parsed.agendas)
        : (existingSnap.agendas || []);
      // Jaga agar periodVault / yearVault milik Admin juga tetap menyimpan pembaruan operasional guru periode aktif
      var basePv = (baseData.periodVault && typeof baseData.periodVault === 'object') ? baseData.periodVault : {};
      var curActPer = baseData.activePeriod || baseData.school || { academicYear: '2026/2027', semester: 'Ganjil' };
      var pKeyAct = normYear_(curActPer.academicYear || '2026/2027') + '|' + normSem_(curActPer.semester || 'Ganjil');
      if (basePv[pKeyAct] && basePv[pKeyAct].data && typeof basePv[pKeyAct].data === 'object') {
        roleOps.forEach(function (k) {
          if (baseData[k] !== undefined) basePv[pKeyAct].data[k] = baseData[k];
        });
        basePv[pKeyAct].updatedAt = stamp;
        baseData.periodVault = basePv;
      }
      var baseSyncPol = Object.assign({}, existingSnap.syncPolicy || {}, {
        masterLockedForNonAdmin: true,
        lastOpRole: ctx.role,
        lastOpName: String((ctx && ctx.name) || 'GTK')
      });
      finalSnap = Object.assign({}, existingSnap, {
        savedAt: stamp,
        rev: nextRev,
        data: baseData,
        agendas: nextAgendas,
        syncPolicy: baseSyncPol
      });
      metaObj = Object.assign({}, existingSnap.summary || metaObj, {
        rev: nextRev,
        publisherRole: baseSyncPol.publisherRole || 'ADMIN',
        publisherName: baseSyncPol.publisherName || 'Admin',
        lastOpRole: ctx.role,
        lastOpName: String((ctx && ctx.name) || 'GTK'),
        students: (baseData.students || []).length,
        staff: (baseData.staff || []).length,
        grades: (baseData.grades || []).length,
        documents: (baseData.documents || []).length
      });
    } else {
      finalSnap.rev = nextRev;
    }

    var finalJson = JSON.stringify(finalSnap);
    setSetting_('sim_snap_rev_' + scope, nextRev);
    var metaStr = clip_(JSON.stringify(metaObj));
    var chunks = [];
    for (var i = 0; i < finalJson.length; i += SIM_CHUNK_SIZE_) {
      var idx = Math.floor(i / SIM_CHUNK_SIZE_);
      chunks.push([
        uid_(),
        scope,
        String(idx),
        finalJson.substr(i, SIM_CHUNK_SIZE_),
        stamp,
        by,
        idx === 0 ? metaStr : ''
      ]);
    }
    var allOut = keepRows.concat(chunks);
    if (sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).clearContent();
    }
    if (allOut.length) {
      if (allOut.length + 1 > sh.getMaxRows()) {
        sh.insertRowsAfter(sh.getMaxRows(), allOut.length + 1 - sh.getMaxRows() + 50);
      }
      var rng = sh.getRange(2, 1, allOut.length, SIM_SNAPSHOT_COLS_.length);
      rng.setNumberFormat('@');
      rng.setValues(allOut);
    }
    var nativeRes = null;
    if (p && p.syncNative && isAdmin_(ctx)) {
      try { nativeRes = syncSimMasterToNative_(finalSnap, ctx); } catch (e) {}
    }
    try { syncPresensiGtkSheet_(finalSnap); } catch (e) {}
    setSetting_('sim_snap_native_merged_rev', getNativeMasterRev_());
    log_(ctx, 'SIM_SNAPSHOT_SYNC', scope + ' rev#' + nextRev + ' (' + chunks.length + ' chunk, ' + finalJson.length + 'B)');
    return {
      ok: true,
      scope: scope,
      rev: nextRev,
      syncKey: isAdmin_(ctx) ? syncKey : undefined,
      chunks: chunks.length,
      bytes: finalJson.length,
      updated_at: stamp,
      updated_by: by,
      meta: metaObj,
      nativeSync: nativeRes
    };
  });
}

/** Mengambil dan menggabungkan snapshot SIM Sekolah Pro terbaru dari Google Sheets. */
function simSnapshotGet_(p, ctx, token) {
  verifySimSyncAccess_(p, ctx, token);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var snapRev = getSimSnapshotRev_(scope);
  var nativeRev = getNativeMasterRev_();
  var mergedNativeRev = getMergedNativeRev_();
  var nativeDelta = nativeRev > mergedNativeRev ? (nativeRev - mergedNativeRev) : 0;
  var sh = ss_().getSheetByName('SimProSnapshots');
  var rows = [];
  if (sh && sh.getLastRow() >= 2) {
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
    rows = vals.filter(function (r) {
      return String(r[0] || '') !== '' && String(r[1] || '') === scope;
    }).sort(function (a, b) {
      return Number(a[2] || 0) - Number(b[2] || 0);
    });
  }
  var includeNative = nativeDelta > 0 || !rows.length;
  var nativeOverlay = includeNative ? buildNativeMasterOverlay_() : null;
  if (!rows.length) {
    var hasNativeData = nativeOverlay && ((nativeOverlay.students && nativeOverlay.students.length > 0) || Boolean(nativeOverlay.school && nativeOverlay.school.schoolName));
    if (!hasNativeData) {
      return { exists: false, scope: scope, rev: snapRev, snapshotJson: '', updated_at: '', updated_by: '', meta: null };
    }
    var synthSnap = {
      format: 'SIM_SEKOLAH_PRO_CLOUD_V2',
      savedAt: now_(),
      rev: snapRev + nativeDelta || 1,
      data: {
        school: nativeOverlay.school,
        wakaBell: { classesList: nativeOverlay.classesList },
        students: nativeOverlay.students
      },
      summary: {
        schoolName: nativeOverlay.school.schoolName || 'Multi-Sekolah',
        students: nativeOverlay.students.length
      }
    };
    return {
      exists: true,
      scope: scope,
      rev: synthSnap.rev,
      nativeMasterRev: nativeRev,
      nativeMaster: nativeOverlay,
      snapshotJson: JSON.stringify(synthSnap),
      chunks: 0,
      updated_at: synthSnap.savedAt,
      updated_by: 'Google Sheets SmartEdu',
      meta: synthSnap.summary
    };
  }
  var jsonStr = rows.map(function (r) { return String(r[3] || ''); }).join('');
  var metaObj = null;
  try { metaObj = rows[0][6] ? JSON.parse(String(rows[0][6])) : null; } catch (e) {}
  var effectiveRev = (snapRev || (metaObj && Number(metaObj.rev)) || 1) + nativeDelta;
  return {
    exists: Boolean(jsonStr),
    scope: scope,
    rev: effectiveRev,
    nativeMasterRev: nativeRev,
    nativeMaster: nativeOverlay,
    snapshotJson: jsonStr,
    chunks: rows.length,
    updated_at: String(rows[0][4] || ''),
    updated_by: String(rows[0][5] || ''),
    meta: metaObj
  };
}

function normSimPhoneWa_(raw) {
  var d = String(raw || '').trim().replace(/[^0-9+]/g, '').replace(/^\+/, '');
  if (!d) return '';
  if (d.indexOf('0062') === 0) d = d.slice(2);
  if (d.indexOf('620') === 0) d = '62' + d.slice(3);
  else if (d.indexOf('08') === 0) d = '62' + d.slice(1);
  else if (d.indexOf('8') === 0 && d.length >= 9) d = '62' + d;
  if (!/^628\d{8,13}$/.test(d)) return '';
  return '+' + d;
}

/** Mengizinkan Guru & Siswa/Ortu memutakhirkan No. WA aktif & status wajah miliknya tanpa membuka izin ubah data inti sekolah. */
function simUpdateContactProfile_(p, ctx, token) {
  verifySimSyncAccess_(p, ctx, token);
  var scope = String((p && p.scope) || 'simpro_default').trim() || 'simpro_default';
  var contact = (p && p.contact && typeof p.contact === 'object') ? p.contact : null;
  if (!contact || !contact.type) throw new Error('Data pembaruan kontak tidak lengkap.');
  var cType = String(contact.type).trim().toLowerCase();
  if (cType !== 'student' && cType !== 'teacher') throw new Error('Tipe kontak tidak dikenali.');

  var cleanWa = normSimPhoneWa_(contact.parentPhone || contact.phone || '');
  if (!cleanWa) throw new Error('Nomor WhatsApp aktif harus berupa 10–15 digit angka valid (diawali 08 atau 62).');

  return withLock_(function () {
    delete MEMO_.settings;
    var sh = ss_().getSheetByName('SimProSnapshots');
    if (!sh || sh.getLastRow() < 2) throw new Error('Snapshot sekolah belum tersedia di server.');
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).getValues();
    var keepRows = [], scopeRows = [];
    vals.forEach(function (r) {
      if (!r[0]) return;
      if (String(r[1] || '') === scope) scopeRows.push(r);
      else keepRows.push(r.slice(0, SIM_SNAPSHOT_COLS_.length));
    });
    if (!scopeRows.length) throw new Error('Snapshot scope sekolah tidak ditemukan.');
    scopeRows.sort(function (a, b) { return Number(a[2] || 0) - Number(b[2] || 0); });
    var rawSnap = scopeRows.map(function (r) { return String(r[3] || ''); }).join('');
    var parsed = rawSnap ? JSON.parse(rawSnap) : null;
    if (!parsed || typeof parsed !== 'object') throw new Error('Format snapshot server rusak.');

    var baseData = Object.assign({}, parsed.data || parsed);
    var stamp = now_();
    var updated = false;
    var actorLabel = 'Kontak Terverifikasi';

    if (cType === 'student') {
      var sid = String(contact.studentId || '').trim();
      var nis = String(contact.nis || '').trim();
      var nisn = String(contact.nisn || '').trim();
      var dobClean = String(contact.birthDate || '').trim();
      var patchStu = function (list) {
        if (!Array.isArray(list)) return list;
        return list.map(function (st) {
          if (!st) return st;
          var match = (sid && String(st.id || '') === sid) ||
            (nis && String(st.nis || '').trim() === nis) ||
            (nisn && String(st.nisn || '').trim() === nisn);
          if (!match) return st;
          if (!ctx && st.birthDate && (!dobClean || String(st.birthDate).trim() !== dobClean)) {
            return st;
          }
          updated = true;
          actorLabel = 'Ortu/Siswa: ' + String(st.name || nis);
          return Object.assign({}, st, {
            parentPhone: cleanWa,
            parentPhoneUpdatedAt: contact.parentPhoneUpdatedAt || stamp.slice(0, 10),
            faceEnrolled: Boolean(st.faceEnrolled || contact.faceEnrolled),
            faceEnrolledAt: contact.faceEnrolledAt || st.faceEnrolledAt || '',
            faceTemplateHash: contact.faceTemplateHash || st.faceTemplateHash || '',
            faceDescriptor: Array.isArray(contact.faceDescriptor) ? contact.faceDescriptor : (Array.isArray(st.faceDescriptor) ? st.faceDescriptor : null),
            faceDescriptors: Array.isArray(contact.faceDescriptors) ? contact.faceDescriptors.slice(0, 2) : (Array.isArray(st.faceDescriptors) ? st.faceDescriptors.slice(0, 2) : []),
            faceThumb: (typeof contact.faceThumb === 'string' && contact.faceThumb.indexOf('data:image/') === 0) ? contact.faceThumb : (st.faceThumb || ''),
            faceEngine: contact.faceEngine || st.faceEngine || ''
          });
        });
      };
      baseData.students = patchStu(baseData.students);
      if (baseData.yearVault && typeof baseData.yearVault === 'object') {
        Object.keys(baseData.yearVault).forEach(function (ay) {
          if (baseData.yearVault[ay] && Array.isArray(baseData.yearVault[ay].students)) {
            baseData.yearVault[ay].students = patchStu(baseData.yearVault[ay].students);
          }
        });
      }
      if (ss_().getSheetByName('students')) {
        try {
          var natStu = dbAll_('students').find(function (s) {
            return (sid && String(s.id || '') === sid) || (nis && String(s.nis || '').trim() === nis);
          });
          if (natStu) dbUpdate_('students', natStu.id, { parent_phone: cleanWa });
        } catch (eNat) {}
      }
    } else if (cType === 'teacher') {
      var tId = String(contact.staffId || '').trim();
      var tNip = String(contact.nip || '').trim();
      var tKey = normSimTeacherKey_(contact.name || '');
      if (Array.isArray(baseData.staff)) {
        baseData.staff = baseData.staff.map(function (m) {
          if (!m) return m;
          var matchT = (tId && String(m.id || '') === tId) ||
            (tNip && tNip !== '-' && String(m.nip || '').trim() === tNip) ||
            (tKey && normSimTeacherKey_(m.name || '') === tKey);
          if (!matchT) return m;
          updated = true;
          actorLabel = 'Guru: ' + String(m.name || contact.name || '-');
          return Object.assign({}, m, {
            phone: cleanWa,
            phoneUpdatedAt: contact.phoneUpdatedAt || stamp.slice(0, 10)
          });
        });
      }
    }

    if (!updated) throw new Error('Data target tidak ditemukan atau tidak cocok dengan Buku Induk / GTK.');

    var nextRev = getSimSnapshotRev_(scope) + 1;
    setSetting_('sim_snap_rev_' + scope, nextRev);
    var nextMeta = Object.assign({}, parsed.summary || {}, {
      rev: nextRev,
      lastOpRole: cType === 'student' ? 'SISWA_ORTU' : 'GURU',
      lastOpName: actorLabel
    });
    var nextSnap = Object.assign({}, parsed, {
      savedAt: stamp,
      rev: nextRev,
      data: baseData
    });
    var finalJson = JSON.stringify(nextSnap);
    var metaStr = clip_(JSON.stringify(nextMeta));
    var chunks = [];
    for (var i = 0; i < finalJson.length; i += SIM_CHUNK_SIZE_) {
      var idx = Math.floor(i / SIM_CHUNK_SIZE_);
      chunks.push([uid_(), scope, String(idx), finalJson.substr(i, SIM_CHUNK_SIZE_), stamp, actorLabel, idx === 0 ? metaStr : '']);
    }
    var allOut = keepRows.concat(chunks);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, SIM_SNAPSHOT_COLS_.length).clearContent();
    if (allOut.length) {
      if (allOut.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), allOut.length + 1 - sh.getMaxRows() + 50);
      var rng = sh.getRange(2, 1, allOut.length, SIM_SNAPSHOT_COLS_.length);
      rng.setNumberFormat('@');
      rng.setValues(allOut);
    }
    log_(ctx || { uid: actorLabel, name: actorLabel }, 'SIM_CONTACT_UPDATE', cType + ' -> ' + cleanWa);
    return { ok: true, rev: nextRev, updated: true, phone: cleanWa };
  });
}

/* ------------------------------------------------------------------ */
/*  21. PERSURATAN RESMI NASIONAL & E-DISPOSISI (26. SMARTEDU ONE)    */
/* ------------------------------------------------------------------ */
var SURAT_COLS_ = ['id', 'seq', 'mailNumber', 'classCode', 'templateId', 'sifat', 'lampiran', 'dateIso', 'recipient', 'subject', 'payloadJson', 'createdBy', 'createdAt', 'updatedAt'];
var COL_SURAT_ = { ID: 0, SEQ: 1, MAIL_NO: 2, CLASS_CODE: 3, TPL_ID: 4, SIFAT: 5, LAMPIRAN: 6, DATE_ISO: 7, RECIPIENT: 8, SUBJECT: 9, PAYLOAD: 10, CREATED_BY: 11, CREATED_AT: 12, UPDATED_AT: 13 };
var DISP_COLS_ = ['id', 'agendaNo', 'mailNumber', 'letterDate', 'receivedDate', 'classCode', 'urgency', 'sender', 'subject', 'target', 'instructionsJson', 'note', 'status', 'createdBy', 'updatedAt'];
var COL_DISP_ = { ID: 0, AGENDA_NO: 1, MAIL_NO: 2, LETTER_DATE: 3, RECV_DATE: 4, CLASS_CODE: 5, URGENCY: 6, SENDER: 7, SUBJECT: 8, TARGET: 9, INSTR_JSON: 10, NOTE: 11, STATUS: 12, CREATED_BY: 13, UPDATED_AT: 14 };

function nowJakarta_() {
  return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HH:mm:ss');
}

function readSheetDisplayRows_(sheetName, cols) {
  var sh = ensureSheet_(ss_(), sheetName, cols);
  var lastRow = sh.getLastRow();
  if (lastRow <= 1) return { sh: sh, rows: [] };
  var vals = sh.getRange(2, 1, lastRow - 1, cols.length).getDisplayValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === '') continue;
    out.push({ rIdx: i + 2, row: vals[i] });
  }
  return { sh: sh, rows: out };
}

function parseSuratRow_(r) {
  var rec = {};
  try { rec = r[COL_SURAT_.PAYLOAD] ? JSON.parse(String(r[COL_SURAT_.PAYLOAD])) : {}; } catch (e) { rec = {}; }
  rec.id = String(r[COL_SURAT_.ID] || '');
  rec.seq = Number(r[COL_SURAT_.SEQ]) || 1;
  rec.mailNumber = String(r[COL_SURAT_.MAIL_NO] || rec.mailNumber || '');
  rec.classCode = String(r[COL_SURAT_.CLASS_CODE] || rec.classCode || '');
  rec.tplId = String(r[COL_SURAT_.TPL_ID] || rec.tplId || 'undangan');
  rec.templateId = rec.tplId;
  rec.sifat = String(r[COL_SURAT_.SIFAT] || rec.sifat || 'Biasa');
  rec.lampiran = String(r[COL_SURAT_.LAMPIRAN] || rec.lampiran || '-');
  rec.dateIso = String(r[COL_SURAT_.DATE_ISO] || rec.dateIso || today_());
  rec.recipient = String(r[COL_SURAT_.RECIPIENT] || rec.recipient || '');
  rec.subject = String(r[COL_SURAT_.SUBJECT] || rec.subject || '');
  rec.createdBy = String(r[COL_SURAT_.CREATED_BY] || '');
  rec.createdAt = String(r[COL_SURAT_.CREATED_AT] || '');
  rec.updatedAt = String(r[COL_SURAT_.UPDATED_AT] || '');
  return rec;
}

function parseDispRow_(r) {
  var instrs = [];
  try { instrs = r[COL_DISP_.INSTR_JSON] ? JSON.parse(String(r[COL_DISP_.INSTR_JSON])) : []; } catch (e) { instrs = []; }
  return {
    id: String(r[COL_DISP_.ID] || ''),
    agendaNo: String(r[COL_DISP_.AGENDA_NO] || ''),
    mailNumber: String(r[COL_DISP_.MAIL_NO] || ''),
    letterDate: String(r[COL_DISP_.LETTER_DATE] || ''),
    receivedDate: String(r[COL_DISP_.RECV_DATE] || ''),
    classCode: String(r[COL_DISP_.CLASS_CODE] || ''),
    urgency: String(r[COL_DISP_.URGENCY] || 'Biasa'),
    sender: String(r[COL_DISP_.SENDER] || ''),
    subject: String(r[COL_DISP_.SUBJECT] || ''),
    target: String(r[COL_DISP_.TARGET] || ''),
    instructions: Array.isArray(instrs) ? instrs : [],
    note: String(r[COL_DISP_.NOTE] || ''),
    status: String(r[COL_DISP_.STATUS] || 'Baru'),
    createdBy: String(r[COL_DISP_.CREATED_BY] || ''),
    updatedAt: String(r[COL_DISP_.UPDATED_AT] || '')
  };
}

function mailList_(p, ctx) {
  var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
  var maxSeq = 0;
  var rows = res.rows.map(function (entry) {
    var obj = parseSuratRow_(entry.row);
    if (obj.seq > maxSeq) maxSeq = obj.seq;
    return obj;
  }).reverse();
  var cfg = null;
  try {
    var rawCfg = getSetting_('sim_letter_cfg', '');
    if (rawCfg) cfg = JSON.parse(rawCfg);
  } catch (e) { cfg = null; }
  return { rows: rows, seq: maxSeq + 1, settings: cfg };
}

function mailNextNumber_(p, ctx) {
  return withLock_(function () {
    var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
    var maxSeq = 0;
    res.rows.forEach(function (entry) {
      var n = Number(entry.row[COL_SURAT_.SEQ]) || 0;
      if (n > maxSeq) maxSeq = n;
    });
    return { seq: maxSeq + 1 };
  });
}

function mailConfigSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var cfg = (p && p.settings && typeof p.settings === 'object') ? p.settings : {};
  return withLock_(function () {
    setSetting_('sim_letter_cfg', JSON.stringify(cfg));
    SpreadsheetApp.flush();
    log_(ctx, 'SIMPAN_KOP_SURAT', String(cfg.numberPattern || ''));
    return { ok: true, settings: cfg };
  });
}

function mailSave_(p, ctx) {
  requireNotKepsek_(ctx);
  var item = (p && p.item && typeof p.item === 'object') ? Object.assign({}, p.item) : {};
  var subj = String(item.subject || '').trim();
  if (!subj) throw new Error('Perihal / Hal surat wajib diisi.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
    var maxSeq = 0, matchEntry = null;
    var targetId = String(item.id || '').trim();
    res.rows.forEach(function (entry) {
      var n = Number(entry.row[COL_SURAT_.SEQ]) || 0;
      if (n > maxSeq) maxSeq = n;
      if (targetId && String(entry.row[COL_SURAT_.ID]) === targetId) matchEntry = entry;
    });
    var id = targetId || ('ltr_' + uid_());
    var seq = Number(item.seq) > 0 ? Number(item.seq) : (matchEntry ? (Number(matchEntry.row[COL_SURAT_.SEQ]) || 1) : (maxSeq + 1));
    var stamp = nowJakarta_();
    item.id = id;
    item.seq = seq;
    item.updatedAt = stamp;
    if (!item.createdAt) item.createdAt = stamp;
    var rowOut = new Array(SURAT_COLS_.length);
    rowOut[COL_SURAT_.ID] = id;
    rowOut[COL_SURAT_.SEQ] = String(seq);
    rowOut[COL_SURAT_.MAIL_NO] = String(item.mailNumber || '-').trim();
    rowOut[COL_SURAT_.CLASS_CODE] = String(item.classCode || '').trim();
    rowOut[COL_SURAT_.TPL_ID] = String(item.tplId || item.templateId || 'undangan').trim();
    rowOut[COL_SURAT_.SIFAT] = String(item.sifat || 'Biasa').trim();
    rowOut[COL_SURAT_.LAMPIRAN] = String(item.lampiran || '-').trim();
    rowOut[COL_SURAT_.DATE_ISO] = String(item.dateIso || today_()).trim();
    rowOut[COL_SURAT_.RECIPIENT] = String(item.recipient || '').trim();
    rowOut[COL_SURAT_.SUBJECT] = subj;
    rowOut[COL_SURAT_.PAYLOAD] = clip_(JSON.stringify(item));
    rowOut[COL_SURAT_.CREATED_BY] = String((matchEntry && matchEntry.row[COL_SURAT_.CREATED_BY]) || (ctx && ctx.name) || '');
    rowOut[COL_SURAT_.CREATED_AT] = String((matchEntry && matchEntry.row[COL_SURAT_.CREATED_AT]) || stamp);
    rowOut[COL_SURAT_.UPDATED_AT] = stamp;

    var writeRow = matchEntry ? matchEntry.rIdx : (res.sh.getLastRow() + 1);
    if (writeRow > res.sh.getMaxRows()) res.sh.insertRowsAfter(res.sh.getMaxRows(), 50);
    var rng = res.sh.getRange(writeRow, 1, 1, SURAT_COLS_.length);
    rng.setNumberFormat('@');
    rng.setValues([rowOut]);
    SpreadsheetApp.flush();
    log_(ctx, 'SIMPAN_SURAT', rowOut[COL_SURAT_.MAIL_NO] + ' — ' + subj);
    return { ok: true, item: item };
  });
}

function mailDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var id = String((p && p.id) || '').trim();
  if (!id) throw new Error('ID surat tidak valid.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('SuratDinas', SURAT_COLS_);
    for (var i = res.rows.length - 1; i >= 0; i--) {
      if (String(res.rows[i].row[COL_SURAT_.ID]) === id) {
        res.sh.deleteRow(res.rows[i].rIdx);
        SpreadsheetApp.flush();
        log_(ctx, 'HAPUS_SURAT', id);
        return { ok: true };
      }
    }
    return { ok: true };
  });
}

function dispList_(p, ctx) {
  var res = readSheetDisplayRows_('DisposisiSurat', DISP_COLS_);
  var rows = res.rows.map(function (entry) { return parseDispRow_(entry.row); }).reverse();
  return { rows: rows };
}

function dispSave_(p, ctx) {
  var item = (p && p.item && typeof p.item === 'object') ? Object.assign({}, p.item) : {};
  var subj = String(item.subject || '').trim();
  if (!subj) throw new Error('Perihal surat masuk wajib diisi.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('DisposisiSurat', DISP_COLS_);
    var maxAgd = 0, matchEntry = null;
    var targetId = String(item.id || '').trim();
    res.rows.forEach(function (entry) {
      var m = String(entry.row[COL_DISP_.AGENDA_NO] || '').match(/(\d+)$/);
      if (m) {
        var num = Number(m[1]);
        if (!isNaN(num) && num > maxAgd) maxAgd = num;
      }
      if (targetId && String(entry.row[COL_DISP_.ID]) === targetId) matchEntry = entry;
    });
    var id = targetId || ('dsp_' + uid_());
    var ym = Utilities.formatDate(new Date(), TZ_, 'yyyyMM');
    var agendaNo = String(item.agendaNo || '').trim() || ('AGD-' + ym + '-' + String(maxAgd + 1).padStart(3, '0'));
    var stamp = nowJakarta_();
    var rowOut = new Array(DISP_COLS_.length);
    rowOut[COL_DISP_.ID] = id;
    rowOut[COL_DISP_.AGENDA_NO] = agendaNo;
    rowOut[COL_DISP_.MAIL_NO] = String(item.mailNumber || '-').trim();
    rowOut[COL_DISP_.LETTER_DATE] = String(item.letterDate || today_()).trim();
    rowOut[COL_DISP_.RECV_DATE] = String(item.receivedDate || today_()).trim();
    rowOut[COL_DISP_.CLASS_CODE] = String(item.classCode || '').trim();
    rowOut[COL_DISP_.URGENCY] = String(item.urgency || 'Biasa').trim();
    rowOut[COL_DISP_.SENDER] = String(item.sender || 'Eksternal').trim();
    rowOut[COL_DISP_.SUBJECT] = subj;
    rowOut[COL_DISP_.TARGET] = String(item.target || '').trim();
    rowOut[COL_DISP_.INSTR_JSON] = clip_(JSON.stringify(Array.isArray(item.instructions) ? item.instructions : []));
    rowOut[COL_DISP_.NOTE] = String(item.note || '').trim();
    rowOut[COL_DISP_.STATUS] = String(item.status || 'Baru').trim();
    rowOut[COL_DISP_.CREATED_BY] = String((matchEntry && matchEntry.row[COL_DISP_.CREATED_BY]) || (ctx && ctx.name) || '');
    rowOut[COL_DISP_.UPDATED_AT] = stamp;

    var writeRow = matchEntry ? matchEntry.rIdx : (res.sh.getLastRow() + 1);
    if (writeRow > res.sh.getMaxRows()) res.sh.insertRowsAfter(res.sh.getMaxRows(), 50);
    var rng = res.sh.getRange(writeRow, 1, 1, DISP_COLS_.length);
    rng.setNumberFormat('@');
    rng.setValues([rowOut]);
    SpreadsheetApp.flush();
    log_(ctx, 'SIMPAN_DISPOSISI', agendaNo + ' — ' + subj);
    return { ok: true, item: parseDispRow_(rowOut) };
  });
}

function dispDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var id = String((p && p.id) || '').trim();
  if (!id) throw new Error('ID disposisi tidak valid.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('DisposisiSurat', DISP_COLS_);
    for (var i = res.rows.length - 1; i >= 0; i--) {
      if (String(res.rows[i].row[COL_DISP_.ID]) === id) {
        res.sh.deleteRow(res.rows[i].rIdx);
        SpreadsheetApp.flush();
        log_(ctx, 'HAPUS_DISPOSISI', id);
        return { ok: true };
      }
    }
    return { ok: true };
  });
}

/* ------------------------------------------------------------------ */
/*  MULTI-PROVIDER FREE AI FALLBACK & BANK MODUL BERSAMA (BankModul)   */
/* ------------------------------------------------------------------ */
var MODUL_BANK_COLS_ = ['id', 'type', 'fase', 'subject', 'class_name', 'duration', 'title', 'objectives', 'steps', 'assessment', 'author', 'source', 'updated_at'];

function aiProvidersStatus_() {
  var props = PropertiesService.getScriptProperties();
  return {
    gemini: !!props.getProperty('GEMINI_API_KEY'),
    geminiModel: geminiModel_(),
    openrouter: !!props.getProperty('OPENROUTER_API_KEY'),
    openrouterModel: String(props.getProperty('OPENROUTER_FREE_MODEL') || 'openrouter/free'),
    groq: !!props.getProperty('GROQ_API_KEY'),
    groqModel: String(props.getProperty('GROQ_MODEL') || 'llama-3.3-70b-versatile')
  };
}

function callGeminiOnly_(system, prompt, jsonMode) {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY belum diatur.');
  var body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.75, maxOutputTokens: 8192, responseMimeType: jsonMode ? 'application/json' : 'text/plain' }
  };
  var candidates = [geminiModel_(), GEMINI_DEFAULT_, 'gemini-flash-latest'].filter(function (m, i, a) { return a.indexOf(m) === i; });
  var lastErr = '';
  for (var c = 0; c < candidates.length; c++) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + candidates[c] + ':generateContent';
    var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    var code = res.getResponseCode();
    var json = {}; try { json = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
    if (code === 200) {
      var parts = (((json.candidates || [])[0] || {}).content || {}).parts || [];
      var text = parts.filter(function (x) { return !x.thought && x.text; }).map(function (x) { return x.text; }).join('');
      if (!text) throw new Error('Gemini tidak mengembalikan teks.');
      return { text: text, provider: 'Gemini Free', model: candidates[c] };
    }
    lastErr = 'Gemini ' + code + ' (' + candidates[c] + '): ' + ((json.error && json.error.message) || 'gagal');
    if (code !== 404 && code !== 400) break;
  }
  throw new Error(lastErr);
}

function callOpenAiCompat_(url, apiKey, model, providerName, system, prompt, jsonMode, extraHeaders) {
  var hdr = { Authorization: 'Bearer ' + apiKey };
  if (extraHeaders) { Object.keys(extraHeaders).forEach(function (k) { hdr[k] = extraHeaders[k]; }); }
  var payload = {
    model: model,
    temperature: 0.7,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt }
    ]
  };
  if (jsonMode) payload.response_format = { type: 'json_object' };
  var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: hdr, payload: JSON.stringify(payload), muteHttpExceptions: true });
  var code = res.getResponseCode();
  var json = {}; try { json = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (code !== 200) {
    throw new Error(providerName + ' ' + code + ': ' + ((json.error && json.error.message) || 'gagal'));
  }
  var msg = (((json.choices || [])[0] || {}).message || {}).content || '';
  if (!msg) throw new Error(providerName + ' tidak mengembalikan teks.');
  return { text: msg, provider: providerName, model: model };
}

/** Fallback berantai: Gemini Free -> OpenRouter (:free) -> Groq Free. */
function callAiMultiProvider_(system, prompt, jsonMode) {
  var props = PropertiesService.getScriptProperties();
  var errs = [];
  if (props.getProperty('GEMINI_API_KEY') || props.getProperty('OPENROUTER_API_KEY') || props.getProperty('GROQ_API_KEY')) {
    aiQuotaCheck_();
  } else {
    throw new Error('Belum ada API Key AI (GEMINI_API_KEY / OPENROUTER_API_KEY / GROQ_API_KEY). Gunakan mode 0-Token Salin Prompt Super.');
  }
  if (props.getProperty('GEMINI_API_KEY')) {
    try { return callGeminiOnly_(system, prompt, jsonMode); } catch (e1) { errs.push(String(e1.message || e1)); }
  }
  var orKey = props.getProperty('OPENROUTER_API_KEY');
  if (orKey) {
    try {
      var orModel = String(props.getProperty('OPENROUTER_FREE_MODEL') || 'openrouter/free').trim();
      return callOpenAiCompat_('https://openrouter.ai/api/v1/chat/completions', orKey, orModel, 'OpenRouter Free', system, prompt, false, { 'HTTP-Referer': 'https://sim-sekolah-pro.vercel.app', 'X-Title': 'SIM Sekolah Pro' });
    } catch (e2) { errs.push(String(e2.message || e2)); }
  }
  var gqKey = props.getProperty('GROQ_API_KEY');
  if (gqKey) {
    try {
      var gqModel = String(props.getProperty('GROQ_MODEL') || 'llama-3.3-70b-versatile').trim();
      return callOpenAiCompat_('https://api.groq.com/openai/v1/chat/completions', gqKey, gqModel, 'Groq Free', system, prompt, jsonMode, null);
    } catch (e3) { errs.push(String(e3.message || e3)); }
  }
  throw new Error('Semua provider AI gratis gagal: ' + errs.join(' | '));
}

function modulBankList_(p) {
  var res = readSheetDisplayRows_('BankModul', MODUL_BANK_COLS_);
  var q = String((p && p.q) || '').toLowerCase().trim();
  var subj = String((p && p.subject) || '').toLowerCase().trim();
  var items = res.rows.map(function (entry) {
    var r = entry.row;
    return {
      id: String(r[0] || ''), type: String(r[1] || 'MODUL_AJAR'), fase: String(r[2] || ''),
      subject: String(r[3] || ''), className: String(r[4] || ''), duration: String(r[5] || ''),
      title: String(r[6] || ''), objectives: String(r[7] || ''), steps: String(r[8] || ''),
      assessment: String(r[9] || ''), author: String(r[10] || ''), source: String(r[11] || 'BankModul'),
      updatedAt: String(r[12] || '')
    };
  }).filter(function (x) {
    if (!x.title) return false;
    if (subj && x.subject.toLowerCase().indexOf(subj) < 0) return false;
    if (q && (x.title + ' ' + x.subject + ' ' + x.objectives).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  return { items: items.reverse() };
}

function modulBankSave_(p, ctx) {
  var m = (p && p.module) || p || {};
  var title = String(m.title || '').trim();
  if (!title) throw new Error('Judul modul wajib diisi.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('BankModul', MODUL_BANK_COLS_);
    var id = String(m.id || ('mb-' + new Date().getTime())).trim();
    var match = null;
    for (var i = 0; i < res.rows.length; i++) {
      if (String(res.rows[i].row[0]) === id) { match = res.rows[i]; break; }
    }
    var rowOut = [
      id, String(m.type || 'MODUL_AJAR'), String(m.fase || 'Fase D (SMP 7-9)'),
      String(m.subject || ''), String(m.className || ''), String(m.duration || '2 x 40 Menit'),
      title, String(m.objectives || ''), String(m.steps || ''), String(m.assessment || ''),
      String((ctx && ctx.name) || m.author || 'Guru'), String(m.source || 'BankModul'), nowJakarta_()
    ];
    var writeRow = match ? match.rIdx : (res.sh.getLastRow() + 1);
    if (writeRow > res.sh.getMaxRows()) res.sh.insertRowsAfter(res.sh.getMaxRows(), 50);
    var rng = res.sh.getRange(writeRow, 1, 1, MODUL_BANK_COLS_.length);
    rng.setNumberFormat('@');
    rng.setValues([rowOut]);
    SpreadsheetApp.flush();
    return { ok: true, id: id, title: title };
  });
}

function modulBankDelete_(p, ctx) {
  requireNotKepsek_(ctx);
  var id = String((p && p.id) || '').trim();
  if (!id) throw new Error('ID modul tidak valid.');
  return withLock_(function () {
    var res = readSheetDisplayRows_('BankModul', MODUL_BANK_COLS_);
    for (var i = res.rows.length - 1; i >= 0; i--) {
      if (String(res.rows[i].row[0]) === id) {
        res.sh.deleteRow(res.rows[i].rIdx);
        SpreadsheetApp.flush();
        return { ok: true };
      }
    }
    return { ok: true };
  });
}

function aiModulFree_(p, ctx) {
  var d = (p && p.doc) || {};
  var lokal = String((p && p.localContext) || 'SMPN 1 Gondang, Kab. Mojokerto').trim();
  var dif = String((p && p.diffMode) || 'Reguler + Remedial + Pengayaan').trim();
  var extra = String((p && p.extra) || '').trim();
  var sys = 'Anda adalah pakar Kurikulum Merdeka & Pembelajaran Mendalam (Deep Learning) SMP Indonesia. Balas HANYA JSON murni sesuai skema.';
  var prompt = 'Susun 1 perangkat ajar lengkap tanpa data pribadi siswa.\n' +
    '- Jenis: ' + (d.type || 'MODUL_AJAR') + '\n- Mapel: ' + (d.subject || 'Bahasa Indonesia') +
    '\n- Fase/Kelas: ' + (d.fase || 'Fase D') + ' / ' + (d.className || 'VII-A') +
    '\n- Topik: ' + (d.title || 'Materi Inti') + '\n- Alokasi: ' + (d.duration || '2 x 40 Menit') +
    '\n- Konteks Lokal: ' + lokal + '\n- Diferensiasi: ' + dif + (extra ? '\n- Catatan: ' + extra : '') +
    '\n\nKunci JSON wajib: {"type":"","fase":"","subject":"","title":"","className":"","duration":"","objectives":"","steps":"","assessment":""}';
  var out = callAiMultiProvider_(sys, prompt, true);
  var parsed = parseJson_(out.text);
  var saved = false;
  if (p && p.saveToBank && parsed && parsed.title) {
    try {
      modulBankSave_({ module: Object.assign({}, parsed, { source: out.provider }) }, ctx);
      saved = true;
    } catch (e) {}
  }
  return { module: parsed, provider: out.provider, model: out.model, savedToBank: saved };
}
