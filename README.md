# Worth Today

**What is old money worth today?**

Worth Today calculates the real value of money over time using historical data from the Federal Reserve. Enter an amount and a year range to see two things side by side: how inflation eroded purchasing power, and how much you would have if you'd invested in Treasury Bills instead.

## What it does

- **Inflation adjustment**: uses the Consumer Price Index (CPI) to show what an amount from any year since 1913 is equivalent to later, and the same step backwards
- **Treasury Bill returns**: compounds the historical 3-month T-Bill rate month by month, for start years from 1933
- **Return after inflation**: by how much T-Bills beat inflation or lost to it, in dollars, in percent and as a rate a year
- **Same period for both**: a year stands for its end, so 1970 to 2020 is December 1970 to December 2020 for both figures. The latest year ends with the latest month both series have
- **Links to a result**: the address follows the inputs (`?amount=500&from=1980&to=2020`) and can be copied or bookmarked
- **Historical data tables**: browse the CPI and the T-Bill rate by year or month

How the figures are calculated, and what they leave out, is on the [How it works](https://sirindudler.github.io/worth_today/about) page.

## Stack

- [Next.js 16](https://nextjs.org/) — React framework
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Chart.js](https://www.chartjs.org/) — growth chart

## Running locally

You'll need Node.js 22.18 or later (the tests run TypeScript directly).

```bash
git clone https://github.com/sirindudler/worth_today.git
cd worth_today
npm install
npm run dev
```

Open [http://localhost:3000/worth_today](http://localhost:3000/worth_today).

```bash
npm test         # calculations and data download
npm run build    # static site in out/
```

## Updating the data

The site is built from `data/cpi.json` and `data/treasury-bills.json`, one line a month.

The deployment refreshes them by itself: it runs on every push to `main` and every Monday, downloads both series from FRED, and commits the months that are new. If FRED cannot be reached, the site is built from the files as they are.

To do the same by hand:

```bash
npm run update-data
```

The files are only replaced when both downloads are sound.

## Data sources

| Dataset | Source | Series | From |
|---|---|---|---|
| Consumer Price Index, CPI-U, not seasonally adjusted | FRED | [`CPIAUCNS`](https://fred.stlouisfed.org/series/CPIAUCNS) | January 1913 |
| 3-Month Treasury Bill, secondary market rate | FRED | [`TB3MS`](https://fred.stlouisfed.org/series/TB3MS) | January 1934 |
