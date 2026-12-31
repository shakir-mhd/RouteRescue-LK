'use client';

import React from 'react';
import { Incident } from '@/utils/store';

interface MonthlyIncidentTrendChartProps {
  incidents: Incident[];
}

export function MonthlyIncidentTrendChart({ incidents }: MonthlyIncidentTrendChartProps) {
  // The last 6 months, oldest first
  const now = new Date();
  const recent = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const displayMonths = recent.map((d) => d.toLocaleString('en-US', { month: 'short' }));
  const displayCounts = recent.map(
    (month) =>
      (incidents || []).filter((inc) => {
        const d = new Date(inc.timestamp);
        return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth();
      }).length
  );

  const maxVal = Math.max(...displayCounts, 4);
  const chartHeight = 140;
  const chartWidth = 320;
  const padding = 20;

  const points = displayCounts.map((val, i) => {
    const x = padding + (i / Math.max(1, displayMonths.length - 1)) * (chartWidth - padding * 2);
    const y = chartHeight - padding - (val / maxVal) * (chartHeight - padding * 2);
    return { x, y, val, month: displayMonths[i] };
  });

  const pathD = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
  }, '');

  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - padding} L ${points[0].x} ${chartHeight - padding} Z`
    : '';

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h4 className="text-base font-bold text-slate-100">Requests per month</h4>
          <p className="text-sm text-slate-400">Last 6 months</p>
        </div>
        <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
          {displayCounts.reduce((a, b) => a + b, 0)} requests
        </span>
      </div>

      <div className="relative w-full h-40 flex items-center justify-center">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id="gradientIncidents" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines */}
          <line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} stroke="#334155" strokeDasharray="3 3" opacity="0.4" />
          <line x1={padding} y1={chartHeight / 2} x2={chartWidth - padding} y2={chartHeight / 2} stroke="#334155" strokeDasharray="3 3" opacity="0.4" />
          <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke="#475569" opacity="0.6" />

          {/* Area Fill */}
          {areaD && <path d={areaD} fill="url(#gradientIncidents)" />}

          {/* Trend Line */}
          {pathD && <path d={pathD} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

          {/* Data Points */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r="4" className="fill-amber-400 stroke-slate-900 stroke-2" />
              <text x={pt.x} y={chartHeight - 4} textAnchor="middle" className="text-[9px] fill-slate-400 font-semibold">
                {pt.month}
              </text>
              <text x={pt.x} y={pt.y - 8} textAnchor="middle" className="text-[9px] fill-amber-300 font-extrabold ">
                {pt.val}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

interface CategoryDistributionChartProps {
  incidents: Incident[];
}

export function CategoryDistributionChart({ incidents }: CategoryDistributionChartProps) {
  const categories: Record<string, number> = {};

  (incidents || []).forEach((inc) => {
    const cat = inc.category || 'General Repair';
    categories[cat] = (categories[cat] || 0) + 1;
  });

  const categoryList = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  const total = incidents.length || 1;

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
      <div className="mb-3">
        <h4 className="text-base font-bold text-slate-100">Types of breakdown</h4>
        <p className="text-sm text-slate-400">All requests</p>
      </div>

      <div className="space-y-3">
        {categoryList.length === 0 && <p className="text-sm text-slate-400">No requests yet.</p>}
        {categoryList.slice(0, 5).map(([name, count]) => {
          const pct = Math.round((count / total) * 100);
          return (
            <div key={name} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  {name}
                </span>
                <span className="font-bold text-slate-400">
                  {count} ({pct}%)
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: '#f59e0b' }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
