'use client';

import { useEffect, useMemo, useState } from 'react';
import CombinedChart from './CombinedChart';
import { validate } from '@/lib/calculations';
import { calculate, formatMonth, limits } from '@/lib/dataLoader';

interface CalculatorProps {
  amount: number;
  startYear: number;
  endYear: number;
  onAmountChange: (amount: number) => void;
  onStartYearChange: (year: number) => void;
  onEndYearChange: (year: number) => void;
  /** Address of this page with the current inputs in it. */
  shareUrl: () => string;
}

const money = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const percent = (value: number, digits = 1) =>
  `${new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)}%`;

function duration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (rest > 0) parts.push(`${rest} ${rest === 1 ? 'month' : 'months'}`);
  return parts.join(', ');
}

export default function Calculator({
  amount,
  startYear,
  endYear,
  onAmountChange,
  onStartYearChange,
  onEndYearChange,
  shareUrl,
}: CalculatorProps) {
  // What is typed, which may be half a number. The parent only hears whole values.
  const [amountInput, setAmountInput] = useState(String(amount));
  const [startInput, setStartInput] = useState(String(startYear));
  const [endInput, setEndInput] = useState(String(endYear));
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');

  useEffect(() => setAmountInput(String(amount)), [amount]);
  useEffect(() => setStartInput(String(startYear)), [startYear]);
  useEffect(() => setEndInput(String(endYear)), [endYear]);

  const typedAmount = Number(amountInput);
  const typedStart = Number(startInput);
  const typedEnd = Number(endInput);
  const error = validate(typedAmount, typedStart, typedEnd, limits);

  const result = useMemo(() => calculate(amount, startYear, endYear), [amount, startYear, endYear]);

  const changeAmount = (value: string) => {
    setAmountInput(value);
    const number = Number(value);
    if (value !== '' && Number.isFinite(number) && number > 0) onAmountChange(number);
  };

  const changeYear = (value: string, set: (value: string) => void, report: (year: number) => void) => {
    set(value);
    const year = Number(value);
    if (/^\d{4}$/.test(value) && year >= limits.minYear && year <= limits.maxYear) report(year);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
    setTimeout(() => setCopied('no'), 2500);
  };

  const inputClass =
    'border-b-2 border-[var(--foreground)] bg-transparent text-[var(--foreground)] font-semibold outline-none text-xl w-24 text-center pb-0.5 focus:border-[var(--accent-inflation)] transition-colors';

  const shown = error === null ? result : null;

  return (
    <div className="space-y-10">
      <div>
        {/* Fill-in-the-blank input */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-sm p-8 md:p-10">
          <p className="text-xl md:text-2xl font-light text-[var(--foreground)] leading-relaxed">
            If you had{' '}
            <span className="inline-flex items-baseline gap-1">
              $
              <input
                type="number"
                min="0.01"
                step="1"
                inputMode="decimal"
                aria-label="Amount in dollars"
                value={amountInput}
                onChange={(e) => changeAmount(e.target.value)}
                className={inputClass}
                style={{ width: '110px' }}
              />
            </span>{' '}
            in{' '}
            <input
              type="number"
              min={limits.minYear}
              max={limits.maxYear - 1}
              inputMode="numeric"
              aria-label="Start year"
              value={startInput}
              onChange={(e) => changeYear(e.target.value, setStartInput, onStartYearChange)}
              className={inputClass}
            />
            , by{' '}
            <input
              type="number"
              min={limits.minYear + 1}
              max={limits.maxYear}
              inputMode="numeric"
              aria-label="End year"
              value={endInput}
              onChange={(e) => changeYear(e.target.value, setEndInput, onEndYearChange)}
              className={inputClass}
            />{' '}
            it would be worth...
          </p>
        </div>

        {/* What exactly is measured, and the link to this result */}
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-[var(--secondary)]">
          {error ? (
            <p role="alert" className="text-[var(--accent-inflation)]">{error}</p>
          ) : shown ? (
            <p>
              Measured from the end of {shown.startYear} to {formatMonth(shown.endMonth)}: {duration(shown.months)}.
            </p>
          ) : (
            <p>No data for these years.</p>
          )}
          {shown && (
            <button
              type="button"
              onClick={copyLink}
              className="self-start sm:self-auto shrink-0 border border-[var(--border)] rounded-sm px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--foreground)] transition-colors"
            >
              {copied === 'yes' ? 'Link copied' : copied === 'failed' ? 'Copy it from the address bar' : 'Copy link to this result'}
            </button>
          )}
        </div>
      </div>

      {shown && (
        <>
          {/* Callout cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-sm p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--secondary)] mb-4">
                Adjusted for inflation (CPI)
              </p>
              <p
                className="font-serif font-bold leading-none mb-4 break-words"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', color: 'var(--accent-inflation)' }}
              >
                {money(shown.inflation.finalValue)}
              </p>
              <p className="text-sm text-[var(--secondary)] leading-relaxed">
                Prices {shown.inflation.totalPct >= 0 ? 'rose' : 'fell'}{' '}
                <strong className="text-[var(--foreground)]">{percent(Math.abs(shown.inflation.totalPct))}</strong>,
                which is{' '}
                <strong className="text-[var(--foreground)]">
                  {percent(Math.abs(shown.inflation.annualPct), 2)} a year
                </strong>
                .
                The other way round, {money(shown.amount)} of {formatMonth(shown.endMonth)} bought what{' '}
                <strong className="text-[var(--foreground)]">{money(shown.inflation.backThenValue)}</strong> bought at
                the end of {shown.startYear}.
              </p>
            </div>

            <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-sm p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--secondary)] mb-4">
                Invested in Treasury Bills
              </p>
              {shown.tbill ? (
                <>
                  <p
                    className="font-serif font-bold leading-none mb-4 break-words"
                    style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', color: 'var(--accent-tbill)' }}
                  >
                    {money(shown.tbill.finalValue)}
                  </p>
                  <p className="text-sm text-[var(--secondary)] leading-relaxed">
                    A return of{' '}
                    <strong className="text-[var(--foreground)]">{percent(shown.tbill.totalPct)}</strong>, which is{' '}
                    <strong className="text-[var(--foreground)]">{percent(shown.tbill.annualPct, 2)} a year</strong>,
                    from rolling over 3-month Treasury Bills and reinvesting the interest every month.
                  </p>
                </>
              ) : (
                <p className="text-sm text-[var(--secondary)] leading-relaxed">
                  Treasury Bill rates are on record from January 1934. Choose{' '}
                  <button
                    type="button"
                    onClick={() => onStartYearChange(limits.tbillMinYear)}
                    className="underline text-[var(--foreground)]"
                  >
                    {limits.tbillMinYear}
                  </button>{' '}
                  or a later start year to see what the money would have earned.
                </p>
              )}
            </div>
          </div>

          {/* Verdict */}
          {shown.tbill && shown.real && (
            <div className="rounded-sm px-8 py-5" style={{ background: 'var(--verdict-bg)' }}>
              <p className="text-xs uppercase tracking-widest mb-1" style={{ color: '#888' }}>
                Bottom line
              </p>
              <p
                className="font-serif font-bold text-xl"
                style={{ color: shown.real.gain >= 0 ? '#4ade80' : '#f87171' }}
              >
                {shown.real.gain >= 0
                  ? `T-Bills outran inflation by ${money(shown.real.gain)}`
                  : `Inflation outpaced T-Bills by ${money(-shown.real.gain)}`}
              </p>
              <p className="text-sm mt-1" style={{ color: '#aaa' }}>
                After inflation, the investment {shown.real.gain >= 0 ? 'gained' : 'lost'}{' '}
                {percent(Math.abs(shown.real.totalPct))} in buying power, {percent(Math.abs(shown.real.annualPct), 2)} a
                year.
              </p>
            </div>
          )}

          {/* Chart */}
          {shown.inflation.points.length > 1 && (
            <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-sm p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--secondary)] mb-6">
                {money(shown.amount)} from the end of {shown.startYear} to {formatMonth(shown.endMonth)}
              </p>
              <CombinedChart inflation={shown.inflation.points} tbill={shown.tbill ? shown.tbill.points : null} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
