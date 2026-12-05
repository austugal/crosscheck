/* Crosscheck core. Pure functions, no DOM. Works in the browser and in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Crosscheck = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function detectDelimiter(text) {
    const line = text.split(/\r?\n/).find(l => l.trim().length) || '';
    const counts = { ',': 0, ';': 0, '\t': 0, '|': 0 };
    let inQ = false;
    for (const ch of line) {
      if (ch === '"') inQ = !inQ;
      else if (!inQ && ch in counts) counts[ch]++;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] : ',';
  }

  function parseCSV(text, delimiter) {
    text = String(text || '').replace(/^﻿/, '');
    const d = delimiter || detectDelimiter(text);
    const rows = []; let row = [], cell = '', inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
        else cell += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === d) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(c => c.trim() !== '')) rows.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell);
    if (row.some(c => c.trim() !== '')) rows.push(row);
    if (!rows.length) return { headers: [], rows: [] };
    const headers = rows[0].map((h, i) => h.trim() || 'Column ' + (i + 1));
    const out = rows.slice(1).map(r => { const o = {}; headers.forEach((h, i) => { o[h] = (r[i] === undefined ? '' : r[i]).trim(); }); return o; });
    return { headers, rows: out };
  }

  function normKey(v, opts) {
    let s = String(v === undefined || v === null ? '' : v).trim();
    if (!opts || opts.ignoreCase !== false) s = s.toUpperCase();
    if (opts && opts.stripLeadingZeros) s = s.replace(/^0+(?=.)/, '');
    return s;
  }

  function parseNumber(v, format) {
    let s = String(v === undefined || v === null ? '' : v).trim();
    if (s === '') return null;
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    s = s.replace(/[^\d.,\-]/g, '');
    // Number('') is zero; placeholders and currency-only cells are not amounts.
    if (!/\d/.test(s)) return null;
    if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
    const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
    if (format === 'comma' || format === 'dot') {
      // In an explicit format, accept only valid thousands groups and one decimal separator.
      const pattern = format === 'comma' ? /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$|^,\d+$/ : /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$|^\.\d+$/;
      if (!pattern.test(s)) return null;
      s = format === 'comma' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (lastComma > -1 && lastDot > -1) {
      if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (lastComma > -1) {
      const dec = s.length - lastComma - 1;
      s = (dec === 3 && s.indexOf(',') === lastComma && s.length > 4) ? s.replace(',', '') : s.replace(/,(?=.*,)/g, '').replace(',', '.');
    }
    const n = Number(s);
    return Number.isFinite(n) ? (neg ? -n : n) : null;
  }

  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  /* Returns YYYY-MM-DD or null. Slash and dot dates are read day first. */
  function parseDate(v) {
    const s = String(v === undefined || v === null ? '' : v).trim();
    if (!s) return null;
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return fmt(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
    if (m) return fmt(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
    m = s.match(/^(\d{1,2})[ \-]([A-Za-z]{3})[A-Za-z]*[ \-](\d{2,4})/);
    if (m && MONTHS[m[2].toLowerCase()]) return fmt(m[3].length === 2 ? 2000 + +m[3] : +m[3], MONTHS[m[2].toLowerCase()], +m[1]);
    return null;
    function fmt(y, mo, d) {
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    }
  }

  function compareValues(a, b, type, tolerance, formatA, formatB) {
    if (type === 'number') {
      const x = parseNumber(a, formatA), y = parseNumber(b, formatB);
      if (x === null && y === null) {
        const raw = v => String(v === undefined || v === null ? '' : v).trim();
        return { equal: raw(a) === raw(b) };
      }
      if (x === null || y === null) return { equal: false };
      const diff = Math.round((y - x) * 1e6) / 1e6;
      return { equal: Math.abs(diff) <= (tolerance || 0) + 1e-9, diff };
    }
    if (type === 'date') {
      const x = parseDate(a), y = parseDate(b);
      if (x === null && y === null) return { equal: String(a).trim() === String(b).trim() };
      return { equal: x === y };
    }
    const norm = s => String(s === undefined || s === null ? '' : s).trim().replace(/\s+/g, ' ').toUpperCase();
    return { equal: norm(a) === norm(b) };
  }

  function amountPrecision(value) {
    return Number.isInteger(value) && value >= 0 && value <= 6 ? value : 2;
  }
  /* config: { keyA, keyB, numberFormatA, numberFormatB, pairs:[{a,b,type,tolerance,precision}], ignoreCase, stripLeadingZeros } */
  function reconcile(A, B, config) {
    const index = (rows, key) => {
      const map = new Map(), dups = [];
      rows.forEach((r, i) => {
        const k = normKey(r[key], config);
        if (k === '') { dups.push({ key: '(blank)', row: i + 2 }); return; }
        if (map.has(k)) dups.push({ key: r[key], row: i + 2 }); else map.set(k, r);
      });
      return { map, dups };
    };
    const ia = index(A, config.keyA), ib = index(B, config.keyB);
    const matched = [], different = [], onlyA = [], onlyB = [];
    const totals = (config.pairs || []).filter(p => p.type === 'number').map(p => ({ a: p.a, b: p.b, sumA: 0, sumB: 0, precision: amountPrecision(p.precision) }));
    ia.map.forEach((ra, k) => {
      const rb = ib.map.get(k);
      if (!rb) { onlyA.push({ key: ra[config.keyA], a: ra }); return; }
      const diffs = [];
      (config.pairs || []).forEach(p => {
        const res = compareValues(ra[p.a], rb[p.b], p.type || 'text', p.tolerance, config.numberFormatA, config.numberFormatB);
        if (!res.equal) diffs.push({ a: p.a, b: p.b, valueA: ra[p.a], valueB: rb[p.b], diff: res.diff });
      });
      (diffs.length ? different : matched).push({ key: ra[config.keyA], a: ra, b: rb, diffs });
    });
    ib.map.forEach((rb, k) => { if (!ia.map.has(k)) onlyB.push({ key: rb[config.keyB], b: rb }); });
    totals.forEach(t => {
      A.forEach(r => { t.sumA += parseNumber(r[t.a], config.numberFormatA) || 0; });
      B.forEach(r => { t.sumB += parseNumber(r[t.b], config.numberFormatB) || 0; });
      const scale = 10 ** t.precision;
      const unitsA = Math.round(t.sumA * scale), unitsB = Math.round(t.sumB * scale);
      t.sumA = unitsA / scale; t.sumB = unitsB / scale;
      t.diff = (unitsB - unitsA) / scale;
    });
    return {
      counts: { rowsA: A.length, rowsB: B.length, matched: matched.length, different: different.length, onlyA: onlyA.length, onlyB: onlyB.length, duplicatesA: ia.dups.length, duplicatesB: ib.dups.length },
      matched, different, onlyA, onlyB, duplicatesA: ia.dups, duplicatesB: ib.dups, totals
    };
  }

  const clean = h => String(h).toLowerCase().replace(/[^a-z0-9]/g, '');
  const SYNONYMS = [
    ['confirmation', 'confirmationno', 'confirmationnumber', 'bookingref', 'bookingreference', 'reservationid', 'resid', 'pnr', 'recordlocator', 'reference', 'ref'],
    ['receipt', 'receiptno', 'transactionid', 'txnid', 'docno', 'documentnumber', 'invoice', 'invoiceno', 'orderid', 'orderno', 'authcode'],
    ['sku', 'itemcode', 'productcode', 'article', 'barcode', 'plu', 'item'],
    ['amount', 'total', 'totalamount', 'gross', 'grossamount', 'value', 'charge', 'settled', 'settledamount', 'net', 'netamount', 'revenue', 'fare', 'cost'],
    ['qty', 'quantity', 'units', 'skucount', 'itemcount', 'lines', 'onhand', 'counted', 'systemqty', 'stock'],
    ['tender', 'tendertype', 'payment', 'paymentmethod', 'paymenttype', 'cardtype'],
    ['arrival', 'arrivaldate', 'checkin', 'checkindate', 'startdate', 'departuredate', 'traveldate', 'date', 'businessdate', 'transactiondate', 'servicedate'],
    ['departure', 'checkout', 'checkoutdate', 'enddate', 'returndate'],
    ['guest', 'guestname', 'name', 'customer', 'customername', 'passenger', 'passengername', 'traveller'],
    ['rate', 'ratecode', 'rateplan', 'fareclass', 'price', 'unitprice'],
    ['status', 'state', 'bookingstatus'],
    ['room', 'roomtype', 'cabin', 'category'], ['nights', 'los', 'duration'], ['currency', 'ccy'], ['store', 'storeid', 'location', 'outlet', 'property']
  ];
  function group(h) { const c = clean(h); const i = SYNONYMS.findIndex(g => g.includes(c)); return i; }
  function guessType(rows, col) {
    const vals = rows.slice(0, 50).map(r => r[col]).filter(v => v !== '' && v !== undefined);
    if (!vals.length) return 'text';
    if (vals.every(v => parseDate(v) !== null)) return 'date';
    if (vals.every(v => /^[\s\-(]*[^\dA-Za-z]{0,3}\s*\d[\d.,\s]*\)?\s*[A-Za-z%]{0,3}$/.test(v) && parseNumber(v) !== null)) return 'number';
    return 'text';
  }
  /* Suggest key columns and comparison pairs from the two header sets. */
  function suggestMapping(A, B) {
    const pairs = [], used = new Set();
    A.headers.forEach(ha => {
      let hb = B.headers.find(h => !used.has(h) && clean(h) === clean(ha));
      if (!hb) { const g = group(ha); if (g > -1) hb = B.headers.find(h => !used.has(h) && group(h) === g); }
      if (hb) { used.add(hb); pairs.push({ a: ha, b: hb }); }
    });
    const ratio = (rows, col) => rows.length ? new Set(rows.map(r => normKey(r[col]))).size / rows.length : 0;
    const score = p => Math.min(ratio(A.rows, p.a), ratio(B.rows, p.b)) + (group(p.a) > -1 && group(p.a) <= 2 ? 0.5 : 0);
    const ranked = pairs.slice().sort((x, y) => score(y) - score(x));
    const key = ranked[0] || { a: A.headers[0], b: B.headers[0] };
    const rest = pairs.filter(p => p !== key).map(p => {
      const ta = guessType(A.rows, p.a), tb = guessType(B.rows, p.b);
      const type = ta === tb ? ta : 'text';
      return { a: p.a, b: p.b, type, tolerance: type === 'number' ? 0.01 : 0 };
    });
    return { keyA: key.a, keyB: key.b, pairs: rest };
  }

  function toCSV(headers, rows) {
    const esc = v => { const s = String(v === undefined || v === null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [headers.map(esc).join(',')].concat(rows.map(r => r.map(esc).join(','))).join('\r\n');
  }
  function exceptionsCSV(result, config, labelA, labelB) {
    const rows = [];
    result.different.forEach(d => d.diffs.forEach(x => rows.push(['Different', d.key, x.a + ' / ' + x.b, x.valueA, x.valueB, x.diff === undefined ? '' : x.diff])));
    result.onlyA.forEach(d => rows.push(['Only in ' + labelA, d.key, '', '', '', '']));
    result.onlyB.forEach(d => rows.push(['Only in ' + labelB, d.key, '', '', '', '']));
    result.duplicatesA.forEach(d => rows.push(['Duplicate key in ' + labelA, d.key, 'row ' + d.row, '', '', '']));
    result.duplicatesB.forEach(d => rows.push(['Duplicate key in ' + labelB, d.key, 'row ' + d.row, '', '', '']));
    return toCSV(['Exception', 'Key', 'Field', labelA + ' value', labelB + ' value', 'Difference'], rows);
  }

  return { detectDelimiter, parseCSV, parseNumber, parseDate, amountPrecision, compareValues, reconcile, suggestMapping, guessType, toCSV, exceptionsCSV };
});
