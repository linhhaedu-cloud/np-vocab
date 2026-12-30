/**
 * NP Vocabulary: nhận kết quả từ trang học sinh, trả dữ liệu cho trang cô và nhận xét cho học sinh.
 * Cài đặt: xem HUONG_DAN.md. Mã giáo viên đặt ở Project Settings > Script properties: TEACHER_KEY.
 * KHÔNG cần khoá API nào. Bài viết do cô (qua Claude) chấm hàng loạt sau hạn nộp rồi ghi vào sheet "Writing".
 */
var STUDENT_KEY = 'np-vocab';           // phải khớp config.js
var SHEETS = {
  Open:    ['ts', 'name', 'unit'],
  Results: ['ts', 'name', 'unit', 'ex', 'score', 'total', 'secs'],
  Writing: ['ts', 'name', 'unit', 'ex', 'prompt', 'answer', 'band', 'corrections', 'upgrade', 'released']
};
function sheet_(n) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.appendRow(SHEETS[n]); sh.setFrozenRows(1); }
  return sh;
}
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, n); }
function safe_(s) { s = clean_(s, 3000); return /^[=+\-@]/.test(s) ? "'" + s : s; } // chống công thức
function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.k !== STUDENT_KEY) return ok_({ error: 'key' });
    var name = clean_(p.name, 60).replace(/\s+/g, ' ').trim(); if (!name) return ok_({ error: 'name' });
    var unit = clean_(p.unit, 80), ts = new Date();
    if (p.type === 'open') sheet_('Open').appendRow([ts, safe_(name), unit]);
    else if (p.type === 'score') sheet_('Results').appendRow([ts, safe_(name), unit, clean_(p.ex, 30), Number(p.score) || 0, Number(p.total) || 0, Number(p.secs) || 0]);
    else if (p.type === 'writing') {
      var w = sheet_('Writing'), items = (p.items || []).slice(0, 12);
      items.forEach(function (it) { w.appendRow([ts, safe_(name), unit, clean_(p.ex, 30), safe_(it.prompt), safe_(it.answer), '', '', '', '']); });
    }
    return ok_({ ok: 1 });
  } catch (err) { return ok_({ error: String(err) }); } finally { lock.releaseLock(); }
}
function rows_(n) {
  var sh = sheet_(n), v = sh.getDataRange().getValues(), h = v.shift();
  return v.map(function (r) { var o = {}; h.forEach(function (k, i) { o[k] = r[i] instanceof Date ? r[i].toISOString() : r[i]; }); return o; });
}
function doGet(e) {
  var a = (e.parameter || {}).action;
  if (a === 'feedback') {   // học sinh xem nhận xét đã được cô duyệt
    var nm = clean_(e.parameter.name, 60).replace(/\s+/g, ' ').trim().toLowerCase();
    var list = rows_('Writing').filter(function (r) {
      return String(r.name).toLowerCase() === nm && r.unit === e.parameter.unit && r.ex === e.parameter.ex && String(r.released).toLowerCase() === 'x' && r.band !== '';
    });
    if (!list.length) return ok_({ feedback: '' });
    var t = list.map(function (r, i) { return 'Câu ' + (i + 1) + ' · Điểm: ' + r.band + '\n' + 'Sửa lỗi: ' + r.corrections + '\n' + 'Cách nâng cấp: ' + r.upgrade; }).join('\n\n');
    return ok_({ feedback: t });
  }
  if (a === 'summary') {    // trang cô
    var key = PropertiesService.getScriptProperties().getProperty('TEACHER_KEY');
    if (!key || e.parameter.key !== key) return ok_({ error: 'forbidden' });
    var w = rows_('Writing').map(function (r) { return { ts: r.ts, name: r.name, unit: r.unit, ex: r.ex, graded: r.band !== '', released: String(r.released).toLowerCase() === 'x' }; });
    return ok_({ open: rows_('Open'), results: rows_('Results'), writing: w });
  }
  return ok_({ status: 'np-vocab ok' });
}
function ok_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
