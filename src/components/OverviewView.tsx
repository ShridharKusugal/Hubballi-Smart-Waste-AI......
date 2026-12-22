import {useState} from 'react';
import type {AnalyticsSummary, SmartBin} from '../types.ts';

interface OverviewViewProps {
  analytics: AnalyticsSummary;
  bins: SmartBin[];
  onCollectBin: (binId: string) => Promise<void>;
  onNavigate: (tab: 'bins' | 'routes' | 'reports') => void;
}

export function OverviewView({analytics, bins, onCollectBin, onNavigate}: OverviewViewProps) {
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const priorityBins = [...bins]
    .filter((b) => b.fillLevel >= 70)
    .sort((a, b) => b.fillLevel - a.fillLevel)
    .slice(0, 6);

  const maxDailyTotal = Math.max(
    ...analytics.dailyTrend.map((d) => d.wetTons + d.dryTons + d.otherTons),
    40,
  );

  async function handleCollect(id: string) {
    setCollectingId(id);
    try {
      await onCollectBin(id);
    } finally {
      setCollectingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Primary KPI row: single-level bordered strip divided by hairlines */}
      <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Critical Bins (80%+)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {analytics.criticalBins}
            <span className="ml-1.5 text-sm font-normal text-slate-500">/ {analytics.totalBins}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Average fill {analytics.avgFillPct}% across wards</p>
        </div>

        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Collected Today</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {analytics.todayCollectedTons}
            <span className="ml-1 text-sm font-normal text-slate-500">tons</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Simulated municipal total</p>
        </div>

        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Segregation Accuracy</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {analytics.segregationAccuracyPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Wet &amp; dry streams separated</p>
        </div>

        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Active Fleet · Open Issues</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {analytics.activeVehicles}
            <span className="mx-1.5 text-sm font-normal text-slate-400">·</span>
            {analytics.openReports}
          </p>
          <p className="mt-1 text-xs text-slate-500">Trucks en route · Pending reports</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-day collection trend */}
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Weekly Collection Volume</h2>
              <p className="mt-0.5 text-xs text-slate-500">Metric tons collected by waste stream (last 7 days)</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0f5c4d]" aria-hidden="true" />
                Wet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-600" aria-hidden="true" />
                Dry
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-600" aria-hidden="true" />
                Other
              </span>
            </div>
          </div>

          <div className="flex-1 px-5 py-5">
            <div className="grid grid-cols-7 items-end gap-3 pt-4" style={{minHeight: 220}}>
              {analytics.dailyTrend.map((point) => {
                const total = point.wetTons + point.dryTons + point.otherTons;
                const wetH = Math.round((point.wetTons / maxDailyTotal) * 165);
                const dryH = Math.round((point.dryTons / maxDailyTotal) * 165);
                const otherH = Math.round((point.otherTons / maxDailyTotal) * 165);
                const isHovered = hoveredDay === point.day;

                return (
                  <div
                    key={point.day}
                    className="flex flex-col items-center gap-2"
                    onMouseEnter={() => setHoveredDay(point.day)}
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {total.toFixed(1)}
                    </span>
                    <div
                      className={`flex w-full max-w-[44px] flex-col-reverse overflow-hidden rounded-t-sm transition-opacity ${
                        hoveredDay && !isHovered ? 'opacity-50' : 'opacity-100'
                      }`}
                    >
                      <div style={{height: `${wetH}px`}} className="w-full bg-[#0f5c4d]" />
                      <div style={{height: `${dryH}px`}} className="w-full bg-slate-600" />
                      <div style={{height: `${otherH}px`}} className="w-full bg-amber-600" />
                    </div>
                    <span className="text-xs font-medium text-slate-600">{point.day}</span>
                  </div>
                );
              })}
            </div>

            {hoveredDay && (
              <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                {(() => {
                  const p = analytics.dailyTrend.find((d) => d.day === hoveredDay);
                  if (!p) return null;
                  return `${p.day} breakdown · Wet: ${p.wetTons} t · Dry: ${p.dryTons} t · E-Waste & Hazardous: ${p.otherTons} t`;
                })()}
              </div>
            )}
            {!hoveredDay && (
              <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                Hover over a day column to inspect the waste stream breakdown.
              </div>
            )}
          </div>
        </section>

        {/* Priority bin queue */}
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Priority Pickups</h2>
              <p className="mt-0.5 text-xs text-slate-500">Bins at or above 70% capacity</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('routes')}
              className="text-xs font-medium text-[#0f5c4d] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Optimize route
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {priorityBins.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500">
                All monitored bins are below 70% capacity.
              </div>
            ) : (
              priorityBins.map((bin) => (
                <div key={bin.id} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{bin.label}</p>
                    <p className="text-xs text-slate-500">
                      {bin.locality} · {bin.ward} · {bin.wasteType}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        bin.fillLevel >= 80 ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {bin.fillLevel}%
                    </span>
                    <button
                      type="button"
                      disabled={collectingId === bin.id}
                      onClick={() => handleCollect(bin.id)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {collectingId === bin.id ? 'Saving...' : 'Collect'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Ward performance table */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Ward Segregation Summary</h2>
            <p className="mt-0.5 text-xs text-slate-500">Aggregated from active ultrasonic bin nodes</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('bins')}
            className="text-xs font-medium text-[#0f5c4d] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all bins
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-2.5">Ward</th>
                <th className="px-5 py-2.5 text-right">Estimated Load (tons)</th>
                <th className="px-5 py-2.5 text-right">Segregation Rate</th>
                <th className="px-5 py-2.5 text-right">Critical Bins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.wardBreakdown.map((w) => (
                <tr key={w.ward} className="hover:bg-slate-50/80">
                  <td className="px-5 py-2.5 font-medium text-slate-900">{w.ward}</td>
                  <td className="px-5 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {w.totalTons.toFixed(1)}
                  </td>
                  <td className="px-5 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {w.segregationPct}%
                  </td>
                  <td
                    className={`px-5 py-2.5 text-right font-mono text-xs font-medium tabular-nums ${
                      w.criticalBins > 0 ? 'text-red-700' : 'text-slate-500'
                    }`}
                  >
                    {w.criticalBins}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
