/**
 * weekly-digest.gs — Pengingat Mingguan Otomatis Admin & Kepala Sekolah (SIM Sekolah Pro + MasterPIP)
 *
 * Fitur:
 *  - Rekap mingguan: siswa PIP yang berkas/fotonya belum lengkap (dibaca dari sheet MasterPIP),
 *    jumlah guru yang belum mengisi jurnal minggu ini (dibaca dari sheet SimProSnapshots),
 *    serta agenda H-3 / H-1 / HARI INI.
 *  - Mencatat ringkasan otomatis ke sheet `AuditLog`.
 *  - Mengirim ke Telegram Bot dan/atau Email Admin menggunakan ScriptProperties (AMAN: tanpa token di kode web!).
 *
 * Cara Pasang (Script Properties di Project Settings -> Script Properties):
 *  - TELEGRAM_BOT_TOKEN  (opsional) Token bot dari @BotFather
 *  - TELEGRAM_CHAT_ID    (opsional) Chat ID / Group ID tujuan
 *  - DIGEST_EMAIL        (opsional) Email Admin / Kepala Sekolah (bisa dipisah koma)
 *  - MASTER_PIP_SHEET_ID (opsional) ID Spreadsheet PIP bila berbeda dari spreadsheet aktif
 */

function setupWeeklyDigestTrigger() {
  disableWeeklyDigestTrigger();
  ScriptApp.newTrigger('runWeeklyDigestNow')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(7)
    .create();
  return { ok: true, message: 'Trigger mingguan aktif: setiap Senin pukul 07:00 WIB.' };
}

function disableWeeklyDigestTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  var removed = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'runWeeklyDigestNow') {
      ScriptApp.deleteTrigger(triggers[i]);
      removed++;
    }
  }
  return { ok: true, removed: removed };
}

function readChunkedJsonFromSheet_(ss, sheetName) {
  var sh = ss ? ss.getSheetByName(sheetName) : null;
  if (!sh || sh.getLastRow() < 2) return null;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(6, sh.getLastColumn())).getValues();
  // Support both MasterPIP (key/rev/chunks/json in col 1..4) and SimProSnapshots (scope/rev/updated/by/meta/json)
  if (sheetName === 'MasterPIP') {
    var chunks = [];
    for (var i = 0; i < vals.length; i++) {
      var chunkStr = String(vals[i][1] || vals[i][0] || '');
      if (chunkStr) chunks.push(chunkStr);
    }
    try { return JSON.parse(chunks.join('')); } catch (e) { return null; }
  }
  var best = '';
  for (var j = 0; j < vals.length; j++) {
    var raw = String(vals[j][5] || vals[j][4] || '');
    if (raw.length > best.length) best = raw;
  }
  try { return best ? JSON.parse(best) : null; } catch (e2) { return null; }
}

function appendAuditLog_(ss, category, summaryText, statusText) {
  if (!ss) return;
  var sh = ss.getSheetByName('AuditLog');
  if (!sh) {
    sh = ss.insertSheet('AuditLog');
    sh.appendRow(['Timestamp', 'Kategori', 'Ringkasan', 'Status']);
  }
  sh.appendRow([new Date(), String(category || 'DIGEST'), String(summaryText || '').slice(0, 4500), String(statusText || 'OK')]);
}

function sendTelegramDigest_(token, chatId, text) {
  if (!token || !chatId) return { skipped: true };
  var url = 'https://api.telegram.org/bot' + encodeURIComponent(token) + '/sendMessage';
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chatId, text: text, disable_web_page_preview: true })
  });
  return { ok: res.getResponseCode() === 200, status: res.getResponseCode() };
}

function runWeeklyDigestNow() {
  var props = PropertiesService.getScriptProperties();
  var tgToken = props.getProperty('TELEGRAM_BOT_TOKEN') || '';
  var tgChat = props.getProperty('TELEGRAM_CHAT_ID') || '';
  var emailTo = props.getProperty('DIGEST_EMAIL') || '';
  var pipSheetId = props.getProperty('MASTER_PIP_SHEET_ID') || '';

  var activeSs = SpreadsheetApp.getActiveSpreadsheet();
  var pipSs = pipSheetId ? SpreadsheetApp.openById(pipSheetId) : activeSs;

  var now = new Date();
  var tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
  var todayIso = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  var weekAgoMs = now.getTime() - 7 * 86400000;

  var lines = [];
  lines.push('📋 REKAP MINGGUAN SIM SEKOLAH PRO');
  lines.push('Tanggal: ' + todayIso);
  lines.push('');

  // 1. Cek MasterPIP (siswa belum lengkap berkas & agenda H-3/H-1)
  var pipData = readChunkedJsonFromSheet_(pipSs, 'MasterPIP');
  var upcoming = [];
  if (pipData && Array.isArray(pipData.penerima)) {
    var totalPip = pipData.penerima.length;
    var usageById = {};
    (pipData.penggunaan || []).forEach(function (u) {
      if (u && u.siswaId) usageById[u.siswaId] = u;
    });
    var belumIsi = pipData.penerima.filter(function (s) {
      var u = usageById[s.id];
      return !u || !(Number(u.totalPengeluaran || 0) > 0);
    }).length;
    lines.push('💰 PIP: ' + totalPip + ' penerima aktif | ' + belumIsi + ' belum lapor penggunaan dana.');

    (pipData.agenda || []).forEach(function (ag) {
      if (!ag || !ag.tanggal) return;
      var diffDays = Math.round((new Date(ag.tanggal + 'T00:00:00').getTime() - new Date(todayIso + 'T00:00:00').getTime()) / 86400000);
      if (diffDays >= 0 && diffDays <= 3) {
        upcoming.push((diffDays === 0 ? 'HARI INI' : ('H-' + diffDays)) + ' • ' + ag.judul + ' (' + ag.tanggal + ')');
      }
    });
  } else {
    lines.push('💰 PIP: Sheet MasterPIP belum terhubung di spreadsheet ini.');
  }

  // 2. Cek SimProSnapshots (guru belum isi jurnal 7 hari terakhir + agenda sekolah)
  var simData = readChunkedJsonFromSheet_(activeSs, 'SimProSnapshots');
  if (simData && Array.isArray(simData.staff)) {
    var guruList = simData.staff.filter(function (g) {
      return g && !/tas|tata\s*usaha|tendik/i.test(String(g.role || ''));
    });
    var recentTeachers = {};
    (simData.journals || []).forEach(function (j) {
      var dt = j && j.date ? new Date(String(j.date).slice(0, 10) + 'T00:00:00').getTime() : 0;
      if (dt >= weekAgoMs && (j.teacherName || j.teacherId)) {
        recentTeachers[String(j.teacherName || j.teacherId).toLowerCase()] = true;
      }
    });
    var noJournal = guruList.filter(function (g) {
      return !recentTeachers[String(g.name || '').toLowerCase()] && !recentTeachers[String(g.id || '').toLowerCase()];
    }).length;
    lines.push('📘 Jurnal (7 hari): ' + (guruList.length - noJournal) + '/' + guruList.length + ' guru aktif | ' + noJournal + ' belum isi.');

    (simData.agendas || []).concat(simData.announcements || []).forEach(function (ag) {
      var dStr = String((ag && (ag.date || ag.tanggal)) || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return;
      var diffDays = Math.round((new Date(dStr + 'T00:00:00').getTime() - new Date(todayIso + 'T00:00:00').getTime()) / 86400000);
      if (diffDays >= 0 && diffDays <= 3) {
        upcoming.push((diffDays === 0 ? 'HARI INI' : ('H-' + diffDays)) + ' • ' + (ag.title || ag.judul || 'Agenda') + ' (' + dStr + ')');
      }
    });
  } else {
    lines.push('📘 SIM Utama: Sheet SimProSnapshots belum berisi data.');
  }

  lines.push('');
  lines.push('📅 Pengingat Agenda (H-3 s.d. Hari Ini):');
  if (upcoming.length) {
    upcoming.slice(0, 10).forEach(function (u) { lines.push(' - ' + u); });
  } else {
    lines.push(' - Tidak ada agenda mendesak 3 hari ke depan.');
  }

  var msg = lines.join('\n');
  var delivery = [];
  if (tgToken && tgChat) {
    var tgRes = sendTelegramDigest_(tgToken, tgChat, msg);
    delivery.push('TG:' + (tgRes.ok ? 'OK' : ('ERR_' + tgRes.status)));
  }
  if (emailTo) {
    MailApp.sendEmail(emailTo, 'Rekap Mingguan SIM Sekolah Pro (' + todayIso + ')', msg);
    delivery.push('EMAIL:OK');
  }
  if (!delivery.length) delivery.push('LOG_ONLY');

  appendAuditLog_(activeSs, 'WEEKLY_DIGEST', msg, delivery.join(', '));
  return { ok: true, delivery: delivery, preview: msg };
}
