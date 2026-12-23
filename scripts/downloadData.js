// Refreshes data/cpi.json and data/treasury-bills.json from FRED.
//
// Both series are downloaded and checked first. The files are only replaced
// when both are sound, so a failed or half download never damages the data
// the site is built from.
//
//   npm run update-data

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

const SERIES = [
  {
    id: 'CPIAUCNS',
    file: 'cpi.json',
    name: 'Consumer Price Index for All Urban Consumers, not seasonally adjusted (1982-84 = 100)',
    firstMonth: '1913-01',
  },
  {
    id: 'TB3MS',
    file: 'treasury-bills.json',
    name: '3-Month Treasury Bill secondary market rate, monthly average, percent a year',
    firstMonth: '1934-01',
  },
];

async function download(id) {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) {
    throw new Error(`${id}: FRED answered ${response.status}`);
  }
  return response.text();
}

// "observation_date,CPIAUCNS\n1913-01-01,9.8\n..." -> { "1913-01": 9.8, ... }
// FRED writes a missing month as "." or leaves it empty; such months are left out.
function parse(csv, id) {
  const lines = csv.trim().split(/\r?\n/);
  const header = lines[0].split(',').map((cell) => cell.trim());
  if (header.length !== 2 || header[1] !== id) {
    throw new Error(`${id}: unexpected header "${lines[0]}"`);
  }
  const observations = {};
  for (const line of lines.slice(1)) {
    const [date, value] = line.split(',').map((cell) => cell.trim());
    if (!/^\d{4}-\d{2}-01$/.test(date)) {
      throw new Error(`${id}: unexpected date "${date}"`);
    }
    if (value === '' || value === '.') continue;
    const number = Number(value);
    if (!Number.isFinite(number)) {
      throw new Error(`${id}: unexpected value "${value}" for ${date}`);
    }
    observations[date.slice(0, 7)] = number;
  }
  return observations;
}

function readExisting(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf-8')).observations || {};
  } catch {
    return {};
  }
}

// A download is accepted when it starts where the series starts and holds at
// least as many months as the file it replaces.
function check(series, observations) {
  const months = Object.keys(observations).sort();
  if (months[0] !== series.firstMonth) {
    throw new Error(`${series.id}: starts in ${months[0]}, expected ${series.firstMonth}`);
  }
  const existing = Object.keys(readExisting(series.file)).length;
  if (months.length < existing) {
    throw new Error(`${series.id}: only ${months.length} months, the current file has ${existing}`);
  }
  return months;
}

// One month per line, so a refresh shows up in git as the added months.
function serialize(series, observations, months) {
  const rows = months.map((month) => `    "${month}": ${observations[month]}`);
  return [
    '{',
    `  "series": ${JSON.stringify(series.id)},`,
    `  "name": ${JSON.stringify(series.name)},`,
    `  "source": ${JSON.stringify(`https://fred.stlouisfed.org/series/${series.id}`)},`,
    '  "observations": {',
    rows.join(',\n'),
    '  }',
    '}',
    '',
  ].join('\n');
}

async function main() {
  const results = [];
  for (const series of SERIES) {
    const observations = parse(await download(series.id), series.id);
    const months = check(series, observations);
    results.push({ series, text: serialize(series, observations, months), months });
  }
  for (const { series, text, months } of results) {
    const target = path.join(DATA_DIR, series.file);
    const changed = !fs.existsSync(target) || fs.readFileSync(target, 'utf-8') !== text;
    if (changed) fs.writeFileSync(target, text);
    console.log(
      `${series.id}: ${months[0]} to ${months[months.length - 1]}, ${months.length} months, ` +
        (changed ? 'updated' : 'unchanged'),
    );
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`Data not updated: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { parse, serialize, SERIES };
