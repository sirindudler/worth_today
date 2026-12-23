import type { Metadata } from 'next';
import Link from 'next/link';
import { formatMonth, lastCpiMonth, lastTbillMonth, limits } from '@/lib/dataLoader';

const description =
  `How Worth Today calculates what old money is worth: U.S. consumer prices from ${limits.minYear} ` +
  `and 3-month Treasury Bill rates from 1934, both from FRED, measured over the same months.`;

export const metadata: Metadata = {
  title: 'How it works · Worth Today',
  description,
  openGraph: {
    title: 'How Worth Today works',
    description,
    type: 'website',
    url: 'https://sirindudler.github.io/worth_today/about',
  },
};

export default function About() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Worth Today',
    applicationCategory: 'FinanceApplication',
    description:
      'Calculator for the value of U.S. dollars over time: adjusted for inflation, and invested in Treasury Bills.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: [
      `Inflation adjustment with the Consumer Price Index from ${limits.minYear}`,
      'Treasury Bill investment returns from 1934',
      'Return after inflation, in total and a year',
      'Links to a result',
    ],
  };

  const heading = 'font-serif text-2xl font-bold text-[var(--foreground)] mt-14 mb-4';
  const text = 'text-[var(--foreground)] leading-relaxed mb-4';
  const formula =
    'bg-[var(--card-bg)] border border-[var(--border)] rounded-sm px-5 py-4 my-5 text-sm text-[var(--foreground)] overflow-x-auto';
  const cell = 'px-4 py-3 text-sm text-[var(--foreground)] align-top';
  const headCell = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-[var(--secondary)]';

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="min-h-screen bg-[var(--background)]">
        <header className="border-b border-[var(--border)] pl-8 pr-20 sm:pr-28 py-5 flex items-baseline justify-between gap-4">
          <Link href="/" className="font-serif text-2xl font-bold text-[var(--foreground)] whitespace-nowrap">
            Worth Today
          </Link>
          <Link
            href="/"
            className="text-xs text-[var(--foreground)] tracking-widest uppercase hover:underline whitespace-nowrap"
          >
            To the calculator
          </Link>
        </header>

        <article className="max-w-3xl mx-auto px-8 py-16">
          <h1 className="font-serif text-4xl md:text-5xl font-bold leading-tight tracking-tight text-[var(--foreground)] mb-8">
            How it works
          </h1>

          <p className={text}>
            Worth Today takes an amount in U.S. dollars and two years, and answers two questions. How many dollars does
            it take at the end to buy what the amount bought at the start? And what would the amount have grown to in
            the safest investment there is, short-term U.S. government debt?
          </p>
          <p className={text}>
            The difference between the two answers is the return after inflation: what the investment added in buying
            power, or lost.
          </p>

          <h2 className={heading}>The period</h2>
          <p className={text}>
            A year stands for its end. From 1970 to 2020 means from December 1970 to December 2020, which is 50 years.
            Both answers are measured over exactly these months.
          </p>
          <p className={text}>
            The latest year is not over yet, so it ends with the latest month both data series have, at the moment{' '}
            {formatMonth(limits.endMonth)}. The line under the input always says which months a result covers.
          </p>

          <h2 className={heading}>Adjusted for inflation</h2>
          <p className={text}>
            Prices are measured with the Consumer Price Index for All Urban Consumers (CPI-U), not seasonally adjusted.
            It is the index the Bureau of Labor Statistics uses in its own inflation calculator.
          </p>
          <p className={formula}>amount at the end = amount × index at the end ÷ index at the start</p>
          <p className={text}>
            The result also shows the same step backwards: what an amount of today was worth in money of the start
            year.
          </p>

          <h2 className={heading}>Invested in Treasury Bills</h2>
          <p className={text}>
            A 3-month Treasury Bill is a loan to the U.S. government that is paid back after three months. Rolling such
            bills over, again and again, is the usual stand-in for a risk-free investment.
          </p>
          <p className={text}>
            The data holds one rate for every month, given as a rate for a whole year. In each month of the period, a
            twelfth of that rate is earned on everything that is there, interest of earlier months included.
          </p>
          <p className={formula}>value after a month = value before × (1 + rate of the month ÷ 12)</p>
          <p className={text}>This leaves out three things, and all three make the real result a little different:</p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-[var(--foreground)] leading-relaxed">
            <li>Taxes on the interest and the cost of buying the bills are not deducted.</li>
            <li>
              The rate is the average of the month in the secondary market, quoted as a discount. The yield of a bill
              actually bought is slightly higher.
            </li>
            <li>A real bill runs for three months at one rate. Here the rate changes every month.</li>
          </ul>

          <h2 className={heading}>After inflation</h2>
          <p className={text}>
            The bottom line divides the second answer by the first. If Treasury Bills grew to $1,200 while it takes $800
            to buy the same as before, the investment bought 50% more at the end than at the start. The same figure is
            also given as a rate a year.
          </p>

          <h2 className={heading}>The data</h2>
          <div className="border border-[var(--border)] rounded-sm overflow-x-auto mb-4">
            <table className="w-full bg-[var(--card-bg)]">
              <thead className="border-b border-[var(--border)]">
                <tr>
                  <th className={headCell}>Series</th>
                  <th className={headCell}>From</th>
                  <th className={headCell}>Through</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                <tr>
                  <td className={cell}>
                    Consumer Price Index, CPI-U, not seasonally adjusted (
                    <a className="underline" href="https://fred.stlouisfed.org/series/CPIAUCNS">CPIAUCNS</a>)
                  </td>
                  <td className={cell}>January 1913</td>
                  <td className={cell}>{formatMonth(lastCpiMonth)}</td>
                </tr>
                <tr>
                  <td className={cell}>
                    3-Month Treasury Bill, secondary market rate (
                    <a className="underline" href="https://fred.stlouisfed.org/series/TB3MS">TB3MS</a>)
                  </td>
                  <td className={cell}>January 1934</td>
                  <td className={cell}>{formatMonth(lastTbillMonth)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className={text}>
            Both series come from FRED, the data service of the Federal Reserve Bank of St. Louis. A start year can be{' '}
            {limits.minYear} at the earliest. The Treasury Bill answer is there for start years from{' '}
            {limits.tbillMinYear}.
          </p>
          <p className={text}>
            The index has no value for October 2025, because the Bureau of Labor Statistics collected no prices during
            the government shutdown of that month. No result depends on that month.
          </p>

          <h2 className={heading}>What it is not</h2>
          <p className={text}>
            The calculator covers U.S. dollars and U.S. prices only. It is made for curiosity and for learning, and is no
            basis for a tax return, a contract or an investment decision.
          </p>

          <p className="mt-14">
            <Link
              href="/"
              className="inline-block border border-[var(--foreground)] rounded-sm px-5 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--foreground)] hover:text-[var(--background)] transition-colors"
            >
              To the calculator
            </Link>
          </p>
        </article>
      </main>
    </>
  );
}
