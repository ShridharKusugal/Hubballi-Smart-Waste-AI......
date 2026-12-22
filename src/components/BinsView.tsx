import {RefreshCw, Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {BinStatus, SmartBin} from '../types.ts';
import {HubballiMap} from './HubballiMap.tsx';

interface BinsViewProps {
  bins: SmartBin[];
  onCollectBin: (binId: string) => Promise<void>;
  onSimulateTick: () => Promise<void>;
}

const STATUS_FILTERS: Array<'All' | BinStatus> = ['All', 'Critical', 'Warning', 'Normal'];

export function BinsView({bins, onCollectBin, onSimulateTick}: BinsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BinStatus>('All');
  const [selectedBinId, setSelectedBinId] = useState<string | null>(bins[0]?.id ?? null);
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const filteredBins = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bins.filter((bin) => {
      if (statusFilter !== 'All' && bin.status !== statusFilter) return false;
      if (!q) return true;
      return (
        bin.id.toLowerCase().includes(q) ||
        bin.label.toLowerCase().includes(q) ||
        bin.locality.toLowerCase().includes(q) ||
        bin.ward.toLowerCase().includes(q) ||
        bin.wasteType.toLowerCase().includes(q)
      );
    });
  }, [bins, query, statusFilter]);

  const selectedBin = bins.find((b) => b.id === selectedBinId) ?? null;

  async function handleCollect(id: string) {
    setCollectingId(id);
    try {
      await onCollectBin(id);
    } finally {
      setCollectingId(null);
    }
  }

  async function handleSimulate() {
    setRefreshing(true);
    try {
      await onSimulateTick();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bin ID, ward, locality..."
              aria-label="Search smart bins"
              className="w-64 rounded-md border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
            />
          </div>

          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={handleSimulate}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Simulate Sensor Reading
        </button>
      </div>

      {/* Map + Selected Bin details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HubballiMap
            bins={filteredBins}
            selectedBinId={selectedBinId}
            onSelectBin={setSelectedBinId}
          />
        </div>

        <aside className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 lg:col-span-4">
          {selectedBin ? (
            <div className="space-y-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {selectedBin.id} · {selectedBin.ward}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">{selectedBin.label}</h2>
                <p className="text-sm text-slate-600">{selectedBin.locality}, Hubballi</p>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-slate-500">Current fill level</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      selectedBin.fillLevel >= 80
                        ? 'text-red-700'
                        : selectedBin.fillLevel >= 55
                        ? 'text-amber-700'
                        : 'text-green-700'
                    }`}
                  >
                    {selectedBin.fillLevel}% · {selectedBin.status}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full transition-all ${
                      selectedBin.fillLevel >= 80
                        ? 'bg-red-600'
                        : selectedBin.fillLevel >= 55
                        ? 'bg-amber-600'
                        : 'bg-green-600'
                    }`}
                    style={{width: `${selectedBin.fillLevel}%`}}
                  />
                </div>
              </div>

              <dl className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Waste stream</dt>
                  <dd className="font-medium text-slate-900">{selectedBin.wasteType}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Capacity</dt>
                  <dd className="font-mono text-slate-900 tabular-nums">{selectedBin.capacityLiters} L</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Internal temp</dt>
                  <dd className="font-mono text-slate-900 tabular-nums">{selectedBin.temperatureC} °C</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Node battery</dt>
                  <dd className="font-mono text-slate-900 tabular-nums">{selectedBin.batteryPct}%</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Last collected</dt>
                  <dd className="text-slate-700">{selectedBin.lastCollected}</dd>
                </div>
              </dl>

              <button
                type="button"
                disabled={collectingId === selectedBin.id}
                onClick={() => handleCollect(selectedBin.id)}
                className="w-full rounded-md bg-[#0f5c4d] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0b463b] disabled:opacity-50 cursor-pointer"
              >
                {collectingId === selectedBin.id ? 'Recording pickup...' : 'Mark Bin Collected'}
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a bin on the map or table to inspect sensor readings.</p>
          )}
        </aside>
      </div>

      {/* Data table */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-4 py-2.5">Bin ID</th>
                <th className="px-4 py-2.5">Location</th>
                <th className="px-4 py-2.5">Ward</th>
                <th className="px-4 py-2.5">Stream</th>
                <th className="px-4 py-2.5 text-right">Fill</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Battery</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBins.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    No bins match the current filter.
                  </td>
                </tr>
              ) : (
                filteredBins.map((bin) => (
                  <tr
                    key={bin.id}
                    onClick={() => setSelectedBinId(bin.id)}
                    className={`cursor-pointer transition-colors ${
                      selectedBinId === bin.id ? 'bg-[#0f5c4d]/5' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-700">{bin.id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {bin.label}
                      <span className="ml-2 text-xs font-normal text-slate-500">{bin.locality}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">{bin.ward}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{bin.wasteType}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {bin.fillLevel}%
                    </td>
                    <td
                      className={`px-4 py-2.5 text-xs font-medium ${
                        bin.status === 'Critical'
                          ? 'text-red-700'
                          : bin.status === 'Warning'
                          ? 'text-amber-700'
                          : 'text-green-700'
                      }`}
                    >
                      {bin.status}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {bin.batteryPct}%
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={collectingId === bin.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCollect(bin.id);
                        }}
                        className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {collectingId === bin.id ? 'Saving...' : 'Collect'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
