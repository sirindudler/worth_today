import cpiFile from '@/data/cpi.json';
import tbillFile from '@/data/treasury-bills.json';
import { compare, getLimits, type Comparison, type Series } from './calculations';

export const cpi: Series = cpiFile.observations;
export const tbill: Series = tbillFile.observations;
export const limits = getLimits(cpi, tbill);

export const lastCpiMonth = Object.keys(cpi).sort().pop() as string;
export const lastTbillMonth = Object.keys(tbill).sort().pop() as string;

export function calculate(amount: number, startYear: number, endYear: number): Comparison | null {
  return compare(amount, startYear, endYear, cpi, tbill);
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "2026-11" becomes "November 2026". */
export function formatMonth(month: string): string {
  return `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

export interface YearRow {
  year: number;
  value: number;
}

export interface MonthRow {
  year: number;
  month: number;
  date: string;
  value: number;
}

/** Monthly values of a series from January of one year to December of another. */
export function monthlyRows(series: Series, startYear: number, endYear: number): MonthRow[] {
  return Object.keys(series)
    .sort()
    .filter((month) => month >= `${startYear}-01` && month <= `${endYear}-12`)
    .map((month) => ({
      year: Number(month.slice(0, 4)),
      month: Number(month.slice(5, 7)),
      date: month,
      value: series[month],
    }));
}

/** The average of the months of each year. */
export function yearlyRows(series: Series, startYear: number, endYear: number): YearRow[] {
  const byYear = new Map<number, number[]>();
  for (const row of monthlyRows(series, startYear, endYear)) {
    byYear.set(row.year, [...(byYear.get(row.year) ?? []), row.value]);
  }
  return [...byYear.entries()].map(([year, values]) => ({
    year,
    value: values.reduce((sum, value) => sum + value, 0) / values.length,
  }));
}
