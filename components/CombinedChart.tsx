'use client';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { ChartPoint } from '@/lib/calculations';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

interface CombinedChartProps {
  inflation: ChartPoint[];
  /** null when there are no Treasury Bill rates for the period. */
  tbill: ChartPoint[] | null;
}

export default function CombinedChart({ inflation, tbill }: CombinedChartProps) {
  const labels = inflation.map((point) => point.year.toString());
  // Both lines are drawn against the same years, whatever points each one has.
  const tbillByYear = new Map((tbill ?? []).map((point) => [point.year, point.value]));

  const data = {
    labels,
    datasets: [
      ...(tbill
        ? [
            {
              label: 'T-Bill investment',
              data: inflation.map((point) => tbillByYear.get(point.year) ?? null),
              borderColor: '#27ae60',
              backgroundColor: 'rgba(39,174,96,0.06)',
              fill: true,
              tension: 0.3,
              pointRadius: 0,
              pointHoverRadius: 5,
              borderWidth: 2.5,
            },
          ]
        : []),
      {
        label: 'Same buying power',
        data: inflation.map((point) => point.value),
        borderColor: '#c0392b',
        backgroundColor: 'rgba(192,57,43,0.04)',
        fill: true,
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 5,
        borderWidth: 2,
        borderDash: [5, 3],
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 3,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#fff',
        titleColor: '#1a1a1a',
        bodyColor: '#555',
        borderColor: '#e0ddd8',
        borderWidth: 1,
        padding: 10,
        callbacks: {
          label: (ctx: any) =>
            `${ctx.dataset.label}: $${ctx.parsed.y.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: false,
        // A grey that reads as a faint line on the light and on the dark page.
        grid: { color: 'rgba(136,136,136,0.18)' },
        border: { display: false },
        ticks: {
          color: '#999',
          font: { size: 11 },
          callback: (v: any) => '$' + Number(v).toLocaleString('en-US'),
        },
      },
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: '#999',
          font: { size: 11 },
          maxTicksLimit: 11,
          autoSkip: true,
        },
      },
    },
  };

  return (
    <div>
      <Line data={data} options={options} />
      <div className="flex flex-wrap gap-6 mt-3">
        {tbill && (
          <div className="flex items-center gap-2 text-xs text-[var(--secondary)]">
            <span className="inline-block w-6 h-0.5 bg-[#27ae60]"></span>
            Invested in T-Bills
          </div>
        )}
        <div className="flex items-center gap-2 text-xs text-[var(--secondary)]">
          <span className="inline-block w-6 border-t-2 border-dashed border-[#c0392b]"></span>
          What it takes to buy the same
        </div>
      </div>
    </div>
  );
}
