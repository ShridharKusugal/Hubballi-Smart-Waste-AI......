import {useState} from 'react';
import type {CollectionVehicle, RouteOptimizationResult, SmartBin} from '../types.ts';
import {HubballiMap} from './HubballiMap.tsx';

interface RoutePlannerViewProps {
  bins: SmartBin[];
  vehicles: CollectionVehicle[];
  onOptimize: (params: {vehicleId: string; thresholdPct: number; maxStops: number}) => Promise<RouteOptimizationResult>;
}

export function RoutePlannerView({bins, vehicles, onOptimize}: RoutePlannerViewProps) {
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? 'TRK-01');
  const [thresholdPct, setThresholdPct] = useState(65);
  const [maxStops, setMaxStops] = useState(7);
  const [result, setResult] = useState<RouteOptimizationResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRunOptimizer() {
    setLoading(true);
    try {
      const data = await onOptimize({vehicleId, thresholdPct, maxStops});
      setResult(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Optimizer controls */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-4">
          <h2 className="text-sm font-semibold text-slate-900">Route Optimization Parameters</h2>
          <p className="mt-1 text-xs text-slate-500">
            Ranks overflowing bins using weighted nearest-neighbor routing from Karwar Road Depot.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="vehicle-select" className="block text-xs font-medium text-slate-700">
                Assigned Vehicle
              </label>
              <select
                id="vehicle-select"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} · {v.zone} ({v.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="threshold-range" className="font-medium text-slate-700">
                  Minimum Fill Threshold
                </label>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">{thresholdPct}%</span>
              </div>
              <input
                id="threshold-range"
                type="range"
                min={30}
                max={90}
                step={5}
                value={thresholdPct}
                onChange={(e) => setThresholdPct(Number(e.target.value))}
                className="mt-2 w-full accent-[#0f5c4d]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="max-stops-range" className="font-medium text-slate-700">
                  Maximum Stops
                </label>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">{maxStops}</span>
              </div>
              <input
                id="max-stops-range"
                type="range"
                min={2}
                max={12}
                step={1}
                value={maxStops}
                onChange={(e) => setMaxStops(Number(e.target.value))}
                className="mt-2 w-full accent-[#0f5c4d]"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleRunOptimizer}
              className="w-full rounded-md bg-[#0f5c4d] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0b463b] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Calculating route...' : 'Generate Optimal Route'}
            </button>
          </div>

          {result && (
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
              <div>
                <dt className="text-slate-500">Total distance</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {result.totalDistanceKm} km
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Distance saved</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-green-700 tabular-nums">
                  {result.distanceSavedPct}%
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Estimated time</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {result.estimatedMinutes} min
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Projected load</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {result.totalEstimatedKg} kg
                </dd>
              </div>
            </dl>
          )}
        </section>

        {/* Route Map */}
        <div className="lg:col-span-8">
          <HubballiMap
            bins={bins}
            routeStops={result?.stops ?? []}
            depotName={result?.depotName ?? 'Karwar Road Depot'}
          />
        </div>
      </div>

      {/* Ordered stop itinerary */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Optimized Stop Sequence</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {result
              ? `${result.stops.length} stops · Baseline ${result.baselineDistanceKm} km vs optimized ${result.totalDistanceKm} km · Est. fuel ${result.estimatedFuelLiters} L`
              : 'Run the optimizer to generate an ordered pickup itinerary.'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-4 py-2.5">Stop</th>
                <th className="px-4 py-2.5">Bin Location</th>
                <th className="px-4 py-2.5">Ward</th>
                <th className="px-4 py-2.5">Stream</th>
                <th className="px-4 py-2.5 text-right">Fill</th>
                <th className="px-4 py-2.5 text-right">Est. Weight</th>
                <th className="px-4 py-2.5 text-right">Cumulative Dist.</th>
                <th className="px-4 py-2.5 text-right">ETA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!result || result.stops.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    {result
                      ? 'No bins currently meet the selected fill threshold.'
                      : 'No route generated yet. Choose a vehicle and click Generate Optimal Route.'}
                  </td>
                </tr>
              ) : (
                result.stops.map((stop) => (
                  <tr key={stop.binId} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0f5c4d] tabular-nums">
                      #{stop.order}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {stop.label}
                      <span className="ml-2 text-xs font-normal text-slate-500">{stop.locality}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{stop.ward}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{stop.wasteType}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {stop.fillLevel}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {stop.estimatedKg} kg
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {stop.cumulativeDistanceKm.toFixed(2)} km
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      +{stop.etaMinutes} min
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fleet roster */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Collection Fleet Status</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-4 py-2.5">Vehicle</th>
                <th className="px-4 py-2.5">Driver</th>
                <th className="px-4 py-2.5">Assigned Zone</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Load</th>
                <th className="px-4 py-2.5 text-right">Fuel</th>
                <th className="px-4 py-2.5 text-right">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-900">{v.plateNumber}</td>
                  <td className="px-4 py-2.5 text-slate-700">{v.driverName}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">{v.zone}</td>
                  <td
                    className={`px-4 py-2.5 text-xs font-medium ${
                      v.status === 'En Route'
                        ? 'text-green-700'
                        : v.status === 'Maintenance'
                        ? 'text-red-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {v.status}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {v.loadPct}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {v.fuelLevelPct}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {v.totalStops > 0 ? `${v.stopsCompleted} / ${v.totalStops}` : '—'}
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
