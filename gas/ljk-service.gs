/**
 * ============================================================================
 *  26. SmartEdu_Claude-Antigravity — ljk-service.gs
 *  Backend Terpadu Modul Koreksi LJK OMR (Index-Based Column Mapping + Safe Migration)
 *  Powered by Ilyas Auliya Alqarany Spensago @2026
 * ============================================================================
 */

var COL_TPL = { ID: 0, KODE: 1, NAMA: 2, CONFIG_JSON: 3, CREATED_BY: 4, CREATED_AT: 5, UPDATED_AT: 6 };
var COL_KEY = { ID: 0, KODE_KUNCI: 1, TEACHER_ID: 2, MAPEL_NAMA: 3, PAKET: 4, KUNCI_JSON: 5, TP_JSON: 6, IS_LOCKED: 7, UPDATED_BY: 8, UPDATED_AT: 9, ACADEMIC_YEAR: 10, SEMESTER: 11 };
var COL_RES = { ID: 0, KODE_HASIL: 1, TEACHER_ID: 2, STUDENT_ID: 3, NIS: 4, NAMA: 5, KELAS: 6, MAPEL: 7, PAKET: 8, TGL: 9, SKOR_AWAL: 10, SKOR_AKHIR: 11, KATROL_JSON: 12, REMEDIAL_JSON: 13, JAWABAN_JSON: 14, FOTO_ID: 15, UPDATED_AT: 16, ACADEMIC_YEAR: 17, SEMESTER: 18 };
var COL_AUD = { ID: 0, KODE_AUDIT: 1, WAKTU: 2, TEACHER_ID: 3, GURU_NAMA: 4, AKSI: 5, KETERANGAN: 6, ACADEMIC_YEAR: 7, SEMESTER: 8 };
var COL_PIN = { ID: 0, TEACHER_ID: 1, SALT: 2, PIN_HASH: 3, UPDATED_AT: 4 };
var COL_WS  = { ID: 0, TEACHER_ID: 1, CHUNK_INDEX: 2, JSON_CHUNK: 3, UPDATED_AT: 4, ACADEMIC_YEAR: 5, SEMESTER: 6 };

var LJK_CHUNK_SIZE = 40000;

/** Sanitasi anti formula-injection sebelum menulis nilai ke Google Sheets. */
function ljkSan_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

/** Normalisasi nama kelas: "7A", "VII A", "Kelas IX G", "7 a" -> "7A"/"9G" untuk pencocokan akurat. */
function normClassKey_(nm) {
  var s = String(nm || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(KELAS|KLS)/, '');
  s = s.replace(/^IX/, '9').replace(/^VIII/, '8').replace(/^VII/, '7');
  return s;
}

/** Normalisasi nama mapel agar sinkron antara singkatan LJK dan daftar mapel SmartEdu. */
function normMapelKey_(nm) {
  var s = String(nm || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (s === 'paibp' || s === 'pai') return 'pendidikanagamadanbudipekerti';
  if (s === 'pendpancasila' || s === 'ppkn' || s === 'pkn') return 'pendidikanpancasila';
  if (s === 'ipa') return 'ilmupengetahuanalam';
  if (s === 'ips') return 'ilmupengetahuansosial';
  if (s === 'bindo' || s === 'bindonesia') return 'bahasaindonesia';
  if (s === 'bing' || s === 'binggris') return 'bahasainggris';
  if (s === 'mat' || s === 'mtk') return 'matematika';
  return s;
}

/** Memastikan sheet LJK tersedia tanpa pernah menghapus data eksisting (Safe Migration). */
function ljkEnsure_(name) {
  var defs = getLjkSheetDefs_();
  var cols = defs[name];
  if (!cols) throw new Error('Sheet LJK tidak dikenal: ' + name);
  var sh = ensureSheet_(ss_(), name, cols);
  if (sh.getMaxColumns() < cols.length) sh.insertColumnsAfter(sh.getMaxColumns(), cols.length - sh.getMaxColumns());
  return sh;
}

function ljkPadRow_(row, width) {
  var r = row ? row.slice(0, width) : [];
  while (r.length < width) r.push('');
  return r;
}

function backfillLjkPeriod_(baseAy, baseSem) {
  var ay = normYear_(baseAy || schoolPeriod_().academic_year);
  var sem = normSem_(baseSem || schoolPeriod_().semester) || 'Ganjil';
  var stamped = 0;
  function stampSheet(shName, ayCol, semCol, width) {
    try {
      if (!ss_().getSheetByName(shName)) return;
      var sh = ljkEnsure_(shName);
      if (sh.getLastRow() < 2) return;
      var vals = sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues(), changed = false;
      vals = vals.map(function (row) {
        var r = ljkPadRow_(row, width);
        if (String(r[0] || '') !== '') {
          if (!String(r[ayCol] || '').trim()) { r[ayCol] = ay; changed = true; stamped++; }
          if (!String(r[semCol] || '').trim()) { r[semCol] = sem; changed = true; }
        }
        return r;
      });
      if (changed) sh.getRange(2, 1, vals.length, width).setNumberFormat('@').setValues(vals);
    } catch (e) {}
  }
  stampSheet('LjkWorkspaces', COL_WS.ACADEMIC_YEAR, COL_WS.SEMESTER, 7);
  stampSheet('LjkResults', COL_RES.ACADEMIC_YEAR, COL_RES.SEMESTER, 19);
  stampSheet('LjkKeys', COL_KEY.ACADEMIC_YEAR, COL_KEY.SEMESTER, 12);
  stampSheet('LjkAuditLogs', COL_AUD.ACADEMIC_YEAR, COL_AUD.SEMESTER, 9);
  try {
    var mSh = ss_().getSheetByName('Semua Rekap');
    if (mSh && mSh.getLastRow() > 1) {
      if (mSh.getMaxColumns() < 16) mSh.insertColumnsAfter(mSh.getMaxColumns(), 16 - mSh.getMaxColumns());
      mSh.getRange(1, 15, 1, 2).setValues([['Tahun Pelajaran', 'Semester']]).setFontWeight('bold').setBackground('#1e293b').setFontColor('#ffffff');
      var mVals = mSh.getRange(2, 1, mSh.getLastRow() - 1, 16).getValues(), mCh = false;
      mVals = mVals.map(function (row) {
        var r = ljkPadRow_(row, 16);
        if (String(r[0] || r[2] || '') !== '') {
          if (!String(r[14] || '').trim()) { r[14] = ay; mCh = true; stamped++; }
          if (!String(r[15] || '').trim()) { r[15] = sem; mCh = true; }
        }
        return r;
      });
      if (mCh) mSh.getRange(2, 1, mVals.length, 16).setValues(mVals);
    }
  } catch (e) {}
  return stamped;
}

/** Generator kode sekuensial unik anti-tabrakan berbasis MAX + 1 (format PREFIX-YYYYMM-XXX). */
function ljkNextSeqCode_(sh, colIndex, prefix) {
  var ym = Utilities.formatDate(new Date(), TZ_, 'yyyyMM');
  var head = prefix + '-' + ym + '-';
  var lastRow = sh.getLastRow();
  var maxSeq = 0;
  if (lastRow > 1) {
    var vals = sh.getRange(2, colIndex + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < vals.length; i++) {
      var code = String(vals[i][0] || '');
      if (code.indexOf(head) === 0) {
        var num = parseInt(code.slice(head.length), 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
      }
    }
  }
  return function () {
    maxSeq += 1;
    var pad = String(maxSeq);
    while (pad.length < 3) pad = '0' + pad;
    return head + pad;
  };
}

/* ------------------------------------------------------------------ */
/*  AUTENTIKASI PIN CEPAT LJK (OPSIONAL PENDAMPING PASSWORD)           */
/* ------------------------------------------------------------------ */
function ljkPinUsers_() {
  var sh = ljkEnsure_('LjkPins');
  var pinMap = {};
  if (sh.getLastRow() > 1) {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
    rows.forEach(function (r) {
      if (r[COL_PIN.TEACHER_ID] && r[COL_PIN.PIN_HASH]) pinMap[String(r[COL_PIN.TEACHER_ID])] = true;
    });
  }
  var users = dbAll_('users').filter(function (u) {
    return u.is_active && (u.role === 'ADMIN' || u.role === 'GURU') && pinMap[u.id];
  }).map(function (u) {
    return { id: u.id, name: u.name, role: u.role };
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'id'); });
  return { users: users };
}

function ljkPinLogin_(p) {
  var tid = String(p.teacher_id || '').trim();
  var pin = String(p.pin || '').trim();
  if (!tid || !/^\d{6,8}$/.test(pin)) throw new Error('Pilih guru dan masukkan PIN 6-8 angka.');
  var fail = throttle_('PIN_' + tid);
  var sh = ljkEnsure_('LjkPins');
  var found = null;
  if (sh.getLastRow() > 1) {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][COL_PIN.TEACHER_ID]) === tid) { found = rows[i]; break; }
    }
  }
  var user = dbGet_('users', tid);
  if (!user || !user.is_active || !found || hash_(String(found[COL_PIN.SALT]), pin) !== String(found[COL_PIN.PIN_HASH])) {
    fail();
    throw new Error('Guru atau PIN salah.');
  }
  var ctx = { role: user.role, uid: user.id, name: user.name };
  log_(ctx, 'LOGIN_PIN_LJK', user.role);
  return { token: newSession_(ctx), user: { id: user.id, name: user.name, role: user.role, nip: user.nip } };
}

function ljkSetPin_(p, ctx) {
  requireNotKepsek_(ctx);
  var pin = String(p.pin || '').trim();
  if (!/^\d{6,8}$/.test(pin)) throw new Error('PIN harus terdiri dari 6 sampai 8 angka.');
  return withLock_(function () {
    var sh = ljkEnsure_('LjkPins');
    var salt = uid_() + uid_();
    var hashed = hash_(salt, pin);
    var nowStr = now_();
    var targetRow = -1;
    if (sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][COL_PIN.TEACHER_ID]) === ctx.uid) { targetRow = i + 2; break; }
      }
    }
    var rowData = [uid_(), ctx.uid, salt, hashed, nowStr];
    if (targetRow > 0) {
      rowData[COL_PIN.ID] = sh.getRange(targetRow, 1).getValue() || rowData[COL_PIN.ID];
      sh.getRange(targetRow, 1, 1, 5).setNumberFormat('@').setValues([rowData]);
    } else {
      sh.getRange(sh.getLastRow() + 1, 1, 1, 5).setNumberFormat('@').setValues([rowData]);
    }
    log_(ctx, 'SET_PIN_LJK', ctx.name);
    return true;
  });
}

/* ------------------------------------------------------------------ */
/*  TARIK STATE & ROSTER SMARTEDU -> MODUL LJK                         */
/* ------------------------------------------------------------------ */
function ljkPull_(p, ctx) {
  var per = reqPeriod_(p);
  var wsSh = ljkEnsure_('LjkWorkspaces');
  var chunks = [];
  if (wsSh.getLastRow() > 1) {
    var rows = wsSh.getRange(2, 1, wsSh.getLastRow() - 1, 7).getValues();
    var mine = rows.filter(function (r) {
      return String(r[COL_WS.TEACHER_ID]) === ctx.uid && matchPeriod_(r[COL_WS.ACADEMIC_YEAR], r[COL_WS.SEMESTER], per);
    });
    mine.sort(function (a, b) { return Number(a[COL_WS.CHUNK_INDEX]) - Number(b[COL_WS.CHUNK_INDEX]); });
    chunks = mine.map(function (r) { return String(r[COL_WS.JSON_CHUNK] || ''); });
  }
  var sc = typeof teacherScope_ === 'function' ? teacherScope_(ctx) : { all: true, map: {} };
  var cm = mapByYearClasses_(per.academic_year);
  var roster = studentsInYear_(per.academic_year).filter(function (s) {
    return !!cm[s.class_id] && (sc.all || !!sc.map[s.class_id]);
  }).map(function (s) {
    var cl = cm[s.class_id];
    return { id: s.id, nis: s.nis || '', nisn: s.nisn || '', nama: s.name || '', kelas: cl ? cl.name : '' };
  }).sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); });

  var sch = pub_(dbAll_('school_profiles')[0] || {});
  sch.academic_year = per.academic_year; sch.semester = per.semester;
  var subjects = pubAll_(dbAll_('subjects')).sort(function (a, b) { return a.name.localeCompare(b.name, 'id'); });
  var classes = pubAll_(classesInYear_(per.academic_year)).filter(function (c) {
    return sc.all || !!sc.map[c.id];
  }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); });

  return {
    stateJson: chunks.join(''),
    roster: roster,
    subjects: subjects,
    classes: classes,
    school: sch,
    period: { academic_year: per.academic_year, semester: per.semester },
    is_archive: !!per.is_archive
  };
}

function ljkClone_(v) {
  return JSON.parse(JSON.stringify(v));
}

function ljkCopyObj_(src, dst) {
  Object.keys(src || {}).forEach(function (k) { dst[k] = src[k]; });
  return dst;
}

function ljkTrimDelMap_(map, maxCount) {
  var keys = Object.keys(map || {});
  if (keys.length <= (maxCount || 400)) return map || {};
  keys.sort(function (a, b) { return (map[a] || 0) - (map[b] || 0); });
  var out = {};
  keys.slice(keys.length - (maxCount || 400)).forEach(function (k) { out[k] = map[k]; });
  return out;
}

/**
 * Menggabungkan state LJK server (base) dan perangkat pengirim (inc) per slot kunci & per id hasil.
 * Mengembalikan { state, mergedFromOther } agar perubahan slot/siswa dari perangkat lain tetap terjaga.
 */
function ljkMergeStates_(base, inc) {
  var b = base || {};
  var i = inc || {};
  var bTs = Number(b.ts || 0), iTs = Number(i.ts || 0);
  var iPrimary = iTs >= bTs;
  var out = ljkClone_(iPrimary ? i : b);
  out.cfg = ljkCopyObj_(b.cfg, {});
  if (iPrimary) ljkCopyObj_(i.cfg, out.cfg);
  else {
    out.cfg = ljkCopyObj_(i.cfg, {});
    ljkCopyObj_(b.cfg, out.cfg);
  }

  var mergedFromOther = false;
  var bKeys = b.keys || {}, iKeys = i.keys || {};
  var bLock = b.lock || {}, iLock = i.lock || {};
  var bKTs = b.keyTs || {}, iKTs = i.keyTs || {};
  var bUndo = b.keyUndo || {}, iUndo = i.keyUndo || {};
  var allSlots = {};
  [bKeys, iKeys, bLock, iLock, bKTs, iKTs, bUndo, iUndo].forEach(function (o) {
    Object.keys(o || {}).forEach(function (k) { allSlots[k] = 1; });
  });
  out.keys = {}; out.lock = {}; out.keyTs = {}; out.keyUndo = {};
  Object.keys(allSlots).forEach(function (slot) {
    var hasB = bKeys[slot] !== undefined || bLock[slot] !== undefined || bKTs[slot] !== undefined;
    var hasI = iKeys[slot] !== undefined || iLock[slot] !== undefined || iKTs[slot] !== undefined;
    var tB = Number(bKTs[slot] || (hasB ? bTs : 0));
    var tI = Number(iKTs[slot] || (hasI ? iTs : 0));
    if (hasB && (!hasI || tB > tI)) {
      if (bKeys[slot] !== undefined) out.keys[slot] = ljkClone_(bKeys[slot]);
      if (bLock[slot] !== undefined) out.lock[slot] = bLock[slot];
      if (bUndo[slot] !== undefined) out.keyUndo[slot] = ljkClone_(bUndo[slot]);
      if (hasB) mergedFromOther = true;
    } else {
      if (iKeys[slot] !== undefined) out.keys[slot] = ljkClone_(iKeys[slot]);
      if (iLock[slot] !== undefined) out.lock[slot] = iLock[slot];
      if (iUndo[slot] !== undefined) out.keyUndo[slot] = ljkClone_(iUndo[slot]);
    }
    var maxT = Math.max(tB, tI);
    if (maxT > 0) out.keyTs[slot] = maxT;
  });

  var delMap = {};
  [b.delHasil || {}, i.delHasil || {}].forEach(function (d) {
    Object.keys(d).forEach(function (id) {
      delMap[id] = Math.max(Number(delMap[id] || 0), Number(d[id] || 0));
    });
  });
  out.delHasil = ljkTrimDelMap_(delMap, 400);

  var hMap = {}, hTsMap = {};
  (b.hasil || []).forEach(function (h) {
    if (!h || h.id === undefined || h.id === null) return;
    var id = String(h.id), ts = Number(h.updatedAt || bTs || 0);
    hMap[id] = ljkClone_(h);
    hTsMap[id] = ts;
  });
  var iIds = {};
  (i.hasil || []).forEach(function (h) {
    if (!h || h.id === undefined || h.id === null) return;
    var id = String(h.id), ts = Number(h.updatedAt || iTs || 0);
    iIds[id] = 1;
    if (!hMap[id] || ts >= hTsMap[id]) {
      hMap[id] = ljkClone_(h);
      if (!hMap[id].updatedAt && ts) hMap[id].updatedAt = ts;
      hTsMap[id] = ts;
    } else {
      mergedFromOther = true;
    }
  });
  Object.keys(hMap).forEach(function (id) {
    var dTs = Number(out.delHasil[id] || 0);
    if (!(dTs && dTs >= Number(hTsMap[id] || 0)) && !iIds[id]) mergedFromOther = true;
  });
  out.hasil = Object.keys(hMap).filter(function (id) {
    var dTs = Number(out.delHasil[id] || 0);
    return !(dTs && dTs >= Number(hTsMap[id] || 0));
  }).map(function (id) { return hMap[id]; }).sort(function (a, b2) {
    return Number(a.id || 0) - Number(b2.id || 0);
  });

  var bSisT = Number(b.sisTs || bTs), iSisT = Number(i.sisTs || iTs);
  var pickIncSis = (iSisT >= bSisT && (i.sis || []).length) || !(b.sis || []).length;
  out.sis = ljkClone_(pickIncSis ? (i.sis || []) : (b.sis || []));
  if (!pickIncSis && (b.sis || []).length) mergedFromOther = true;
  out.sisTs = Math.max(bSisT, iSisT);

  var tplMap = {};
  (b.tpl || []).forEach(function (t) { if (t && t.id !== undefined) tplMap[String(t.id)] = ljkClone_(t); });
  (i.tpl || []).forEach(function (t) { if (t && t.id !== undefined && (iPrimary || !tplMap[String(t.id)])) tplMap[String(t.id)] = ljkClone_(t); });
  out.tpl = Object.keys(tplMap).map(function (k) { return tplMap[k]; });

  var bankMap = {};
  (b.bank || []).forEach(function (bk) { if (bk && bk.id !== undefined) bankMap[String(bk.id)] = ljkClone_(bk); });
  (i.bank || []).forEach(function (bk) { if (bk && bk.id !== undefined && (iPrimary || !bankMap[String(bk.id)])) bankMap[String(bk.id)] = ljkClone_(bk); });
  out.bank = Object.keys(bankMap).map(function (k) { return bankMap[k]; });

  out.kat = ljkCopyObj_(iPrimary ? b.kat : i.kat, {});
  ljkCopyObj_(iPrimary ? i.kat : b.kat, out.kat);

  var audSeen = {}, audOut = [];
  (b.audit || []).concat(i.audit || []).forEach(function (a) {
    if (!a) return;
    var ak = (a.t || 0) + '|' + (a.aksi || '') + '|' + (a.ket || '');
    if (audSeen[ak]) return;
    audSeen[ak] = 1;
    audOut.push(ljkClone_(a));
  });
  audOut.sort(function (a, b2) { return (a.t || 0) - (b2.t || 0); });
  out.audit = audOut.slice(-300);

  out.ts = Math.max(bTs, iTs);
  return { state: out, mergedFromOther: mergedFromOther };
}

/* ------------------------------------------------------------------ */
/*  SIMPAN / SINKRONISASI STATE LJK -> SHEETS (INDEX-BASED + REKAP)    */
/* ------------------------------------------------------------------ */
function ljkSync_(p, ctx) {
  requireNotKepsek_(ctx);
  var per = reqPeriod_(p);
  return withLock_(function () {
    var stateJson = String(p.json || '');
    var rows = (p.rows || []).slice();
    var meta = p.meta || {};
    var detailItems = p.items || [];
    var nowStr = now_();
    var me = dbGet_('users', ctx.uid) || {};
    var guruName = String(meta.guru || me.name || ctx.name);

    // 1. Baca snapshot server eksisting untuk periode ini & gabung per-slot agar sync multi-perangkat tidak saling timpa
    var wsSh = ljkEnsure_('LjkWorkspaces');
    var keepRows = [], prevChunks = [];
    if (wsSh.getLastRow() > 1) {
      var allWs = wsSh.getRange(2, 1, wsSh.getLastRow() - 1, 7).getValues();
      allWs.forEach(function (row) {
        var r = ljkPadRow_(row, 7);
        if (String(r[COL_WS.ID]) === '') return;
        if (String(r[COL_WS.TEACHER_ID]) === ctx.uid && matchPeriod_(r[COL_WS.ACADEMIC_YEAR], r[COL_WS.SEMESTER], per)) prevChunks.push(r);
        else keepRows.push(r);
      });
    }
    var finalStateJson = stateJson, delMap = {}, mergedFromOther = false;
    var prevState = null, incState = null;
    if (prevChunks.length) {
      prevChunks.sort(function (a, b) { return Number(a[COL_WS.CHUNK_INDEX]) - Number(b[COL_WS.CHUNK_INDEX]); });
      try { prevState = JSON.parse(prevChunks.map(function (r) { return String(r[COL_WS.JSON_CHUNK] || ''); }).join('')); } catch (e) { prevState = null; }
    }
    if (stateJson) {
      try { incState = JSON.parse(stateJson); } catch (e) { incState = null; }
    }
    if (prevState && incState) {
      var mergedRes = ljkMergeStates_(prevState, incState);
      delMap = mergedRes.state.delHasil || {};
      mergedFromOther = mergedRes.mergedFromOther;
      finalStateJson = JSON.stringify(mergedRes.state);
    } else if (incState) {
      delMap = incState.delHasil || {};
    }

    var newChunks = [];
    for (var i = 0; i < finalStateJson.length; i += LJK_CHUNK_SIZE) {
      newChunks.push([uid_(), ctx.uid, String(Math.floor(i / LJK_CHUNK_SIZE)), finalStateJson.substr(i, LJK_CHUNK_SIZE), nowStr, per.academic_year, per.semester]);
    }
    var finalWs = keepRows.concat(newChunks);
    if (wsSh.getLastRow() > 1) wsSh.getRange(2, 1, wsSh.getLastRow() - 1, 7).clearContent();
    if (finalWs.length) wsSh.getRange(2, 1, finalWs.length, 7).setNumberFormat('@').setValues(finalWs);

    // 2. Sinkronkan baris terstruktur ke LjkResults untuk periode ini
    var incomingIds = {};
    detailItems.forEach(function (it) { incomingIds[String(it.id || '')] = 1; });
    if (Array.isArray(p.items)) {
      var resSh = ljkEnsure_('LjkResults');
      var existingCodeById = {}, preservedRows = [], otherRes = [];
      if (resSh.getLastRow() > 1) {
        var allRes = resSh.getRange(2, 1, resSh.getLastRow() - 1, 19).getValues();
        allRes.forEach(function (row) {
          var r = ljkPadRow_(row, 19);
          if (!r[COL_RES.ID]) return;
          if (String(r[COL_RES.TEACHER_ID]) === ctx.uid && matchPeriod_(r[COL_RES.ACADEMIC_YEAR], r[COL_RES.SEMESTER], per)) {
            var rid = String(r[COL_RES.ID]);
            existingCodeById[rid] = String(r[COL_RES.KODE_HASIL] || '');
            var rowUpdMs = r[COL_RES.UPDATED_AT] ? new Date(r[COL_RES.UPDATED_AT]).getTime() : 0;
            var dTs = Number(delMap[rid] || 0);
            if (mergedFromOther && !incomingIds[rid] && !(dTs && dTs >= rowUpdMs)) {
              r[COL_RES.ACADEMIC_YEAR] = per.academic_year;
              r[COL_RES.SEMESTER] = per.semester;
              preservedRows.push(r);
              rows.push([
                String(r[COL_RES.NAMA] || '').replace(/^'/, ''),
                String(r[COL_RES.KELAS] || '').replace(/^'/, ''),
                String(r[COL_RES.MAPEL] || '').replace(/^'/, ''),
                String(r[COL_RES.PAKET] || 'A'),
                String(r[COL_RES.TGL] || ''),
                '', '', '', '',
                Number(r[COL_RES.SKOR_AKHIR] || 0),
                Number(r[COL_RES.SKOR_AKHIR] || 0) >= 75 ? 'Tuntas' : 'Remedial'
              ]);
            }
          } else {
            otherRes.push(r);
          }
        });
      }
      var myResRows = [];
      if (detailItems.length) {
        var nextCode = ljkNextSeqCode_(resSh, COL_RES.KODE_HASIL, 'LJK');
        myResRows = detailItems.map(function (it) {
          var rid = String(it.id || uid_());
          var code = existingCodeById[rid] || nextCode();
          return [
            rid, code, ctx.uid, String(it.studentId || ''), ljkSan_(String(it.nis || '')),
            ljkSan_(String(it.nama || '')), ljkSan_(String(it.kelas || '')),
            ljkSan_(String(it.mapel || '')), String(it.pk || 'A'), String(it.tgl || ''),
            String(it.skorAwal !== undefined ? it.skorAwal : 0),
            String(it.skorAkhir !== undefined ? it.skorAkhir : 0),
            JSON.stringify(it.katrol || {}), JSON.stringify(it.rem || {}),
            JSON.stringify(it.a || {}), String(it.foto || ''), nowStr,
            per.academic_year, per.semester
          ];
        });
      }
      var allOutRes = otherRes.concat(preservedRows, myResRows);
      if (resSh.getLastRow() > 1) resSh.getRange(2, 1, resSh.getLastRow() - 1, 19).clearContent();
      if (allOutRes.length) resSh.getRange(2, 1, allOutRes.length, 19).setNumberFormat('@').setValues(allOutRes);
    }

    var ss = ss_();
    var uidSuffix = ' ' + ctx.uid.slice(0, 6);
    var rekapName = 'Rekap ' + guruName.replace(/[\[\]:*?\/\\]/g, '').slice(0, 38) + uidSuffix;
    var rSh = ss.getSheetByName(rekapName);
    if (!rSh) {
      var oldRekap = ss.getSheets().filter(function (sh) {
        var nm = sh.getName();
        return nm.indexOf('Rekap ') === 0 && nm.slice(-uidSuffix.length) === uidSuffix;
      })[0];
      if (oldRekap) {
        try { oldRekap.setName(rekapName); } catch (e) {}
        rSh = oldRekap;
      } else {
        rSh = ss.insertSheet(rekapName);
      }
    }
    rSh.clear();
    var head = ['No', 'Nama', 'Kelas', 'Mapel', 'Paket', 'Tanggal', 'PG benar', 'Kompleks benar', 'B/S-R/TR benar', 'Isian', 'Nilai akhir', 'Ket.'];
    var data = rows.map(function (x, idx) { return [idx + 1].concat((x || []).map(ljkSan_)); });
    rSh.getRange(1, 1).setValue(String(meta.sekolah || 'SMP NEGERI 1 GONDANG').toUpperCase()).setFontWeight('bold');
    rSh.getRange(2, 1).setValue('Rekap Hasil Koreksi LJK - ' + per.semester + ' ' + per.academic_year + ' - ' + guruName);
    rSh.getRange(4, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#1e293b').setFontColor('#ffffff');
    if (data.length) rSh.getRange(5, 1, data.length, head.length).setValues(data);
    var tRow = 5 + data.length + 2;
    rSh.getRange(tRow, 2).setValue('Mengetahui, Kepala Sekolah');
    rSh.getRange(tRow, 8).setValue('Guru Mata Pelajaran');
    rSh.getRange(tRow + 4, 2).setValue(meta.kepsek || '');
    rSh.getRange(tRow + 4, 8).setValue(guruName);
    rSh.getRange(tRow + 5, 2).setValue('NIP. ' + (meta.nipK || ''));
    rSh.getRange(tRow + 5, 8).setValue('NIP. ' + (meta.nipG || me.nip || ''));
    rSh.getRange(tRow + 7, 1).setValue('Powered by Ilyas Auliya Alqarany Spensago @2026');
    rSh.setFrozenRows(4);

    // 4. Gabungkan ke Sheet Semua Rekap (per periode, untuk Kepala Sekolah & Admin)
    var mSh = ss.getSheetByName('Semua Rekap') || ss.insertSheet('Semua Rekap');
    if (mSh.getMaxColumns() < 16) mSh.insertColumnsAfter(mSh.getMaxColumns(), 16 - mSh.getMaxColumns());
    var allHead = ['Guru', 'No', 'Nama', 'Kelas', 'Mapel', 'Paket', 'Tanggal', 'PG benar', 'Kompleks benar', 'B/S-R/TR benar', 'Isian', 'Nilai akhir', 'Ket.', 'ID Guru', 'Tahun Pelajaran', 'Semester'];
    var readCols = Math.min(16, Math.max(14, mSh.getLastColumn()));
    var oldOther = mSh.getLastRow() > 1 ? mSh.getRange(2, 1, mSh.getLastRow() - 1, readCols).getValues()
      .map(function (row) { return ljkPadRow_(row, 16); })
      .filter(function (r) { return String(r[13]) !== ctx.uid || !matchPeriod_(r[14], r[15], per); }) : [];
    var mineRows = rows.map(function (x, idx) { return [guruName, idx + 1].concat((x || []).map(ljkSan_), [ctx.uid, per.academic_year, per.semester]); });
    var merged = oldOther.concat(mineRows);
    mSh.clear();
    mSh.getRange(1, 1, 1, 16).setValues([allHead]).setFontWeight('bold').setBackground('#1e293b').setFontColor('#ffffff');
    if (merged.length) mSh.getRange(2, 1, merged.length, 16).setValues(merged);
    mSh.setFrozenRows(1);

    log_(ctx, 'SYNC_LJK', rows.length + ' hasil LJK disinkronkan (' + per.semester + ' ' + per.academic_year + ')');
    return { syncedAt: nowStr, count: rows.length, mergedJson: mergedFromOther ? finalStateJson : '' };
  });
}

function ljkCopyKeys_(p, ctx) {
  requireNotKepsek_(ctx);
  var per = reqPeriod_(p);
  var fromAy = normYear_(p && p.from_ay), fromSem = normSem_(p && p.from_sem);
  if (!fromAy || !fromSem) throw new Error('Pilih periode sumber kunci LJK.');
  if (samePeriod_(fromAy, fromSem, per.academic_year, per.semester)) throw new Error('Periode sumber sama dengan periode aktif.');
  var srcPer = { academic_year: fromAy, semester: fromSem };
  var wsSh = ljkEnsure_('LjkWorkspaces');
  if (wsSh.getLastRow() < 2) throw new Error('Belum ada data kunci LJK pada ' + fromSem + ' ' + fromAy + '.');
  var allWs = wsSh.getRange(2, 1, wsSh.getLastRow() - 1, 7).getValues();
  var srcChunks = allWs.map(function (row) { return ljkPadRow_(row, 7); })
    .filter(function (r) { return String(r[COL_WS.TEACHER_ID]) === ctx.uid && matchPeriod_(r[COL_WS.ACADEMIC_YEAR], r[COL_WS.SEMESTER], srcPer); })
    .sort(function (a, b) { return Number(a[COL_WS.CHUNK_INDEX]) - Number(b[COL_WS.CHUNK_INDEX]); });
  if (!srcChunks.length) throw new Error('Tidak ditemukan kunci jawaban LJK pada ' + fromSem + ' ' + fromAy + '.');
  var srcState = null;
  try { srcState = JSON.parse(srcChunks.map(function (r) { return String(r[COL_WS.JSON_CHUNK] || ''); }).join('')); } catch (e) {}
  if (!srcState || !srcState.keys) throw new Error('Data kunci sumber kosong atau tidak terbaca.');
  var copied = 0, outKeys = {}, outLock = {}, outUndo = {};
  function ljkHasKey_(kObj) {
    if (!kObj) return false;
    var pgOk = Array.isArray(kObj.pg) && kObj.pg.some(function (x) { return !!String(x || '').trim(); });
    var kkOk = Array.isArray(kObj.kk) && kObj.kk.some(function (x) { return Array.isArray(x) ? x.length > 0 : !!x; });
    var bsOk = Array.isArray(kObj.bs) && kObj.bs.some(function (r) { return Array.isArray(r) ? r.some(Boolean) : !!r; });
    var isOk = Array.isArray(kObj.isk) && kObj.isk.some(function (x) { return !!String(x || '').trim(); });
    return pgOk || kkOk || bsOk || isOk;
  }
  Object.keys(srcState.keys || {}).forEach(function (slot) {
    var kObj = srcState.keys[slot];
    if (ljkHasKey_(kObj)) {
      outKeys[slot] = ljkClone_(kObj);
      if (srcState.lock && srcState.lock[slot]) outLock[slot] = !!srcState.lock[slot];
      if (srcState.keyUndo && srcState.keyUndo[slot]) outUndo[slot] = ljkClone_(srcState.keyUndo[slot]);
      copied++;
    }
  });
  if (!copied) throw new Error('Belum ada kunci terisi pada ' + fromSem + ' ' + fromAy + '.');
  return { from: srcPer, copied: copied, keys: outKeys, lock: outLock, keyUndo: outUndo, tpl: srcState.tpl || [], bank: srcState.bank || [] };
}

/* ------------------------------------------------------------------ */
/*  JEMBATAN CERDAS: KIRIM NILAI LJK -> BUKU NILAI SMARTEDU            */
/* ------------------------------------------------------------------ */
function ljkPushToGrades_(p, ctx) {
  requireNotKepsek_(ctx);
  var classId = String(p.class_id || '').trim();
  var subjectId = String(p.subject_id || '').trim();
  var targetCode = String(p.grade_code || 'SAS').trim();
  var items = p.items || []; // [{ nama, nis, kelas, nilai }]
  if (!classId || !subjectId) throw new Error('Pilih kelas dan mata pelajaran tujuan di Buku Nilai.');
  if (gradeCodes_().indexOf(targetCode) < 0) throw new Error('Kolom nilai tujuan tidak valid: ' + targetCode);
  var cls = dbGet_('classes', classId);
  var sub = dbGet_('subjects', subjectId);
  if (!cls || !sub) throw new Error('Kelas atau mata pelajaran tidak ditemukan.');
  if (typeof canAccessClass_ === 'function' && !canAccessClass_(ctx, cls.id)) throw new Error('Kelas ' + cls.name + ' bukan kelas tanggung jawab Anda.');

  return withLock_(function () {
    var per = reqPeriod_(p), actPer = schoolPeriod_();
    var year = per.academic_year;
    var sem = per.is_archive ? per.semester : (normSem_(p.semester || per.semester) || per.semester);
    if (!samePeriod_(year, sem, actPer.academic_year, actPer.semester)) {
      throw new Error('Mode Arsip (Hanya Baca): Nilai periode ' + sem + ' ' + year + ' tidak dapat diubah.');
    }
    var sheet = dbWhere_('grade_sheets', function (x) {
      return x.teacher_id === ctx.uid && x.class_id === cls.id && x.subject_id === sub.id && matchPeriod_(x.academic_year, x.semester, { academic_year: year, semester: sem });
    })[0];
    if (!sheet) {
      sheet = dbInsert_('grade_sheets', {
        teacher_id: ctx.uid, class_id: cls.id, subject_id: sub.id,
        academic_year: year, semester: sem, kkm: Number(getSetting_('kkm_default', 75)),
        config_json: gradeCfgDefault_(), updated_at: now_()
      });
    }
    var cfg = sheet.config_json && typeof sheet.config_json === 'object' ? sheet.config_json : gradeCfgDefault_();
    var kkm = Number(sheet.kkm || 75);
    var students = dbWhere_('students', function (s) { return s.class_id === cls.id && matchYear_(s.academic_year, year); });
    var byNis = {}, byName = {};
    students.forEach(function (s) {
      if (s.nis) byNis[String(s.nis).trim()] = s;
      byName[String(s.name || '').trim().toUpperCase()] = s;
    });

    var gm = {};
    dbWhere_('grades', function (g) { return g.sheet_id === sheet.id; }).forEach(function (g) { gm[g.student_id] = g; });

    var matched = 0, unmatched = [];
    var targetClsNorm = normClassKey_(cls.name);
    items.forEach(function (it) {
      if (it.kelas && normClassKey_(it.kelas) !== targetClsNorm) return;
      var stu = (it.nis && byNis[String(it.nis).trim()]) || byName[String(it.nama || '').trim().toUpperCase()];
      if (!stu) {
        unmatched.push(it.nama || it.nis || '?');
        return;
      }
      var val = Math.max(0, Math.min(100, Math.round(Number(it.nilai) || 0)));
      var existing = gm[stu.id];
      var sc = existing && existing.scores_json && typeof existing.scores_json === 'object' ? existing.scores_json : {};
      sc[targetCode] = val;
      var fin = computeFinal_(sc, cfg);
      var status = fin === null ? '' : (fin >= kkm ? 'TUNTAS' : 'REMEDIAL');
      if (existing) {
        dbUpdate_('grades', existing.id, { scores_json: sc, final_score: fin, status: status, updated_at: now_() });
      } else {
        var inserted = dbInsert_('grades', { sheet_id: sheet.id, student_id: stu.id, scores_json: sc, final_score: fin, status: status, updated_at: now_() });
        gm[stu.id] = inserted;
      }
      matched++;
    });

    log_(ctx, 'LJK_PUSH_GRADES', cls.name + ' / ' + sub.name + ' [' + targetCode + '] -> ' + matched + ' siswa');
    return { matched: matched, unmatched: unmatched, sheet_id: sheet.id, target_code: targetCode };
  });
}

/* ------------------------------------------------------------------ */
/*  REKAP GABUNGAN LINTAS GURU (KEPALA SEKOLAH & ADMIN)                */
/* ------------------------------------------------------------------ */
function ljkKepsekRekap_(p, ctx) {
  var per = reqPeriod_(p);
  var mSh = ss_().getSheetByName('Semua Rekap');
  if (!mSh || mSh.getLastRow() < 2) return { rows: [] };
  var readCols = Math.min(16, Math.max(14, mSh.getLastColumn()));
  var vals = mSh.getRange(2, 1, mSh.getLastRow() - 1, readCols).getValues();
  var rows = vals.map(function (row) { return ljkPadRow_(row, 16); }).filter(function (r) {
    return matchPeriod_(r[14], r[15], per);
  }).map(function (r) {
    return {
      guru: String(r[0]), no: r[1], nama: String(r[2]), kelas: String(r[3]),
      mapel: String(r[4]), paket: String(r[5]), tgl: String(r[6]),
      pg: r[7], kk: r[8], bs: r[9], isian: r[10], nilai: r[11], ket: String(r[12])
    };
  });
  return { rows: rows, period: { academic_year: per.academic_year, semester: per.semester } };
}

/* ------------------------------------------------------------------ */
/*  FOTO BUKTI LJK DI GOOGLE DRIVE                                     */
/* ------------------------------------------------------------------ */
function ljkPhotoFolder_(ctx) {
  var sch = dbAll_('school_profiles')[0] || {};
  var rootName = 'Foto LJK ' + (sch.school_name || 'SmartEdu');
  var it = DriveApp.getFoldersByName(rootName);
  var root = it.hasNext() ? it.next() : DriveApp.createFolder(rootName);
  var subName = String(ctx.name || 'Guru').replace(/[\/\\]/g, '') + ' ' + ctx.uid;
  var sub = root.getFoldersByName(subName);
  return sub.hasNext() ? sub.next() : root.createFolder(subName);
}

function ljkSavePhoto_(p, ctx) {
  requireNotKepsek_(ctx);
  var m = String(p.dataUrl || '').match(/^data:image\/jpeg;base64,(.+)$/);
  if (!m) throw new Error('Format foto LJK harus JPEG.');
  var bytes = Utilities.base64Decode(m[1]);
  if (bytes.length > 3 * 1024 * 1024) throw new Error('Ukuran foto terlalu besar (maks 3 MB).');
  var stamp = Utilities.formatDate(new Date(), TZ_, 'yyyyMMdd-HHmmss');
  var nmFile = (String(p.mapel || 'LJK') + ' - ' + String(p.nama || 'Siswa') + ' - ' + stamp + '.jpg').replace(/[\/\\]/g, '-');
  var file = ljkPhotoFolder_(ctx).createFile(Utilities.newBlob(bytes, 'image/jpeg', nmFile));
  file.setDescription('guru:' + ctx.uid);
  return { fileId: file.getId() };
}

function ljkGetPhoto_(p, ctx) {
  var file = DriveApp.getFileById(String(p.fileId || ''));
  if (file.getDescription() !== 'guru:' + ctx.uid && !isSupervisor_(ctx)) throw new Error('Foto tidak ditemukan atau akses ditolak.');
  return { dataUrl: 'data:image/jpeg;base64,' + Utilities.base64Encode(file.getBlob().getBytes()) };
}

function ljkDeletePhoto_(p, ctx) {
  requireNotKepsek_(ctx);
  var file = DriveApp.getFileById(String(p.fileId || ''));
  if (file.getDescription() === 'guru:' + ctx.uid || ctx.role === 'ADMIN') file.setTrashed(true);
  return true;
}

/* ------------------------------------------------------------------ */
/*  DAFTAR SKOR LJK UNTUK BUKU NILAI (GURU & ADMIN)                   */
/* ------------------------------------------------------------------ */
function ljkListScores_(p, ctx) {
  var per = reqPeriod_(p);
  var tid = (ctx.role === 'ADMIN' && p && p.teacher_id) ? String(p.teacher_id) : ctx.uid;
  var out = [];
  var resSh = ss_().getSheetByName('LjkResults');
  if (resSh && resSh.getLastRow() > 1) {
    var rCols = Math.min(19, Math.max(17, resSh.getLastColumn()));
    var vals = resSh.getRange(2, 1, resSh.getLastRow() - 1, rCols).getValues();
    vals.forEach(function (row) {
      var r = ljkPadRow_(row, 19);
      if (String(r[COL_RES.TEACHER_ID] || '') !== tid) return;
      if (!matchPeriod_(r[COL_RES.ACADEMIC_YEAR], r[COL_RES.SEMESTER], per)) return;
      var raw = Number(r[COL_RES.SKOR_AWAL]);
      var fin = Number(r[COL_RES.SKOR_AKHIR]);
      out.push({
        id: String(r[COL_RES.ID] || ''),
        studentId: String(r[COL_RES.STUDENT_ID] || ''),
        nis: String(r[COL_RES.NIS] || ''),
        nama: String(r[COL_RES.NAMA] || ''),
        kelas: String(r[COL_RES.KELAS] || ''),
        mapel: String(r[COL_RES.MAPEL] || ''),
        pk: String(r[COL_RES.PAKET] || 'A'),
        tgl: String(r[COL_RES.TGL] || ''),
        raw: isNaN(raw) ? 0 : raw,
        fin: isNaN(fin) ? (isNaN(raw) ? 0 : raw) : fin
      });
    });
  }
  if (!out.length) {
    var wsSh = ss_().getSheetByName('LjkWorkspaces');
    if (wsSh && wsSh.getLastRow() > 1) {
      var wCols = Math.min(7, Math.max(5, wsSh.getLastColumn()));
      var wsRows = wsSh.getRange(2, 1, wsSh.getLastRow() - 1, wCols).getValues();
      var chunks = wsRows.map(function (row) { return ljkPadRow_(row, 7); })
        .filter(function (r) { return String(r[COL_WS.TEACHER_ID] || '') === tid && matchPeriod_(r[COL_WS.ACADEMIC_YEAR], r[COL_WS.SEMESTER], per); })
        .sort(function (a, b) { return Number(a[COL_WS.CHUNK_INDEX]) - Number(b[COL_WS.CHUNK_INDEX]); })
        .map(function (r) { return String(r[COL_WS.JSON_CHUNK] || ''); });
      if (chunks.length) {
        try {
          var st = JSON.parse(chunks.join(''));
          (st && Array.isArray(st.hasil) ? st.hasil : []).forEach(function (h) {
            out.push({
              id: String(h.id || ''),
              studentId: String(h.studentId || ''),
              nis: String(h.nis || ''),
              nama: String(h.nama || ''),
              kelas: String(h.kelas || ''),
              mapel: String(h.mapel || ''),
              pk: String(h.pk || 'A'),
              tgl: String(h.tgl || ''),
              raw: Number(h.skorAwal || h.fin || 0) || 0,
              fin: Number(h.fin || h.skorAwal || 0) || 0
            });
          });
        } catch (e) {}
      }
    }
  }
  return { teacher_id: tid, rows: out };
}
