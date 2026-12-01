const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const C = require('../crosscheck.js');
const load = f => C.parseCSV(fs.readFileSync(path.join(__dirname, '..', 'samples', f), 'utf8'));

test('parses quoted cells, semicolons and a BOM', () => {
  const r = C.parseCSV('﻿a;b\n"x;1";"he said ""hi"""\n');
  assert.deepStrictEqual(r.headers, ['a', 'b']); assert.strictEqual(r.rows[0].a, 'x;1'); assert.strictEqual(r.rows[0].b, 'he said "hi"');
});
test('reads numbers in both decimal styles', () => {
  assert.strictEqual(C.parseNumber('1.520,00'), 1520); assert.strictEqual(C.parseNumber('1,520.00'), 1520);
  assert.strictEqual(C.parseNumber('A$ 84.50'), 84.5); assert.strictEqual(C.parseNumber('(12.00)'), -12);
  assert.strictEqual(C.parseNumber('612,00'), 612); assert.strictEqual(C.parseNumber('1,520'), 1520); assert.strictEqual(C.parseNumber(''), null);
});
test('reads dates day first and by month name', () => {
  assert.strictEqual(C.parseDate('02/03/2027'), '2027-03-02'); assert.strictEqual(C.parseDate('10 Apr 2027'), '2027-04-10');
  assert.strictEqual(C.parseDate('2027-03-02T10:00'), '2027-03-02'); assert.strictEqual(C.parseDate('n/a'), null);
});
test('hotel: PMS against channel manager', () => {
  const A = load('hotel_pms.csv'), B = load('hotel_channel_manager.csv'); const m = C.suggestMapping(A, B);
  assert.strictEqual(m.keyA, 'Confirmation No'); assert.strictEqual(m.keyB, 'Booking Ref');
  const r = C.reconcile(A.rows, B.rows, m);
  assert.strictEqual(r.counts.onlyB, 1); assert.strictEqual(r.onlyB[0].key, '48210040'); assert.strictEqual(r.counts.onlyA, 0);
  const keys = r.different.map(d => d.key).sort(); assert.deepStrictEqual(keys, ['48210033', '48210035', '48210037']);
  const amt = r.different.find(d => d.key === '48210033').diffs[0]; assert.strictEqual(amt.diff, 40);
  assert.strictEqual(r.counts.matched, 7);
});
test('retail: POS against ERP, with a duplicate receipt', () => {
  const A = load('retail_pos.csv'), B = load('retail_erp.csv'); const m = C.suggestMapping(A, B);
  const r = C.reconcile(A.rows, B.rows, m);
  assert.strictEqual(r.counts.duplicatesA, 1); assert.strictEqual(r.onlyA[0].key, 'R-100236'); assert.strictEqual(r.onlyB[0].key, 'R-100240');
  assert.deepStrictEqual(r.different.map(d => d.key).sort(), ['R-100234', 'R-100239']);
  const t = r.totals.find(t => t.a === 'Total'); assert.ok(t && typeof t.diff === 'number');
});
test('travel: bookings against a supplier statement', () => {
  const A = load('travel_bookings.csv'), B = load('travel_supplier_statement.csv'); const m = C.suggestMapping(A, B);
  assert.strictEqual(m.keyA, 'PNR'); assert.strictEqual(m.keyB, 'Record Locator');
  const r = C.reconcile(A.rows, B.rows, m);
  assert.strictEqual(r.onlyA[0].key, 'LM2D4G'); assert.strictEqual(r.onlyB[0].key, 'LM2D4H');
  assert.deepStrictEqual(r.different.map(d => d.key).sort(), ['RT5P9D', 'ZX3L8W', 'ZX3L8X']);
});
test('tolerance accepts rounding differences', () => {
  assert.ok(C.compareValues('10.00', '10.01', 'number', 0.01).equal); assert.ok(!C.compareValues('10.00', '10.02', 'number', 0.01).equal);
});
test('exceptions export is valid CSV', () => {
  const A = load('retail_pos.csv'), B = load('retail_erp.csv'); const m = C.suggestMapping(A, B);
  const csv = C.exceptionsCSV(C.reconcile(A.rows, B.rows, m), m, 'POS', 'ERP'); const back = C.parseCSV(csv);
  assert.strictEqual(back.headers[0], 'Exception'); assert.ok(back.rows.length >= 5);
});
