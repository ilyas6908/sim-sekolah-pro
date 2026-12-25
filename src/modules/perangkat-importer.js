/**
 * SIM Sekolah Pro — Importer Terpadu Perangkat Ajar Semua Mapel (PDF / DOCX / Excel / CSV / JSON)
 * Mendukung standar Kemendikdasmen: ATP, CP (BSKAP 046/2025), KKTP, Prota, Promes, Modul Ajar,
 * LKPD, Asesmen, Kokurikuler & Jurnal Refleksi untuk seluruh mata pelajaran & fase (A-F).
 */
(function (global) {
  'use strict';

  var KEMENDIKDASMEN_MAPELS = [
    'Bahasa Indonesia',
    'Matematika',
    'IPA',
    'IPS',
    'Pendidikan Pancasila',
    'Bahasa Inggris',
    'Koding & AI (KKA)',
    'PAIBP',
    'PJOK',
    'Seni Budaya',
    'Prakarya',
    'Informatika',
    'Bahasa Daerah',
    'Bimbingan Konseling (BK)',
    'Kokurikuler (7 Kebiasaan / P5)',
    'Lintas Mapel / Umum'
  ];

  var KEMENDIKDASMEN_TYPES = [
    'Modul Ajar',
    'ATP',
    'CP',
    'KKTP',
    'Prota',
    'Promes',
    'LKPD',
    'Asesmen',
    'Kokurikuler',
    'Jurnal & Refleksi',
    'Perangkat Lainnya'
  ];

  var KEMENDIKDASMEN_CLASSES = [
    'VII',
    'VIII',
    'IX',
    'Fase A (I-II)',
    'Fase B (III-IV)',
    'Fase C (V-VI)',
    'Fase D (VII-IX)',
    'Fase E (X)',
    'Fase F (XI-XII)',
    'Semua Kelas'
  ];

  var MAPEL_RULES = [
    { mapel: 'Koding & AI (KKA)', re: /\b(koding|kecerdasan\s+artifisial|kka|127\/p\/2025)\b/i },
    { mapel: 'Bahasa Indonesia', re: /\b(bahasa\s+indonesia|b\.?\s*indo|bindo|bin\b|teks\s+deskripsi|puisi|hikayat|pidato)\b/i },
    { mapel: 'Matematika', re: /\b(matematika|mtk|aljabar|pythagoras|geometri|spldv|trigonometri|statistika)\b/i },
    { mapel: 'IPA', re: /\b(ipa|ilmu\s+pengetahuan\s+alam|fisika|biologi|kimia|ekosistem|kalor|sel)\b/i },
    { mapel: 'IPS', re: /\b(ips|ilmu\s+pengetahuan\s+sosial|geografi|sejarah|ekonomi|sosiologi)\b/i },
    { mapel: 'Pendidikan Pancasila', re: /\b(pancasila|ppkn|pkn|ppn|bhinneka|nkri|uud\s*1945)\b/i },
    { mapel: 'Bahasa Inggris', re: /\b(bahasa\s+inggris|english|b\.?\s*ing|bing|narrative\s+text|recount|procedure)\b/i },
    { mapel: 'PAIBP', re: /\b(paibp|pai\b|pendidikan\s+agama|budi\s+pekerti|aqidah|akidah|fikih|fiqih|quran|hadits)\b/i },
    { mapel: 'PJOK', re: /\b(pjok|penjas|penjasorkes|jasmani|olahraga|kebugaran|atletik|permainan\s+bola)\b/i },
    { mapel: 'Seni Budaya', re: /\b(seni\s+budaya|seni\s+musik|seni\s+rupa|seni\s+tari|seni\s+teater|sbk|sbdp)\b/i },
    { mapel: 'Prakarya', re: /\b(prakarya|kewirausahaan|kerajinan|rekayasa|budidaya|pengolahan)\b/i },
    { mapel: 'Informatika', re: /\b(informatika|tik\b|algoritma|pemrograman|berpikir\s+komputasional)\b/i },
    { mapel: 'Bahasa Daerah', re: /\b(bahasa\s+jawa|bahasa\s+sunda|bahasa\s+daerah|bahasa\s+madura|basa\s+jawa|aksara)\b/i },
    { mapel: 'Bimbingan Konseling (BK)', re: /\b(bimbingan\s+(dan\s+)?konseling|\bbk\b|layanan\s+klasikal|konseling)\b/i },
    { mapel: 'Kokurikuler (7 Kebiasaan / P5)', re: /\b(kokurikuler|7\s+kebiasaan|profil\s+lulusan|p5|projek\s+penguatan)\b/i }
  ];

  var TYPE_RULES = [
    { jenis: 'Prota', re: /\b(prota|program\s+tahunan)\b/i },
    { jenis: 'Promes', re: /\b(promes|prosem|program\s+semester)\b/i },
    { jenis: 'KKTP', re: /\b(kktp|kriteria\s+ketercapaian\s+tujuan)\b/i },
    { jenis: 'ATP', re: /\b(atp\b|alur\s+tujuan\s+pembelajaran)\b/i },
    { jenis: 'CP', re: /\b(\bcp\b|capaian\s+pembelajaran|bskap\s*046)\b/i },
    { jenis: 'LKPD', re: /\b(lkpd|lembar\s+kerja\s+peserta\s+didik|lks)\b/i },
    { jenis: 'Asesmen', re: /\b(asesmen|kisi[\s-]*kisi|sumatif|formatif|bank\s+soal|rubrik\s+penilaian|uji\s+kompetensi)\b/i },
    { jenis: 'Kokurikuler', re: /\b(kokurikuler|projek\s+profil|7\s+kebiasaan|modul\s+p5)\b/i },
    { jenis: 'Jurnal & Refleksi', re: /\b(jurnal\s+(mengajar|harian|guru)|refleksi\s+pembelajaran|agenda\s+mengajar)\b/i },
    { jenis: 'Modul Ajar', re: /\b(modul\s+ajar|rpp\+?|rencana\s+pelaksanaan\s+pembelajaran|deep\s+learning|pembelajaran\s+mendalam)\b/i }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function decodeXmlEntities(s) {
    return String(s || '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 10)); })
      .replace(/&amp;/g, '&');
  }

  function cleanTitleFromFilename(fileName) {
    var base = String(fileName || 'Perangkat Ajar')
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return base || 'Perangkat Ajar Impor';
  }

  function inferFaseFromKelas(kelas) {
    var k = String(kelas || '').trim();
    if (/^(I|II|1|2)$/i.test(k) || k.indexOf('Fase A') >= 0) return 'Fase A (SD 1-2)';
    if (/^(III|IV|3|4)$/i.test(k) || k.indexOf('Fase B') >= 0) return 'Fase B (SD 3-4)';
    if (/^(V|VI|5|6)$/i.test(k) || k.indexOf('Fase C') >= 0) return 'Fase C (SD 5-6)';
    if (/^(VII|VIII|IX|7|8|9)$/i.test(k) || k.indexOf('Fase D') >= 0) return 'Fase D (SMP 7-9)';
    if (/^(X|10)$/i.test(k) || k.indexOf('Fase E') >= 0) return 'Fase E (SMA 10)';
    if (/^(XI|XII|11|12)$/i.test(k) || k.indexOf('Fase F') >= 0) return 'Fase F (SMA 11-12)';
    return 'Fase D (Kurikulum Merdeka)';
  }

  function detectMetadata(fileName, extractedText, defaultMapel) {
    var rawName = cleanTitleFromFilename(fileName);
    var sample = (rawName + '\n' + String(extractedText || '').slice(0, 3500)).replace(/[_]+/g, ' ');

    var jenis = 'Modul Ajar';
    for (var ti = 0; ti < TYPE_RULES.length; ti++) {
      if (TYPE_RULES[ti].re.test(rawName)) { jenis = TYPE_RULES[ti].jenis; break; }
    }
    if (jenis === 'Modul Ajar') {
      for (var ti2 = 0; ti2 < TYPE_RULES.length; ti2++) {
        if (TYPE_RULES[ti2].re.test(sample)) { jenis = TYPE_RULES[ti2].jenis; break; }
      }
    }

    var mapel = defaultMapel && defaultMapel !== 'ALL' ? defaultMapel : '';
    if (!mapel) {
      for (var mi = 0; mi < MAPEL_RULES.length; mi++) {
        if (MAPEL_RULES[mi].re.test(rawName)) { mapel = MAPEL_RULES[mi].mapel; break; }
      }
    }
    if (!mapel) {
      for (var mi2 = 0; mi2 < MAPEL_RULES.length; mi2++) {
        if (MAPEL_RULES[mi2].re.test(sample)) { mapel = MAPEL_RULES[mi2].mapel; break; }
      }
    }
    if (!mapel) mapel = 'Bahasa Indonesia';

    var kelas = 'VII';
    if (/\b(kelas|kls)\s*(ix|9)\b|\bix\b/i.test(sample)) kelas = 'IX';
    else if (/\b(kelas|kls)\s*(viii|8)\b|\bviii\b/i.test(sample)) kelas = 'VIII';
    else if (/\b(kelas|kls)\s*(vii|7)\b|\bvii\b/i.test(sample)) kelas = 'VII';
    else if (/\bfase\s*a\b|\bkelas\s*[12]\b/i.test(sample)) kelas = 'Fase A (I-II)';
    else if (/\bfase\s*b\b|\bkelas\s*[34]\b/i.test(sample)) kelas = 'Fase B (III-IV)';
    else if (/\bfase\s*c\b|\bkelas\s*[56]\b/i.test(sample)) kelas = 'Fase C (V-VI)';
    else if (/\bfase\s*e\b|\bkelas\s*(10|x)\b/i.test(sample)) kelas = 'Fase E (X)';
    else if (/\bfase\s*f\b|\bkelas\s*(11|12|xi|xii)\b/i.test(sample)) kelas = 'Fase F (XI-XII)';

    var sem = 'I & II (Ganjil & Genap)';
    if (/\b(semester\s*(2|ii|genap)|genap)\b/i.test(sample)) sem = 'II (Genap)';
    else if (/\b(semester\s*(1|i\b|ganjil)|ganjil)\b/i.test(sample)) sem = 'I (Ganjil)';

    var jpM = sample.match(/(\d+\s*x\s*\d+\s*(?:menit|mnt)|\d+\s*JP(?:\s*\([^)]+\))?)/i);
    var alokasi = jpM ? jpM[1] : (jenis === 'Prota' ? '1 Tahun Pelajaran' : (jenis === 'Promes' ? '1 Semester' : '2 x 40 Menit'));

    var lines = String(extractedText || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var firstHeading = '';
    for (var li = 0; li < Math.min(8, lines.length); li++) {
      var cand = lines[li].replace(/^#+\s*/, '').trim();
      if (cand.length >= 6 && cand.length <= 130 && !/^(page|hal|sheet:|\d+)$/i.test(cand)) {
        firstHeading = cand;
        break;
      }
    }

    var judul = cleanTitleFromFilename(rawName);
    if (judul.length < 6 && firstHeading) judul = firstHeading;

    var babM = sample.match(/\b(bab\s*\d+[^,\n]{0,50}|materi\s*[:\-]\s*[^\n]{3,50})/i);
    var bab = babM ? babM[1].trim() : (jenis + ' — ' + mapel);

    return {
      judul: judul,
      mapel: mapel,
      jenisDokumen: jenis,
      kelas: kelas,
      fase: inferFaseFromKelas(kelas),
      semester: sem,
      alokasiWaktu: alokasi,
      bab: bab
    };
  }

  function linesToBlocks(lines) {
    var blocks = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = String(lines[i] || '').replace(/\s+/g, ' ').trim();
      if (!ln) continue;
      if (/^#{1,3}\s+/.test(ln)) {
        blocks.push({ type: 'heading', text: ln.replace(/^#+\s+/, '').trim() });
      } else if (/^([A-Z]\.|BAB\s+\d+|I{1,3}V?\.|BAGIAN\s+[A-Z0-9])/i.test(ln) && ln.length <= 95 && ln === ln.toUpperCase()) {
        blocks.push({ type: 'heading', text: ln });
      } else if (/^(?:[-*•▪●]|(?:\d{1,2}|[a-z])[.)])\s+/.test(ln)) {
        blocks.push({ type: 'listItem', text: ln.replace(/^(?:[-*•▪●])\s+/, '').trim() });
      } else {
        blocks.push({ type: 'paragraph', text: ln });
      }
    }
    return blocks;
  }

  function summarizeBlocks(blocks, fallbackTitle) {
    var parts = [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b) continue;
      if (b.type === 'paragraph' || b.type === 'listItem' || b.type === 'heading') {
        if (b.text) parts.push(b.text);
      } else if (b.type === 'table' && Array.isArray(b.rows)) {
        parts.push('[Tabel ' + b.rows.length + ' baris]');
      }
      if (parts.join(' ').length >= 220) break;
    }
    var txt = parts.join(' ').trim() || fallbackTitle || 'Perangkat ajar hasil impor';
    return txt.length > 220 ? (txt.slice(0, 217) + '...') : txt;
  }

  function sanitizeSheetRows(rawRows, maxRows) {
    var limit = maxRows || 350;
    var cleaned = [];
    var maxCols = 0;
    for (var r = 0; r < rawRows.length && cleaned.length < limit; r++) {
      var row = Array.isArray(rawRows[r]) ? rawRows[r] : [];
      var vals = [];
      var lastNonEmpty = -1;
      for (var c = 0; c < row.length; c++) {
        var v = row[c] === null || row[c] === undefined ? '' : String(row[c]).trim();
        vals.push(v);
        if (v !== '') lastNonEmpty = c;
      }
      if (lastNonEmpty < 0) continue;
      vals = vals.slice(0, lastNonEmpty + 1);
      if (vals.length > maxCols) maxCols = vals.length;
      cleaned.push(vals);
    }
    if (!cleaned.length || !maxCols) return null;
    maxCols = Math.min(maxCols, 18);
    var tableRows = cleaned.map(function (row, idx) {
      var out = [];
      for (var c = 0; c < maxCols; c++) {
        var txt = row[c] || '';
        out.push(idx === 0 ? { t: txt || ('Kolom ' + (c + 1)), h: true } : txt);
      }
      return out;
    });
    return {
      cols: maxCols,
      rows: tableRows,
      truncated: rawRows.length > limit
    };
  }

  function extractCsvRows(text) {
    var raw = String(text || '').replace(/^\uFEFF/, '');
    var firstLine = (raw.split(/\r?\n/)[0] || '');
    var semiCount = (firstLine.match(/;/g) || []).length;
    var commaCount = (firstLine.match(/,/g) || []).length;
    var delim = semiCount > commaCount ? ';' : ',';
    var rows = [];
    var curRow = [];
    var curField = '';
    var inQuotes = false;
    for (var i = 0; i < raw.length; i++) {
      var ch = raw[i];
      if (inQuotes) {
        if (ch === '"') {
          if (raw[i + 1] === '"') { curField += '"'; i++; }
          else inQuotes = false;
        } else {
          curField += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        curRow.push(curField);
        curField = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && raw[i + 1] === '\n') i++;
        curRow.push(curField);
        rows.push(curRow);
        curRow = [];
        curField = '';
      } else {
        curField += ch;
      }
    }
    if (curField !== '' || curRow.length) {
      curRow.push(curField);
      rows.push(curRow);
    }
    return rows;
  }

  function parseCsvString(text, fileName, opts) {
    var rows = extractCsvRows(text);
    var tbl = sanitizeSheetRows(rows, 350);
    var blocks = [];
    var rawLines = [];
    if (tbl) {
      blocks.push({ type: 'heading', text: 'Data Tabel CSV: ' + cleanTitleFromFilename(fileName) });
      blocks.push({ type: 'table', cols: tbl.cols, rows: tbl.rows });
      if (tbl.truncated) blocks.push({ type: 'paragraph', text: 'Catatan: Baris dibatasi 350 baris pertama untuk menjaga performa simpan.' });
      for (var i = 0; i < Math.min(20, tbl.rows.length); i++) {
        rawLines.push(tbl.rows[i].map(function (c) { return (c && typeof c === 'object') ? c.t : String(c || ''); }).join(' | '));
      }
    } else {
      blocks = linesToBlocks(String(text || '').split(/\r?\n/));
      rawLines = String(text || '').split(/\r?\n/).slice(0, 20);
    }
    var meta = detectMetadata(fileName, rawLines.join('\n'), opts && opts.defaultMapel);
    return {
      ok: true,
      format: 'CSV',
      sourceFile: fileName,
      doc: Object.assign({}, meta, {
        ringkasan: summarizeBlocks(blocks, meta.judul),
        blocks: blocks
      }),
      stats: { tables: tbl ? 1 : 0, lines: rawLines.length, rows: tbl ? tbl.rows.length : 0 }
    };
  }

  function ensureLib(key) {
    if (key === 'xlsx' && global.XLSX) return Promise.resolve();
    if (key === 'jszip' && global.JSZip) return Promise.resolve();
    if (key === 'pdfjs' && global.pdfjsLib) return Promise.resolve();
    if (typeof global.SELoadLibs === 'function') {
      return global.SELoadLibs([key]).then(function () {
        if (key === 'xlsx' && !global.XLSX) throw new Error('Pustaka Excel (xlsx.full.min.js) belum termuat.');
        if (key === 'jszip' && !global.JSZip) throw new Error('Pustaka ZIP/DOCX (jszip.min.js) belum termuat.');
        if (key === 'pdfjs' && !global.pdfjsLib) throw new Error('Pustaka PDF (pdf.min.js) belum termuat.');
      });
    }
    return Promise.reject(new Error('Loader pustaka "' + key + '" tidak tersedia.'));
  }

  function parseExcelArrayBuffer(buf, fileName, opts) {
    return ensureLib('xlsx').then(function () {
      var u8 = new Uint8Array(buf);
      var wb = global.XLSX.read(u8, { type: 'array' });
      var blocks = [];
      var rawLines = [];
      var tableCount = 0;
      var totalRows = 0;

      (wb.SheetNames || []).forEach(function (sheetName) {
        var ws = wb.Sheets[sheetName];
        if (!ws) return;
        var rows = global.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        var tbl = sanitizeSheetRows(rows, 350);
        if (!tbl) return;
        blocks.push({ type: 'heading', text: 'Sheet: ' + sheetName });
        blocks.push({ type: 'table', cols: tbl.cols, rows: tbl.rows });
        if (tbl.truncated) {
          blocks.push({ type: 'paragraph', text: 'Catatan sheet "' + sheetName + '": menampilkan 350 baris pertama.' });
        }
        tableCount++;
        totalRows += tbl.rows.length;
        for (var i = 0; i < Math.min(20, tbl.rows.length); i++) {
          rawLines.push(tbl.rows[i].map(function (c) { return (c && typeof c === 'object') ? c.t : String(c || ''); }).join(' | '));
        }
      });

      if (!blocks.length) {
        throw new Error('Workbook Excel tidak memiliki baris data yang dapat dibaca.');
      }

      var meta = detectMetadata(fileName, rawLines.join('\n'), opts && opts.defaultMapel);
      return {
        ok: true,
        format: 'EXCEL',
        sourceFile: fileName,
        doc: Object.assign({}, meta, {
          ringkasan: summarizeBlocks(blocks, meta.judul),
          blocks: blocks
        }),
        stats: { sheets: (wb.SheetNames || []).length, tables: tableCount, rows: totalRows }
      };
    });
  }

  function extractTextFromParagraphXml(pXml) {
    var txt = pXml
      .replace(/<w:tab\b[^>]*\/?>/gi, '\t')
      .replace(/<w:br\b[^>]*\/?>/gi, ' ')
      .replace(/<w:cr\b[^>]*\/?>/gi, ' ');
    var parts = [];
    var re = /<w:t(?:\s+[^>]*)?>([\s\S]*?)<\/w:t>/gi;
    var m;
    while ((m = re.exec(txt)) !== null) parts.push(decodeXmlEntities(m[1]));
    return parts.join('').replace(/\s+/g, ' ').trim();
  }

  function parseDocxDocumentXml(xmlStr) {
    var blocks = [];
    var rawLines = [];
    var tableCount = 0;

    if (typeof global.DOMParser === 'function') {
      try {
        var parser = new global.DOMParser();
        var xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
        var body = xmlDoc.getElementsByTagName('w:body')[0] || xmlDoc.getElementsByTagNameNS('*', 'body')[0];
        if (body) {
          var children = body.childNodes || [];
          for (var i = 0; i < children.length; i++) {
            var ch = children[i];
            if (!ch || ch.nodeType !== 1) continue;
            var ln = ch.localName || ch.nodeName.replace(/^.*:/, '');
            if (ln === 'p') {
              var txt = '';
              var tNodes = ch.getElementsByTagName('w:t');
              if (!tNodes.length) tNodes = ch.getElementsByTagNameNS('*', 't');
              for (var ti = 0; ti < tNodes.length; ti++) txt += (tNodes[ti].textContent || '');
              txt = txt.replace(/\s+/g, ' ').trim();
              if (!txt) continue;
              rawLines.push(txt);
              var pStyle = ch.getElementsByTagName('w:pStyle')[0] || ch.getElementsByTagNameNS('*', 'pStyle')[0];
              var sVal = pStyle ? (pStyle.getAttribute('w:val') || pStyle.getAttribute('val') || '') : '';
              var isList = (ch.getElementsByTagName('w:numPr').length > 0 || ch.getElementsByTagNameNS('*', 'numPr').length > 0);
              if (/heading|title|judul/i.test(sVal)) blocks.push({ type: 'heading', text: txt });
              else if (isList) blocks.push({ type: 'listItem', text: txt });
              else blocks.push({ type: 'paragraph', text: txt });
            } else if (ln === 'tbl') {
              var trNodes = ch.getElementsByTagName('w:tr');
              if (!trNodes.length) trNodes = ch.getElementsByTagNameNS('*', 'tr');
              var rawTblRows = [];
              for (var r = 0; r < trNodes.length && r < 280; r++) {
                var tcNodes = trNodes[r].getElementsByTagName('w:tc');
                if (!tcNodes.length) tcNodes = trNodes[r].getElementsByTagNameNS('*', 'tc');
                var rowVals = [];
                for (var c = 0; c < tcNodes.length; c++) {
                  var pInCell = tcNodes[c].getElementsByTagName('w:p');
                  if (!pInCell.length) pInCell = tcNodes[c].getElementsByTagNameNS('*', 'p');
                  var cParts = [];
                  for (var cp = 0; cp < pInCell.length; cp++) {
                    var sub = '';
                    var ts = pInCell[cp].getElementsByTagName('w:t');
                    if (!ts.length) ts = pInCell[cp].getElementsByTagNameNS('*', 't');
                    for (var k = 0; k < ts.length; k++) sub += (ts[k].textContent || '');
                    sub = sub.trim();
                    if (sub) cParts.push(sub);
                  }
                  var cTxt = cParts.join('\n').trim();
                  rowVals.push(cTxt);
                }
                if (rowVals.some(function (x) { return x !== ''; })) rawTblRows.push(rowVals);
              }
              var tbl = sanitizeSheetRows(rawTblRows, 280);
              if (tbl) {
                blocks.push({ type: 'table', cols: tbl.cols, rows: tbl.rows });
                tableCount++;
                rawLines.push(tbl.rows[0].map(function (c) { return c.t || ''; }).join(' | '));
              }
            }
          }
          return { blocks: blocks, rawText: rawLines.join('\n'), tableCount: tableCount };
        }
      } catch (e) {}
    }

    // Fallback regex parser (bekerja penuh juga di Node VM tanpa DOMParser)
    var bodyM = xmlStr.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/i);
    var bodyXml = bodyM ? bodyM[1] : xmlStr;
    var tokenRe = /(<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>)/gi;
    var tm;
    while ((tm = tokenRe.exec(bodyXml)) !== null) {
      var tok = tm[1];
      if (tok.slice(0, 6).toLowerCase() === '<w:tbl') {
        var trRe = /<w:tr\b[\s\S]*?<\/w:tr>/gi;
        var tblRows = [];
        var trM;
        while ((trM = trRe.exec(tok)) !== null && tblRows.length < 280) {
          var tcRe = /<w:tc\b[\s\S]*?<\/w:tc>/gi;
          var rVals = [];
          var tcM;
          while ((tcM = tcRe.exec(trM[0])) !== null) {
            var pRe2 = /<w:p\b[\s\S]*?<\/w:p>/gi;
            var pList = [];
            var pm2;
            while ((pm2 = pRe2.exec(tcM[0])) !== null) {
              var pt = extractTextFromParagraphXml(pm2[0]);
              if (pt) pList.push(pt);
            }
            rVals.push(pList.join('\n'));
          }
          if (rVals.some(function (x) { return x !== ''; })) tblRows.push(rVals);
        }
        var normTbl = sanitizeSheetRows(tblRows, 280);
        if (normTbl) {
          blocks.push({ type: 'table', cols: normTbl.cols, rows: normTbl.rows });
          tableCount++;
          rawLines.push(normTbl.rows[0].map(function (c) { return c.t || ''; }).join(' | '));
        }
      } else {
        var pTxt = extractTextFromParagraphXml(tok);
        if (!pTxt) continue;
        rawLines.push(pTxt);
        if (/w:val="(?:Heading|Title|Judul)/i.test(tok)) blocks.push({ type: 'heading', text: pTxt });
        else if (/<w:numPr\b/i.test(tok)) blocks.push({ type: 'listItem', text: pTxt });
        else blocks.push({ type: 'paragraph', text: pTxt });
      }
    }
    return { blocks: blocks, rawText: rawLines.join('\n'), tableCount: tableCount };
  }

  function stripHtmlTags(s) {
    return decodeXmlEntities(String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  }

  function parseHtmlDocString(htmlStr, fileName, opts) {
    var blocks = [];
    var rawLines = [];
    var tableCount = 0;
    var bodyM = String(htmlStr || '').match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    var src = bodyM ? bodyM[1] : String(htmlStr || '');
    var tokenRe = /(<table\b[\s\S]*?<\/table>|<h[1-6]\b[\s\S]*?<\/h[1-6]>|<li\b[\s\S]*?<\/li>|<p\b[\s\S]*?<\/p>)/gi;
    var m;
    while ((m = tokenRe.exec(src)) !== null) {
      var chunk = m[1];
      if (/^<table/i.test(chunk)) {
        var trRe = /<tr\b[\s\S]*?<\/tr>/gi;
        var rows = [];
        var rm;
        while ((rm = trRe.exec(chunk)) !== null && rows.length < 280) {
          var cellRe = /<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
          var rVals = [];
          var cm;
          while ((cm = cellRe.exec(rm[0])) !== null) rVals.push(stripHtmlTags(cm[1]));
          if (rVals.some(function (x) { return x !== ''; })) rows.push(rVals);
        }
        var normTbl = sanitizeSheetRows(rows, 280);
        if (normTbl) {
          blocks.push({ type: 'table', cols: normTbl.cols, rows: normTbl.rows });
          tableCount++;
          rawLines.push(normTbl.rows[0].map(function (c) { return c.t || ''; }).join(' | '));
        }
      } else if (/^<h[1-6]/i.test(chunk)) {
        var ht = stripHtmlTags(chunk);
        if (ht) { blocks.push({ type: 'heading', text: ht }); rawLines.push(ht); }
      } else if (/^<li/i.test(chunk)) {
        var lt = stripHtmlTags(chunk);
        if (lt) { blocks.push({ type: 'listItem', text: lt }); rawLines.push(lt); }
      } else {
        var pt = stripHtmlTags(chunk);
        if (pt) { blocks.push({ type: 'paragraph', text: pt }); rawLines.push(pt); }
      }
    }
    var meta = detectMetadata(fileName, rawLines.join('\n'), opts && opts.defaultMapel);
    return {
      ok: true,
      format: 'WORD HTML',
      sourceFile: fileName,
      doc: Object.assign({}, meta, {
        ringkasan: summarizeBlocks(blocks, meta.judul),
        blocks: blocks
      }),
      stats: { tables: tableCount, blocks: blocks.length }
    };
  }

  function parseDocxArrayBuffer(buf, fileName, opts) {
    var u8 = new Uint8Array(buf);
    if (u8.length >= 4 && u8[0] === 0xD0 && u8[1] === 0xCF && u8[2] === 0x11 && u8[3] === 0xE0) {
      return Promise.reject(new Error('File "' + fileName + '" berformat .doc biner lama (Word 97-2003). Harap buka di Word/LibreOffice lalu Simpan Sebagai .docx atau .pdf terlebih dahulu.'));
    }
    var isZip = u8.length >= 2 && u8[0] === 0x50 && u8[1] === 0x4B;
    if (!isZip) {
      var headStr = '';
      try {
        for (var i = 0; i < Math.min(400, u8.length); i++) headStr += String.fromCharCode(u8[i]);
      } catch (e) {}
      if (/<html|<body|xmlns:w=|<table/i.test(headStr)) {
        var textHtml = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(u8) : headStr;
        return Promise.resolve(parseHtmlDocString(textHtml, fileName, opts));
      }
    }

    return ensureLib('jszip').then(function () {
      return global.JSZip.loadAsync(buf).then(function (zip) {
        var entry = zip.file('word/document.xml');
        if (!entry) throw new Error('Berkas word/document.xml tidak ditemukan dalam file DOCX.');
        return entry.async('string');
      }).then(function (xmlStr) {
        var parsed = parseDocxDocumentXml(xmlStr);
        if (!parsed.blocks.length) throw new Error('Tidak ditemukan paragraf atau tabel di dalam file DOCX.');
        var meta = detectMetadata(fileName, parsed.rawText, opts && opts.defaultMapel);
        return {
          ok: true,
          format: 'DOCX',
          sourceFile: fileName,
          doc: Object.assign({}, meta, {
            ringkasan: summarizeBlocks(parsed.blocks, meta.judul),
            blocks: parsed.blocks
          }),
          stats: { tables: parsed.tableCount, blocks: parsed.blocks.length }
        };
      });
    });
  }

  function reconstructPdfPageLines(items) {
    var positioned = [];
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !it.str) continue;
      var tr = it.transform || [1, 0, 0, 1, 0, 0];
      positioned.push({
        str: String(it.str),
        x: Number(tr[4] || 0),
        y: Number(tr[5] || 0),
        eol: Boolean(it.hasEOL)
      });
    }
    positioned.sort(function (a, b) {
      if (Math.abs(b.y - a.y) > 3.2) return b.y - a.y;
      return a.x - b.x;
    });
    var lines = [];
    var cur = '';
    var curY = null;
    for (var j = 0; j < positioned.length; j++) {
      var p = positioned[j];
      if (curY === null || Math.abs(p.y - curY) > 3.2) {
        if (cur.trim()) lines.push(cur.trim());
        cur = p.str;
        curY = p.y;
      } else {
        cur += (cur && !/\s$/.test(cur) && !/^\s/.test(p.str) ? ' ' : '') + p.str;
      }
      if (p.eol && cur.trim()) {
        lines.push(cur.trim());
        cur = '';
        curY = null;
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines;
  }

  function parsePdfArrayBuffer(buf, fileName, opts) {
    return ensureLib('pdfjs').then(function () {
      var lib = global.pdfjsLib;
      if (lib.GlobalWorkerOptions && !lib.GlobalWorkerOptions.workerSrc) {
        lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      }
      var dataCopy = new Uint8Array(buf);
      function loadWithFallback() {
        try {
          var task = lib.getDocument({ data: dataCopy.slice ? dataCopy.slice(0) : new Uint8Array(dataCopy) });
          return task.promise.catch(function () {
            return lib.getDocument({ data: dataCopy.slice ? dataCopy.slice(0) : new Uint8Array(dataCopy), disableWorker: true }).promise;
          });
        } catch (err) {
          return lib.getDocument({ data: dataCopy, disableWorker: true }).promise;
        }
      }

      return loadWithFallback().then(function (pdfDoc) {
        var total = pdfDoc.numPages || 1;
        var maxPages = Math.min(total, 40);
        var allLines = [];
        var pChain = Promise.resolve();
        for (var p = 1; p <= maxPages; p++) {
          (function (pageNum) {
            pChain = pChain.then(function () {
              return pdfDoc.getPage(pageNum).then(function (page) {
                return page.getTextContent();
              }).then(function (tc) {
                var pLines = reconstructPdfPageLines(tc && tc.items);
                if (pLines.length) {
                  if (maxPages > 1) allLines.push('# Halaman ' + pageNum);
                  for (var k = 0; k < pLines.length; k++) allLines.push(pLines[k]);
                }
              });
            });
          })(p);
        }
        return pChain.then(function () {
          var blocks = linesToBlocks(allLines);
          if (!blocks.length) {
            throw new Error('PDF "' + fileName + '" tidak mengandung teks yang dapat diekstrak (kemungkinan PDF hasil scan gambar tanpa OCR).');
          }
          if (total > maxPages) {
            blocks.push({ type: 'paragraph', text: 'Catatan: Ekstraksi menampilkan ' + maxPages + ' dari ' + total + ' halaman PDF.' });
          }
          var rawText = allLines.join('\n');
          var meta = detectMetadata(fileName, rawText, opts && opts.defaultMapel);
          return {
            ok: true,
            format: 'PDF',
            sourceFile: fileName,
            doc: Object.assign({}, meta, {
              ringkasan: summarizeBlocks(blocks, meta.judul),
              blocks: blocks
            }),
            stats: { pages: total, extractedPages: maxPages, lines: allLines.length, blocks: blocks.length }
          };
        });
      });
    });
  }

  function parseTextOrJsonString(text, fileName, opts) {
    var ext = String(fileName || '').split('.').pop().toLowerCase();
    if (ext === 'json') {
      var parsed = JSON.parse(text);
      var arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.custom) ? parsed.custom : (Array.isArray(parsed.documents) ? parsed.documents : [parsed]));
      var docObj = arr[0];
      if (!docObj || !docObj.judul) throw new Error('Format JSON tidak memiliki properti perangkat ajar (judul).');
      return {
        ok: true,
        format: 'JSON',
        sourceFile: fileName,
        doc: Object.assign({
          mapel: (opts && opts.defaultMapel && opts.defaultMapel !== 'ALL') ? opts.defaultMapel : (docObj.mapel || 'Bahasa Indonesia'),
          kelas: docObj.kelas || 'VII',
          fase: docObj.fase || inferFaseFromKelas(docObj.kelas || 'VII'),
          jenisDokumen: docObj.jenisDokumen || 'Modul Ajar',
          bab: docObj.bab || 'Perangkat Impor',
          semester: docObj.semester || 'I (Ganjil)',
          alokasiWaktu: docObj.alokasiWaktu || '12 JP',
          ringkasan: docObj.ringkasan || docObj.judul,
          blocks: Array.isArray(docObj.blocks) ? docObj.blocks : []
        }, docObj),
        stats: { blocks: Array.isArray(docObj.blocks) ? docObj.blocks.length : 0 }
      };
    }
    var lines = String(text || '').split(/\r?\n/);
    var blocks = linesToBlocks(lines);
    if (!blocks.length) throw new Error('Berkas teks kosong.');
    var meta = detectMetadata(fileName, text, opts && opts.defaultMapel);
    return {
      ok: true,
      format: 'TEKS',
      sourceFile: fileName,
      doc: Object.assign({}, meta, {
        ringkasan: summarizeBlocks(blocks, meta.judul),
        blocks: blocks
      }),
      stats: { lines: lines.length, blocks: blocks.length }
    };
  }

  function parseArrayBuffer(buf, fileName, opts) {
    var name = String(fileName || 'dokumen');
    var ext = name.split('.').pop().toLowerCase();
    if (ext === 'pdf') return parsePdfArrayBuffer(buf, name, opts);
    if (ext === 'docx' || ext === 'doc') return parseDocxArrayBuffer(buf, name, opts);
    if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') return parseExcelArrayBuffer(buf, name, opts);
    var text = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(new Uint8Array(buf)) : '';
    if (ext === 'csv') return Promise.resolve(parseCsvString(text, name, opts));
    if (ext === 'txt' || ext === 'md' || ext === 'json') return Promise.resolve(parseTextOrJsonString(text, name, opts));
    return Promise.reject(new Error('Format "' + ext + '" belum didukung. Gunakan PDF (.pdf), Word (.docx), Excel (.xlsx/.xls/.csv), Teks (.txt/.md), atau JSON.'));
  }

  function parseFile(file, opts) {
    if (!file) return Promise.reject(new Error('File tidak valid.'));
    var readerPromise = typeof file.arrayBuffer === 'function'
      ? file.arrayBuffer()
      : new Promise(function (resolve, reject) {
          var r = new FileReader();
          r.onload = function () { resolve(r.result); };
          r.onerror = function () { reject(new Error('Gagal membaca berkas: ' + file.name)); };
          r.readAsArrayBuffer(file);
        });
    return readerPromise.then(function (buf) {
      return parseArrayBuffer(buf, file.name, opts);
    });
  }

  function renderInlinePanel(container, opts) {
    if (!container) return;
    opts = opts || {};
    var scope = opts.scope || 'simpro_default';
    var sch = opts.sch || {};
    var queue = [];

    function selectOpts(list, curVal) {
      var arr = list.slice();
      if (curVal && arr.indexOf(curVal) === -1) arr.unshift(curVal);
      return arr.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === curVal ? ' selected' : '') + '>' + esc(v) + '</option>';
      }).join('');
    }

    container.innerHTML =
      '<div class="imp-shell" style="display:flex;flex-direction:column;gap:14px;">' +
      '<div class="sub-card" style="background:color-mix(in srgb,var(--accent) 7%,var(--surface-soft));border-color:var(--border-strong);">' +
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">' +
      '<div><strong>Pusat Impor Perangkat Ajar Semua Mapel (Standar Kemendikdasmen)</strong>' +
      '<p style="font-size:0.8rem;color:var(--text-muted);margin:3px 0 0;">Mendukung <strong>PDF (.pdf)</strong>, <strong>Word (.docx / HTML .doc)</strong>, <strong>Excel (.xlsx / .xls / .csv)</strong> &amp; <strong>JSON</strong> untuk <strong>CP (BSKAP 046/2025)</strong>, <strong>ATP</strong>, <strong>KKTP</strong>, <strong>Prota</strong>, <strong>Promes</strong>, <strong>Modul Ajar/RPP+</strong>, <strong>LKPD</strong>, <strong>Asesmen</strong> &amp; <strong>KKA 127/2025</strong>.</p></div>' +
      '<span class="badge">Semua Mapel • Offline Ready</span>' +
      '</div></div>' +
      '<label id="imp_dropzone" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px 16px;border:2px dashed var(--border-strong);border-radius:16px;background:var(--surface-soft);cursor:pointer;text-align:center;">' +
      '<div style="font-size:1rem;font-weight:800;color:var(--accent);">Pilih atau Seret Dokumen PDF / DOCX / Excel (.xlsx/.csv) ke Sini</div>' +
      '<div style="font-size:0.8rem;color:var(--text-muted);">Bisa pilih banyak file sekaligus (ATP, CP, KKTP, Prota, Promes, Modul Ajar dari semua mapel).</div>' +
      '<span class="btn-primary btn-sm" style="margin-top:4px;">+ Pilih Berkas Perangkat Ajar</span>' +
      '<input type="file" id="imp_files" multiple accept=".pdf,.docx,.doc,.xlsx,.xls,.csv,.txt,.md,.json" style="display:none;" />' +
      '</label>' +
      '<div id="imp_status" style="font-size:0.8rem;color:var(--text-muted);"></div>' +
      '<div id="imp_queue_host"></div>' +
      '</div>';

    var dropEl = container.querySelector('#imp_dropzone');
    var fileInp = container.querySelector('#imp_files');
    var statusEl = container.querySelector('#imp_status');
    var queueHost = container.querySelector('#imp_queue_host');

    function redrawQueue() {
      if (!queue.length) {
        queueHost.innerHTML = '';
        return;
      }
      queueHost.innerHTML =
        '<div class="panel-card" style="padding:14px;">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">' +
        '<strong>Antrean Pratinjau Impor (' + queue.length + ' Dokumen Siap Disimpan)</strong>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
        '<select id="imp_batch_mapel" class="select" style="width:auto;padding:5px 8px;font-size:0.78rem;"><option value="">Terapkan Mapel ke Semua...</option>' + selectOpts(KEMENDIKDASMEN_MAPELS, '') + '</select>' +
        '<button type="button" class="btn-outline btn-sm" id="imp_clear_q">Kosongkan</button>' +
        '<button type="button" class="btn-primary btn-sm" id="imp_save_all">Simpan Semua (' + queue.length + ') ke Gudang Perangkat</button>' +
        '</div></div>' +
        queue.map(function (item, idx) {
          var d = item.doc;
          return '<div class="sub-card" style="margin-bottom:10px;padding:12px;" data-q-idx="' + idx + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            '<span class="badge">' + esc(item.format) + '</span>' +
            '<span style="font-size:0.76rem;color:var(--text-muted);">Sumber: <code>' + esc(item.sourceFile) + '</code> &bull; ' + (d.blocks ? d.blocks.length : 0) + ' blok konten</span>' +
            '</div>' +
            '<button type="button" class="btn-danger btn-sm" data-q-del="' + idx + '">Hapus dari Antrean</button>' +
            '</div>' +
            '<div class="grid-3">' +
            '<div class="field-group"><label class="field-label">Judul Dokumen</label><input class="input" data-q-field="judul" data-q-idx="' + idx + '" value="' + esc(d.judul) + '" /></div>' +
            '<div class="field-group"><label class="field-label">Mata Pelajaran (Semua Mapel)</label><select class="select" data-q-field="mapel" data-q-idx="' + idx + '">' + selectOpts(KEMENDIKDASMEN_MAPELS, d.mapel) + '</select></div>' +
            '<div class="field-group"><label class="field-label">Jenis Perangkat</label><select class="select" data-q-field="jenisDokumen" data-q-idx="' + idx + '">' + selectOpts(KEMENDIKDASMEN_TYPES, d.jenisDokumen) + '</select></div>' +
            '</div>' +
            '<div class="grid-3">' +
            '<div class="field-group"><label class="field-label">Kelas / Fase</label><select class="select" data-q-field="kelas" data-q-idx="' + idx + '">' + selectOpts(KEMENDIKDASMEN_CLASSES, d.kelas) + '</select></div>' +
            '<div class="field-group"><label class="field-label">Semester</label><input class="input" data-q-field="semester" data-q-idx="' + idx + '" value="' + esc(d.semester || 'I & II') + '" /></div>' +
            '<div class="field-group"><label class="field-label">Alokasi Waktu</label><input class="input" data-q-field="alokasiWaktu" data-q-idx="' + idx + '" value="' + esc(d.alokasiWaktu || '-') + '" /></div>' +
            '</div>' +
            '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:4px;background:var(--surface);padding:8px 10px;border-radius:8px;border:1px solid var(--border);">' +
            '<strong>Pratinjau Ekstraksi:</strong> ' + esc(d.ringkasan) + '</div>' +
            '</div>';
        }).join('') +
        '</div>';

      queueHost.querySelectorAll('[data-q-field]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var idx = parseInt(inp.getAttribute('data-q-idx'), 10);
          var f = inp.getAttribute('data-q-field');
          if (!queue[idx]) return;
          queue[idx].doc[f] = inp.value;
          if (f === 'kelas') queue[idx].doc.fase = inferFaseFromKelas(inp.value);
        });
      });

      queueHost.querySelectorAll('[data-q-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = parseInt(b.getAttribute('data-q-del'), 10);
          queue.splice(idx, 1);
          redrawQueue();
        });
      });

      var batchSel = queueHost.querySelector('#imp_batch_mapel');
      if (batchSel) {
        batchSel.addEventListener('change', function () {
          if (!batchSel.value) return;
          queue.forEach(function (qItem) { qItem.doc.mapel = batchSel.value; });
          redrawQueue();
        });
      }

      var clrBtn = queueHost.querySelector('#imp_clear_q');
      if (clrBtn) clrBtn.addEventListener('click', function () { queue = []; redrawQueue(); });

      var saveAllBtn = queueHost.querySelector('#imp_save_all');
      if (saveAllBtn) {
        saveAllBtn.addEventListener('click', function () {
          if (!global.BinDeepLearningModule || typeof global.BinDeepLearningModule.saveDoc !== 'function') {
            if (global.SimUI) global.SimUI.toast('Gagal', 'Pustaka Deep Learning belum siap.', 'ERROR');
            return;
          }
          var savedCodes = [];
          queue.forEach(function (item) {
            var d = item.doc;
            var res = global.BinDeepLearningModule.saveDoc(scope, Object.assign({}, d, {
              penyusunNama: (sch && (sch.teacher_name || sch.teacherName)) || d.penyusunNama || '',
              penyusunNip: (sch && (sch.teacher_nip || sch.teacherNip)) || d.penyusunNip || ''
            }));
            if (res && res.ok) savedCodes.push(res.kodeDokumen);
          });
          queue = [];
          redrawQueue();
          statusEl.innerHTML = '<span style="color:var(--ok);font-weight:700;">' + savedCodes.length + ' perangkat ajar (' + esc(savedCodes.join(', ')) + ') tersimpan ke Bank Perangkat Terpadu!</span>';
          if (global.SimUI) global.SimUI.toast('Perangkat Tersimpan', savedCodes.length + ' dokumen berhasil dikumpulkan ke Gudang Perangkat.', 'IMPOR');
          if (typeof opts.onSaved === 'function') opts.onSaved(savedCodes);
        });
      }
    }

    function handleFiles(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (!files.length) return;
      statusEl.textContent = 'Mengekstrak ' + files.length + ' dokumen (PDF / DOCX / Excel)...';
      var errors = [];
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () {
          return parseFile(f, { defaultMapel: opts.defaultMapel }).then(function (res) {
            queue.push(res);
          }).catch(function (err) {
            errors.push(f.name + ': ' + ((err && err.message) || String(err)));
          });
        });
      });
      chain.then(function () {
        redrawQueue();
        if (errors.length) {
          statusEl.innerHTML = '<span style="color:var(--danger);font-weight:700;">Sebagian berkas gagal dibaca:</span> ' + esc(errors.join(' | '));
        } else {
          statusEl.innerHTML = '<span style="color:var(--accent);font-weight:700;">Ekstraksi selesai. Periksa metadata Mapel &amp; Jenis lalu klik Simpan Semua.</span>';
        }
      });
    }

    if (fileInp) {
      fileInp.addEventListener('change', function () {
        handleFiles(fileInp.files);
        fileInp.value = '';
      });
    }
    if (dropEl) {
      dropEl.addEventListener('dragover', function (e) { e.preventDefault(); dropEl.style.borderColor = 'var(--accent)'; });
      dropEl.addEventListener('dragleave', function () { dropEl.style.borderColor = 'var(--border-strong)'; });
      dropEl.addEventListener('drop', function (e) {
        e.preventDefault();
        dropEl.style.borderColor = 'var(--border-strong)';
        if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
      });
    }
  }

  function openImportModal(opts) {
    opts = opts || {};
    var modalFn = opts.modal || (global.SEUi && global.SEUi.modal);
    if (typeof modalFn !== 'function') {
      if (global.SimUI) global.SimUI.toast('Impor Perangkat', 'Buka tab RPP+ -> Impor PDF / DOCX / Excel.', 'INFO');
      return;
    }
    var handle = modalFn({
      title: 'Impor Perangkat Ajar Semua Mapel (PDF / DOCX / Excel)',
      wide: true,
      hideOk: true,
      cancelText: 'Tutup',
      body: '<div id="imp_modal_host"></div>',
      onOpen: function (rootWrap) {
        var root = (rootWrap && (rootWrap.el || rootWrap)) || document;
        var host = root.querySelector('#imp_modal_host');
        renderInlinePanel(host, Object.assign({}, opts, {
          onSaved: function (codes) {
            if (typeof opts.onSaved === 'function') opts.onSaved(codes);
            if (handle && typeof handle.close === 'function') handle.close();
          }
        }));
      }
    });
    return handle;
  }

  global.SimPerangkatImporter = {
    MAPELS: KEMENDIKDASMEN_MAPELS,
    TYPES: KEMENDIKDASMEN_TYPES,
    CLASSES: KEMENDIKDASMEN_CLASSES,
    detectMetadata: detectMetadata,
    parseCsvString: parseCsvString,
    parseExcelArrayBuffer: parseExcelArrayBuffer,
    parseDocxArrayBuffer: parseDocxArrayBuffer,
    parsePdfArrayBuffer: parsePdfArrayBuffer,
    parseArrayBuffer: parseArrayBuffer,
    parseFile: parseFile,
    renderInlinePanel: renderInlinePanel,
    openImportModal: openImportModal
  };
})(window);
