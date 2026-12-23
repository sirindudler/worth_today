// The arithmetic of the site, without any data in it.
//
// A series maps a month ("1970-12") to a value. Both results are measured over
// the same months: from December of the start year to December of the end
// year. For the latest year that is not complete yet, the period ends with the
// latest month both series have.

export type Series = Record<string, number>;

export interface ChartPoint {
  year: number;
  value: number;
}

export interface Growth {
  finalValue: number;
  /** Change over the whole period, in percent. */
  totalPct: number;
  /** The same change as a compounded yearly rate, in percent. */
  annualPct: number;
  points: ChartPoint[];
}

export interface Limits {
  /** Earliest start year: the first year with a December in the price index. */
  minYear: number;
  /** Latest end year: the year of endMonth. */
  maxYear: number;
  /** Earliest start year for which Treasury Bill rates cover the whole period. */
  tbillMinYear: number;
  /** Latest month that both series have. */
  endMonth: string;
}

export interface Comparison {
  amount: number;
  startYear: number;
  endYear: number;
  startMonth: string;
  endMonth: string;
  months: number;
  inflation: Growth & {
    /** What the amount, taken as money of the end month, was worth at the start. */
    backThenValue: number;
  };
  /** null when Treasury Bill rates do not cover the period. */
  tbill: Growth | null;
  /** Treasury Bills measured against prices. null without Treasury Bills. */
  real: { gain: number; totalPct: number; annualPct: number } | null;
}

export function nextMonth(month: string): string {
  const year = Number(month.slice(0, 4));
  const number = Number(month.slice(5, 7));
  return number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, '0')}`;
}

/** Number of months from one month to a later one: 1970-12 to 1971-12 is 12. */
export function monthsBetween(from: string, to: string): number {
  return (
    (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
    (Number(to.slice(5, 7)) - Number(from.slice(5, 7)))
  );
}

export function getLimits(cpi: Series, tbill: Series): Limits {
  const cpiMonths = Object.keys(cpi).sort();
  const tbillMonths = Object.keys(tbill).sort();
  const lastCommon = [...cpiMonths].reverse().find((month) => month in tbill);
  if (!lastCommon) {
    throw new Error('The price index and the Treasury Bill rates share no month');
  }
  const firstDecember = cpiMonths.find((month) => month.endsWith('-12'));
  if (!firstDecember) {
    throw new Error('The price index holds no December');
  }
  // Money invested at the end of a year earns from January on, so rates that
  // start in January 1934 already serve a start at the end of 1933.
  const firstRate = tbillMonths[0];
  const firstRateYear = Number(firstRate.slice(0, 4));
  return {
    minYear: Number(firstDecember.slice(0, 4)),
    maxYear: Number(lastCommon.slice(0, 4)),
    tbillMinYear: firstRate.endsWith('-01') ? firstRateYear - 1 : firstRateYear,
    endMonth: lastCommon,
  };
}

/** The reason an input cannot be calculated, or null when it can. */
export function validate(amount: number, startYear: number, endYear: number, limits: Limits): string | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Enter an amount above zero.';
  }
  if (!Number.isInteger(startYear) || startYear < limits.minYear || startYear > limits.maxYear - 1) {
    return `The start year must be between ${limits.minYear} and ${limits.maxYear - 1}.`;
  }
  if (!Number.isInteger(endYear) || endYear > limits.maxYear) {
    return `The end year can be ${limits.maxYear} at the latest.`;
  }
  if (endYear <= startYear) {
    return 'The end year must be after the start year.';
  }
  return null;
}

function growth(amount: number, finalValue: number, months: number, points: ChartPoint[]): Growth {
  const ratio = finalValue / amount;
  return {
    finalValue,
    totalPct: (ratio - 1) * 100,
    annualPct: (Math.pow(ratio, 12 / months) - 1) * 100,
    points,
  };
}

export function compare(
  amount: number,
  startYear: number,
  endYear: number,
  cpi: Series,
  tbill: Series,
): Comparison | null {
  const limits = getLimits(cpi, tbill);
  if (validate(amount, startYear, endYear, limits) !== null) {
    return null;
  }
  const startMonth = `${startYear}-12`;
  const december = `${endYear}-12`;
  const endMonth = december <= limits.endMonth ? december : limits.endMonth;
  const cpiStart = cpi[startMonth];
  const cpiEnd = cpi[endMonth];
  if (cpiStart === undefined || cpiEnd === undefined) {
    return null;
  }
  const months = monthsBetween(startMonth, endMonth);

  // One point a year: each December, and the end month for an unfinished year.
  const monthOfYear = (year: number) => (year < endYear ? `${year}-12` : endMonth);

  const inflationPoints: ChartPoint[] = [];
  for (let year = startYear; year <= endYear; year++) {
    const index = cpi[monthOfYear(year)];
    if (index !== undefined) {
      inflationPoints.push({ year, value: (amount * index) / cpiStart });
    }
  }
  const inflation = {
    ...growth(amount, (amount * cpiEnd) / cpiStart, months, inflationPoints),
    backThenValue: (amount * cpiStart) / cpiEnd,
  };

  // The rate of a month is a yearly rate. A twelfth of it is earned in that
  // month, on everything earned before.
  let value = amount;
  let covered = true;
  const tbillPoints: ChartPoint[] = [{ year: startYear, value: amount }];
  for (let month = nextMonth(startMonth); month <= endMonth; month = nextMonth(month)) {
    const rate = tbill[month];
    if (rate === undefined) {
      covered = false;
      break;
    }
    value *= 1 + rate / 1200;
    const year = Number(month.slice(0, 4));
    if (month === monthOfYear(year)) {
      tbillPoints.push({ year, value });
    }
  }
  const tbillGrowth = covered ? growth(amount, value, months, tbillPoints) : null;

  let real: Comparison['real'] = null;
  if (tbillGrowth) {
    const ratio = tbillGrowth.finalValue / inflation.finalValue;
    real = {
      gain: tbillGrowth.finalValue - inflation.finalValue,
      totalPct: (ratio - 1) * 100,
      annualPct: (Math.pow(ratio, 12 / months) - 1) * 100,
    };
  }

  return { amount, startYear, endYear, startMonth, endMonth, months, inflation, tbill: tbillGrowth, real };
}
