/**
 * @OnlyCurrentDoc
 *
 * Math Trainer progress sync. Paste this into the Apps Script editor of a private Google Sheet
 * (Extensions > Apps Script). Setup steps: sync/SETUP.md in the repo.
 *
 * doPost: needs the sync key (Project Settings > Script properties > SYNC_KEY, 16+ characters).
 *   It merges the device's progress into the saved copy (sheet "state", cell A1), adds the answer
 *   log to sheet "log", and returns the merged progress so every device ends up the same.
 * doGet: a health check that returns no data, so you can test the web app URL in a browser.
 *
 * Every log field must match a strict pattern, so nothing can inject a formula or free text.
 */
const LOG_COLUMNS = ['received_at', 'at', 'device', 'kind', 'item', 'result', 'value', 'event_id'];
const ID_COLUMN = 8;
const MIN_KEY = 16;
const MAX_BODY = 200000;     // bytes per request
const MAX_BATCH = 200;       // log rows per request
const MAX_PER_MINUTE = 60;   // requests per minute
const MAX_ROWS = 200000;     // log rows
const MAX_STATE = 45000;     // characters (a cell holds 50,000)
const DEDUPE_WINDOW = 5000;  // recent log rows checked for repeats

const WORD = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const LONG_WORD = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/;
const DEVICE = /^[0-9a-f]{12}$/;
const WHEN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return reply({ ok: true, app: 'math-trainer', note: 'Sync is running. Progress is only returned to the app, with the key.' });
}

function sameKey(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function underRateLimit() {
  const cache = CacheService.getScriptCache();
  const key = 'rate-' + Math.floor(Date.now() / 60000);
  const count = Number(cache.get(key) || 0);
  if (count >= MAX_PER_MINUTE) return false;
  cache.put(key, String(count + 1), 120);
  return true;
}

function sheetNamed(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (header && sh.getLastRow() === 0) {
    sh.appendRow(header);
    sh.setFrozenRows(1);
  }
  return sh;
}

function toRow(device, e, now) {
  if (!e || typeof e !== 'object') return null;
  const at = String(e.at), id = String(e.id), kind = String(e.kind);
  const opt = function (v) { const s = v == null ? '' : String(v); return s === '' || WORD.test(s) ? s : null; };
  const item = opt(e.item), result = opt(e.result), value = opt(e.value);
  if (!WHEN.test(at) || !LONG_WORD.test(id) || !WORD.test(kind)) return null;
  if (item === null || result === null || value === null) return null;
  return [now, at, device, kind, item, result, value, id];
}

function doPost(request) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const body = request && request.postData && request.postData.contents;
    if (!body || body.length > MAX_BODY) return reply({ ok: false });
    const want = PropertiesService.getScriptProperties().getProperty('SYNC_KEY') || '';
    if (want.length < MIN_KEY) return reply({ ok: false, error: 'setup' });
    const data = JSON.parse(body);
    if (!data || !sameKey(String(data.k || ''), want)) return reply({ ok: false, error: 'key' });
    if (!underRateLimit()) return reply({ ok: false, error: 'busy' });
    const device = String(data.d);
    const events = Array.isArray(data.e) ? data.e.slice(0, MAX_BATCH) : [];
    if (!DEVICE.test(device)) return reply({ ok: false });

    lock.waitLock(20000);
    locked = true;

    /* progress: merge and save */
    const st = sheetNamed('state');
    const cell = st.getRange('A1');
    let saved = null;
    try { saved = JSON.parse(String(cell.getValue() || 'null')); } catch (err) { saved = null; }
    const merged = mergeState(saved, data.s);
    const text = JSON.stringify(merged);
    if (text.length > MAX_STATE) return reply({ ok: false, error: 'big' });
    if (text !== JSON.stringify(mergeState(saved, null))) {
      cell.setNumberFormat('@').setValue(text);
      st.getRange('B1').setValue(new Date().toISOString());
    }

    /* answer log */
    let added = 0;
    if (events.length) {
      const sh = sheetNamed('log', LOG_COLUMNS);
      const last = sh.getLastRow();
      if (last < MAX_ROWS) {
        const seen = {};
        const count = Math.min(last - 1, DEDUPE_WINDOW);
        if (count > 0) sh.getRange(last - count + 1, ID_COLUMN, count, 1).getValues().forEach(function (r) { seen[r[0]] = true; });
        const now = new Date().toISOString();
        const rows = [];
        events.forEach(function (e) {
          const row = toRow(device, e, now);
          if (!row || seen[row[7]]) return;
          seen[row[7]] = true;
          rows.push(row);
        });
        if (rows.length) {
          const range = sh.getRange(last + 1, 1, rows.length, LOG_COLUMNS.length);
          range.setNumberFormat('@');
          range.setValues(rows);
          added = rows.length;
        }
      }
    }
    return reply({ ok: true, s: merged, added: added });
  } catch (err) {
    return reply({ ok: false });
  } finally {
    if (locked) lock.releaseLock();
  }
}

/* ---------- merge (copied verbatim from js/sync.js; keep them identical) ---------- */
function mergeState(a, b) {
  var ID = /^[a-z0-9][a-z0-9-]{0,40}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, MAX_DAYS = 400;
  function n(x) { x = Number(x); return isFinite(x) && x >= 0 ? Math.floor(x) : 0; }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  var out = { v: 1, skills: {}, lessons: {}, days: {} };
  [a, b].forEach(function (s) {
    s = obj(s);
    var sk = obj(s.skills), le = obj(s.lessons), da = obj(s.days);
    Object.keys(sk).forEach(function (id) {
      if (!ID.test(id)) return;
      var x = obj(sk[id]);
      var c = { b: Math.min(n(x.b), 9), due: n(x.due), r: n(x.r), w: n(x.w), t: n(x.t) };
      var o = out.skills[id];
      if (!o || c.t > o.t) out.skills[id] = c; /* the most recently updated copy wins */
    });
    Object.keys(le).forEach(function (id) {
      if (!ID.test(id)) return;
      var x = obj(le[id]);
      var c = { done: n(x.done), best: Math.min(n(x.best), 100) };
      var o = out.lessons[id];
      if (!o) { out.lessons[id] = c; return; }
      o.done = o.done && c.done ? Math.min(o.done, c.done) : (o.done || c.done); /* first completion */
      o.best = Math.max(o.best, c.best);
    });
    Object.keys(da).forEach(function (d) {
      if (!DAY.test(d)) return;
      var x = obj(da[d]);
      var o = out.days[d] || (out.days[d] = { n: 0, x: 0 });
      o.n = Math.max(o.n, n(x.n)); o.x = Math.max(o.x, n(x.x));
    });
  });
  var keys = Object.keys(out.days).sort();
  keys.slice(0, Math.max(0, keys.length - MAX_DAYS)).forEach(function (d) { delete out.days[d]; });
  return out;
}
