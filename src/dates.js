/* Date parsing and grouping are independent of the extension UI language. */
(function (root) {
  'use strict';

  const months = {
    gen: 0, jan: 0, ene: 0, janv: 0,
    feb: 1, fév: 1, fev: 1, févr: 1,
    mar: 2, mär: 2, apr: 3, abr: 3, avr: 3,
    mag: 4, may: 4, mai: 4, giu: 5, jun: 5, juin: 5,
    lug: 6, jul: 6, juil: 6, ago: 7, aug: 7, aoû: 7, aou: 7,
    set: 8, sep: 8, sept: 8, ott: 9, oct: 9, okt: 9, out: 9,
    nov: 10, dic: 11, dec: 11, dez: 11, déc: 11
  };

  function parseGmailDate(str, now, language) {
    if (!str) return null;
    let s = str.replace(/\([^)]*\)/g, ' ').trim();
    const numeric = s.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/);
    let hour = 0, minute = 0, hasTime = false, result = null;
    const time = s.match(/\b(\d{1,2})[:.](\d{2})(?![./-]\d)(?:[:.]\d{2})?\s*(a\.?\s?m\.?|p\.?\s?m\.?)?/i);
    if (time && !numeric) {
      hasTime = true;
      hour = Number(time[1]);
      minute = Number(time[2]);
      const ampm = (time[3] || '').toLowerCase();
      if (ampm.startsWith('p') && hour < 12) hour += 12;
      if (ampm.startsWith('a') && hour === 12) hour = 0;
      s = s.replace(time[0], ' ');
    }
    if (numeric) {
      const a = Number(numeric[1]), b = Number(numeric[2]);
      let year = Number(numeric[3]);
      if (year < 100) year += 2000;
      const lang = (language || '').toLowerCase();
      const [day, month] = lang === 'en' || lang.startsWith('en-us') ? [b, a] : [a, b];
      result = new Date(year, month - 1, day);
    } else {
      let year, month, day;
      for (const token of s.split(/[\s,]+/).filter(Boolean)) {
        if (year === undefined && /^\d{4}$/.test(token)) { year = Number(token); continue; }
        if (day === undefined && /^\d{1,2}\.?$/.test(token)) {
          const value = parseInt(token, 10);
          if (value >= 1 && value <= 31) { day = value; continue; }
        }
        const text = token.toLowerCase().replace(/[^a-zà-ÿ]/g, '');
        const value = text.length >= 3 ? (months[text.slice(0, 4)] ?? months[text.slice(0, 3)]) : undefined;
        if (value !== undefined) month = value;
      }
      if (month !== undefined && day !== undefined) {
        const y = year ?? now.getFullYear();
        result = new Date(y, month, day, hour, minute);
        if (year === undefined && result - now > 36 * 3600000) {
          result = new Date(y - 1, month, day, hour, minute);
        }
      } else if (hasTime && month === undefined) {
        result = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
      } else {
        const parsed = Date.parse(str);
        if (!Number.isNaN(parsed)) result = new Date(parsed);
      }
    }
    return result && !Number.isNaN(result.getTime()) ? result : null;
  }

  function bounds(now) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const week = new Date(today);
    week.setDate(today.getDate() - (today.getDay() + 6) % 7);
    return { today, yesterday, week, month: new Date(today.getFullYear(), today.getMonth(), 1) };
  }

  function groupFor(date, b) {
    if (!date) return null;
    if (date >= b.today) return 'today';
    if (date >= b.yesterday) return 'yesterday';
    if (date >= b.week) return 'week';
    if (date >= b.month) return 'month';
    return 'older';
  }

  const api = { parseGmailDate, bounds, groupFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GmailDateGroups = api;
})(globalThis);
