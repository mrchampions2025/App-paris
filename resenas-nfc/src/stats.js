'use strict';
// Agregación de analíticas en la zona horaria del negocio.

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const WD_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function countBy(rows, key) {
  const m = {};
  for (const r of rows) { const k = r[key] || '—'; m[k] = (m[k] || 0) + 1; }
  return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n }));
}

function computeStats(db, { businessId, code, days = 30, tz = 'Europe/Madrid', now = Date.now() }) {
  const where = code ? 'code = ?' : 'business_id = ?';
  const key = code || businessId;
  const since = now - days * 864e5;

  const scans = db.prepare(
    `SELECT ts, code, source, device, os, browser, lang, country, visitor FROM scans WHERE ${where} AND ts >= ? ORDER BY ts`
  ).all(key, since);
  const clicks = db.prepare(
    `SELECT kind, COUNT(*) AS n FROM clicks WHERE ${where} AND ts >= ? GROUP BY kind`
  ).all(key, since);
  const fbCount = code
    ? db.prepare('SELECT COUNT(*) AS n FROM feedback WHERE code = ? AND ts >= ?').get(key, since).n
    : db.prepare('SELECT COUNT(*) AS n FROM feedback WHERE business_id = ? AND ts >= ?').get(key, since).n;

  const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' });
  const wdFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' });

  const byDayMap = {};
  for (let i = days - 1; i >= 0; i--) byDayMap[dayFmt.format(new Date(now - i * 864e5))] = 0;
  const byHour = new Array(24).fill(0);
  const byWeekday = new Array(7).fill(0);
  const visitors = new Set();

  for (const s of scans) {
    const d = new Date(s.ts);
    const dk = dayFmt.format(d);
    if (dk in byDayMap) byDayMap[dk]++;
    byHour[parseInt(hourFmt.format(d), 10) % 24]++;
    byWeekday[WD_INDEX[wdFmt.format(d)]]++;
    if (s.visitor) visitors.add(`${dk}:${s.visitor}`);
  }

  const reviewClicks = clicks.filter((c) => c.kind === 'review').reduce((a, c) => a + c.n, 0);
  const allClicks = clicks.reduce((a, c) => a + c.n, 0);
  const sources = countBy(scans, 'source');
  const src = (k) => (sources.find((s) => s.k === k) || { n: 0 }).n;

  return {
    days,
    totals: {
      scans: scans.length,
      unique: visitors.size,
      nfc: src('nfc'),
      qr: src('qr'),
      poster: src('poster'),
      reviewClicks,
      clicks: allClicks,
      feedback: fbCount,
    },
    byDay: Object.entries(byDayMap).map(([d, n]) => ({ d, n })),
    byHour,
    byWeekday: byWeekday.map((n, i) => ({ k: WEEKDAYS[i], n })),
    bySource: sources,
    byOS: countBy(scans, 'os'),
    byDevice: countBy(scans, 'device'),
    byLang: countBy(scans, 'lang'),
    byCountry: countBy(scans.filter((s) => s.country), 'country'),
    byTag: countBy(scans, 'code'),
    clicks,
  };
}

module.exports = { computeStats };
