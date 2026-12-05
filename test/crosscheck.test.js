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

test('non-numeric placeholders are not zero amounts', () => {
  for (const value of ['N/A', 'pending', 'NaN', 'Infinity', '€', '$', '()', '.', '-']) {
    assert.strictEqual(C.parseNumber(value), null, value);
    assert.strictEqual(C.compareValues(value, '0', 'number', 0).equal, false, value);
  }
  assert.strictEqual(C.parseNumber('0'), 0);
  assert.strictEqual(C.parseNumber('€ 0.00'), 0);
});
test('unparsed numeric cells compare their text instead of collapsing to a match', () => {
  assert.strictEqual(C.compareValues('N/A', 'pending', 'number', 0).equal, false);
  assert.strictEqual(C.compareValues('-', '.', 'number', 0).equal, false);
  assert.strictEqual(C.compareValues('N/A', '', 'number', 0).equal, false);
  assert.strictEqual(C.compareValues(' N/A ', 'N/A', 'number', 0).equal, true);
  assert.strictEqual(C.compareValues(null, undefined, 'number', 0).equal, true);
  assert.strictEqual(C.compareValues('', '  ', 'number', 0).equal, true);
});
test('reconciliation exports placeholder mismatches with their original values', () => {
  const config = { keyA: 'ref', keyB: 'ref', pairs: [{ a: 'amount', b: 'amount', type: 'number', tolerance: 0.01 }] };
  const A = [{ ref: 'R1', amount: 'N/A' }, { ref: 'R2', amount: 'pending' }, { ref: 'R3', amount: '' }];
  const B = [{ ref: 'R1', amount: '0' }, { ref: 'R2', amount: 'N/A' }, { ref: 'R3', amount: '' }];
  const result = C.reconcile(A, B, config);
  assert.deepStrictEqual(result.different.map(r => r.key), ['R1', 'R2']);
  assert.strictEqual(result.counts.matched, 1);
  const exported = C.parseCSV(C.exceptionsCSV(result, config, 'PMS', 'ERP'));
  assert.strictEqual(exported.rows.length, 2);
  assert.strictEqual(exported.rows[0]['PMS value'], 'N/A');
  assert.strictEqual(exported.rows[0]['ERP value'], '0');
  assert.strictEqual(exported.rows[0].Difference, '');
});

test('hotel refunds demo flags only the documented exceptions', () => {
  const { runInNewContext } = require('node:vm');
  const context = { window: {} };
  runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'samples.js'), 'utf8'), context);
  const demo = context.window.CROSSCHECK_SAMPLES.hotelRefunds;
  for (const [file, embedded] of [['hotel_refunds_pms.csv', demo.csvA], ['hotel_refunds_ledger.csv', demo.csvB]]) {
    assert.strictEqual(embedded, fs.readFileSync(path.join(__dirname, '..', 'samples', file), 'utf8'));
  }
  const A = C.parseCSV(demo.csvA), B = C.parseCSV(demo.csvB);
  const config = C.suggestMapping(A, B);
  assert.strictEqual(config.keyA, 'Transaction ID');
  assert.strictEqual(config.keyB, 'Transaction ID');
  assert.strictEqual(config.pairs.find(p => p.a === 'Net Amount').type, 'number');
  const result = C.reconcile(A.rows, B.rows, config);
  assert.ok(result.counts.matched >= 2);
  assert.deepStrictEqual(result.different.map(row => row.key), ['RF-1002']);
  assert.strictEqual(result.different[0].diffs.length, 1);
  assert.strictEqual(Math.abs(result.different[0].diffs[0].diff), 5);
  const csv = C.parseCSV(C.exceptionsCSV(result, config, demo.labelA, demo.labelB));
  assert.deepStrictEqual(csv.rows.map(({ Exception, Key }) => [Exception, Key]), [
    ['Different', 'RF-1002'], ['Only in PMS', 'RF-1003'],
    ['Only in Finance ledger', 'RV-1006'], ['Duplicate key in PMS', 'RF-1004']
  ]);
});

test('the browser accepts header-only exports but rejects missing files', () => {
  const { runInNewContext } = require('node:vm');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const source = html.match(/function parseBoth\(\)\{[\s\S]*?\n\}/)?.[0];
  assert.ok(source, 'browser CSV gate is present');
  const fields = Object.fromEntries(['textA', 'textB', 'infoA', 'infoB', 'loadMsg'].map(id => [id, {}]));
  const ctx = { C, $: id => fields[id] };
  runInNewContext(source, ctx);
  const headers = 'Transaction ID,Net Amount\n';
  const record = headers + 'RF-101,-25.00\n';
  for (const [left, right, onlyA, onlyB] of [[record, headers, 1, 0], [headers, record, 0, 1], [headers, headers, 0, 0]]) {
    fields.textA.value = left; fields.textB.value = right;
    assert.equal(ctx.parseBoth(), true);
    assert.deepStrictEqual([fields.infoA.textContent, fields.infoB.textContent],
      [(left === headers ? '0' : '1') + ' rows, 2 columns', (right === headers ? '0' : '1') + ' rows, 2 columns']);
    const result = C.reconcile(ctx.A.rows, ctx.B.rows, C.suggestMapping(ctx.A, ctx.B));
    assert.deepStrictEqual([result.counts.onlyA, result.counts.onlyB], [onlyA, onlyB]);
  }
  fields.textB.value = '   \n';
  assert.equal(ctx.parseBoth(), false);
  assert.match(fields.loadMsg.textContent, /header row/);
});

test('explicit decimal formats parse ambiguous values without changing older mappings', () => {
  assert.strictEqual(C.parseNumber('1,520'), 1520);
  assert.strictEqual(C.parseNumber('1,520', 'comma'), 1.52);
  assert.strictEqual(C.parseNumber('(€ 1.234,567)', 'comma'), -1234.567);
  assert.strictEqual(C.parseNumber('USD 1,234.567', 'dot'), 1234.567);
  assert.strictEqual(C.parseNumber('1,23.45', 'dot'), null);
});
test('opposite decimal conventions match and a thousandth survives totals and export', () => {
  const exportRows = amount => C.parseCSV('transaction_id;amount\nRF-1;' + amount).rows;
  const pair = { a: 'amount', b: 'amount', type: 'number', precision: 3, tolerance: 0 };
  const mapping = { keyA: 'transaction_id', keyB: 'transaction_id', numberFormatA: 'comma', numberFormatB: 'dot', pairs: [pair] };
  const saved = JSON.parse(JSON.stringify(mapping));
  const A = exportRows('12,345');
  const same = C.reconcile(A, exportRows('12.345'), saved);
  assert.strictEqual(same.counts.matched, 1);
  assert.deepStrictEqual(same.totals[0], { a: 'amount', b: 'amount', sumA: 12.345, sumB: 12.345, precision: 3, diff: 0 });
  const result = C.reconcile(A, exportRows('12.346'), saved);
  assert.strictEqual(result.different[0].diffs[0].diff, 0.001);
  assert.strictEqual(result.totals[0].diff, 0.001);
  assert.strictEqual(result.totals[0].sumB.toFixed(result.totals[0].precision), '12.346');
  assert.strictEqual(C.parseCSV(C.exceptionsCSV(result, saved, 'A', 'B')).rows[0].Difference, '0.001');
  saved.pairs[0].tolerance = 0.001;
  assert.strictEqual(C.reconcile(A, exportRows('12.346'), saved).counts.matched, 1);
});
