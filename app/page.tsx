'use client';

import { useCallback, useEffect, useState } from 'react';
import Calculator from '@/components/Calculator';
import DataTables from '@/components/DataTables';
import Link from 'next/link';
import { validate } from '@/lib/calculations';
import { formatMonth, lastCpiMonth, lastTbillMonth, limits } from '@/lib/dataLoader';

const DEFAULT_AMOUNT = 100;
const DEFAULT_START = 1970;
// The latest year there is data for, not the year of the visitor's clock:
// in January the new year has no data yet.
const DEFAULT_END = limits.maxYear;

function query(amount: number, startYear: number, endYear: number): string {
  return `?amount=${amount}&from=${startYear}&to=${endYear}`;
}

export default function Home() {
  const [amount, setAmount] = useState(DEFAULT_AMOUNT);
  const [startYear, setStartYear] = useState(DEFAULT_START);
  const [endYear, setEndYear] = useState(DEFAULT_END);
  const [addressRead, setAddressRead] = useState(false);

  // A link like ?amount=500&from=1980&to=2020 opens with these inputs.
  useEffect(() => {
    const parameters = new URLSearchParams(window.location.search);
    const linked = {
      amount: Number(parameters.get('amount') ?? DEFAULT_AMOUNT),
      from: Number(parameters.get('from') ?? DEFAULT_START),
      to: Number(parameters.get('to') ?? DEFAULT_END),
    };
    if (validate(linked.amount, linked.from, linked.to, limits) === null) {
      setAmount(linked.amount);
      setStartYear(linked.from);
      setEndYear(linked.to);
    }
    setAddressRead(true);
  }, []);

  // The address follows the inputs, so it can be copied or bookmarked at any
  // time. With the inputs the page opens with, it stays bare.
  useEffect(() => {
    if (!addressRead) return;
    const isDefault = amount === DEFAULT_AMOUNT && startYear === DEFAULT_START && endYear === DEFAULT_END;
    const address = window.location.pathname + (isDefault ? '' : query(amount, startYear, endYear));
    window.history.replaceState(null, '', address);
  }, [addressRead, amount, startYear, endYear]);

  const shareUrl = useCallback(
    () => window.location.origin + window.location.pathname + query(amount, startYear, endYear),
    [amount, startYear, endYear],
  );

  return (
    <main className="min-h-screen bg-[var(--background)]">
      {/* Room on the right for the theme button, which sits fixed in that corner. */}
      <header className="border-b border-[var(--border)] pl-8 pr-20 sm:pr-28 py-5 flex items-baseline justify-between gap-4">
        <span className="font-serif text-2xl font-bold text-[var(--foreground)] whitespace-nowrap">Worth Today</span>
        <span className="text-xs text-[var(--secondary)] tracking-widest uppercase flex items-baseline gap-6">
          <span className="hidden md:inline">A historical money calculator</span>
          <Link href="/about" className="text-[var(--foreground)] hover:underline whitespace-nowrap">
            How it works
          </Link>
        </span>
      </header>

      <div className="max-w-5xl mx-auto px-8 py-16">
        <h1 className="font-serif text-5xl md:text-6xl font-bold leading-tight tracking-tight text-[var(--foreground)] mb-16 text-balance">
          What is <em className="italic text-[var(--secondary)]">old money</em><br />worth today?
        </h1>

        <Calculator
          amount={amount}
          startYear={startYear}
          endYear={endYear}
          onAmountChange={setAmount}
          onStartYearChange={setStartYear}
          onEndYearChange={setEndYear}
          shareUrl={shareUrl}
        />

        <div className="mt-20">
          <DataTables startYear={startYear} endYear={endYear} />
        </div>

        <footer className="mt-16 pt-8 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-[var(--secondary)]">
            Data from FRED (Federal Reserve Economic Data) · Consumer Price Index through {formatMonth(lastCpiMonth)} ·
            3-Month Treasury Bill rates through {formatMonth(lastTbillMonth)} ·{' '}
            <Link href="/about" className="underline hover:text-[var(--foreground)]">How it is calculated</Link>
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-xs text-[var(--secondary)] whitespace-nowrap">
              by{' '}
              <a
                href="https://sirindudler.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--foreground)] hover:underline font-medium"
              >
                Sirin Dudler
              </a>
            </span>
            {/* LinkedIn */}
            <a href="https://linkedin.com/in/sirindudler" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#0A66C2">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
            </a>
            {/* GitHub */}
            <a href="https://github.com/sirindudler" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#333">
                <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
              </svg>
            </a>
            {/* Globe */}
            <a href="https://sirindudler.com" target="_blank" rel="noopener noreferrer" aria-label="Website">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
              </svg>
            </a>
            {/* Ko-fi */}
            <a
              href="https://ko-fi.com/sirindudler"
              target="_blank"
              rel="noopener noreferrer"
              style={{ background: '#FF5E5B', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', textDecoration: 'none' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff">
                <path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.782 3.468-.963 1.904.82 1.832 3.011.723 4.311zm6.173.478c-.928.116-1.682.028-1.682.028V7.284h1.77s1.971.551 1.971 2.638c0 1.913-.985 2.667-2.059 3.015z"/>
              </svg>
              <span style={{ color: '#fff', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Support me</span>
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
