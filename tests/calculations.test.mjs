import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { compare, getLimits, monthsBetween, nextMonth, validate } from '../lib/calculations.ts';

const require = createRequire(import.meta.url);
const { parse } = require('../scripts/downloadData.js');

const load = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf-8')).observations;
const cpi = load('cpi.json');
const tbill = load('treasury-bills.json');

// Twelve months a year from January 2000 on: prices rise by a fixed step a
// month, Treasury Bills pay 12 percent a year, which is 1 percent a month.
function madeUp(lastMonth, tbillLastMonth = lastMonth) {
  const prices = {};
  const rates = {};
  let index = 100;
  for (let month = '2000-01'; month <= lastMonth; month = nextMonth(month)) {
    prices[month] = index;
    index += 1;
    if (month <= tbillLastMonth) rates[month] = 12;
  }
  return { prices, rates };
}

const close = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

test('months are counted and stepped across a year end', () => {
  assert.equal(nextMonth('1999-12'), '2000-01');
  assert.equal(nextMonth('2000-01'), '2000-02');
  assert.equal(monthsBetween('1970-12', '1971-12'), 12);
  assert.equal(monthsBetween('1970-12', '2026-11'), 671);
});

test('both results cover the same months, December to December', () => {
  const { prices, rates } = madeUp('2003-12');
  const result = compare(100, 2000, 2002, prices, rates);
  assert.equal(result.startMonth, '2000-12');
  assert.equal(result.endMonth, '2002-12');
  assert.equal(result.months, 24);
  // Prices: index 111 in December 2000, 135 in December 2002.
  close(result.inflation.finalValue, (100 * 135) / 111);
  close(result.inflation.backThenValue, (100 * 111) / 135);
  // Treasury Bills: 24 months at 1 percent, not 36 as when the start year counted.
  close(result.tbill.finalValue, 100 * 1.01 ** 24);
  close(result.tbill.annualPct, (1.01 ** 12 - 1) * 100);
  close(result.real.gain, result.tbill.finalValue - result.inflation.finalValue);
});

test('the chart gets one point a year, the same years for both lines', () => {
  const { prices, rates } = madeUp('2003-12');
  const result = compare(100, 2000, 2003, prices, rates);
  const years = [2000, 2001, 2002, 2003];
  assert.deepEqual(result.inflation.points.map((point) => point.year), years);
  assert.deepEqual(result.tbill.points.map((point) => point.year), years);
  assert.equal(result.inflation.points[0].value, 100);
  assert.equal(result.tbill.points[0].value, 100);
  close(result.tbill.points.at(-1).value, result.tbill.finalValue);
  close(result.inflation.points.at(-1).value, result.inflation.finalValue);
});

test('an unfinished year ends with the latest month both series have', () => {
  // Prices run to August 2003, Treasury Bill rates only to June 2003.
  const { prices, rates } = madeUp('2003-08', '2003-06');
  const limits = getLimits(prices, rates);
  assert.deepEqual(limits, { minYear: 2000, maxYear: 2003, tbillMinYear: 1999, endMonth: '2003-06' });
  const result = compare(100, 2001, 2003, prices, rates);
  assert.equal(result.endMonth, '2003-06');
  assert.equal(result.months, 18);
  close(result.tbill.finalValue, 100 * 1.01 ** 18);
  close(result.inflation.finalValue, (100 * prices['2003-06']) / prices['2001-12']);
});

test('before the Treasury Bill rates start there is inflation only', () => {
  const { prices, rates } = madeUp('2003-12');
  delete rates['2000-01'];
  delete rates['2000-02'];
  for (const month of Object.keys(rates)) if (month < '2001-06') delete rates[month];
  const result = compare(100, 2000, 2003, prices, rates);
  assert.equal(result.tbill, null);
  assert.equal(result.real, null);
  close(result.inflation.finalValue, (100 * prices['2003-12']) / prices['2000-12']);
});

test('inputs outside the data are refused with a reason', () => {
  const { prices, rates } = madeUp('2003-12');
  const limits = getLimits(prices, rates);
  assert.equal(validate(100, 2000, 2003, limits), null);
  assert.match(validate(0, 2000, 2003, limits), /amount/);
  assert.match(validate(100, 1999, 2003, limits), /between 2000 and 2002/);
  assert.match(validate(100, 2000, 2004, limits), /2003 at the latest/);
  assert.match(validate(100, 2002, 2002, limits), /after the start year/);
  assert.equal(compare(100, 2000, 2004, prices, rates), null);
});

test('the real data reaches from 1913, with Treasury Bills from the end of 1933', () => {
  const limits = getLimits(cpi, tbill);
  assert.equal(limits.minYear, 1913);
  assert.equal(limits.tbillMinYear, 1933);
  assert.ok(limits.maxYear >= 2026);
  assert.ok(limits.endMonth in cpi && limits.endMonth in tbill);
});

test('the real data gives the published December to December inflation', () => {
  const result = compare(100, 1970, 2020, cpi, tbill);
  assert.equal(cpi['1970-12'], 39.8);
  assert.equal(cpi['2020-12'], 260.474);
  close(result.inflation.finalValue, 26047.4 / 39.8);
  assert.equal(result.months, 600);
  assert.ok(result.tbill.finalValue > result.inflation.finalValue);
  assert.equal(compare(100, 1920, 2020, cpi, tbill).tbill, null);
  assert.notEqual(compare(100, 1933, 2020, cpi, tbill).tbill, null);
});

test('the download reads months and leaves out the ones FRED has no value for', () => {
  const csv = 'observation_date,TB3MS\n1934-01-01,0.72\n1934-02-01,.\n1934-03-01,0.24\n';
  assert.deepEqual(parse(csv, 'TB3MS'), { '1934-01': 0.72, '1934-03': 0.24 });
  assert.throws(() => parse('<html>blocked</html>', 'TB3MS'), /unexpected header/);
});
