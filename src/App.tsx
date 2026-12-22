import {
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquareWarning,
  Route,
  ScanLine,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {BinsView} from './components/BinsView.tsx';
import {ClassifierView} from './components/ClassifierView.tsx';
import {OverviewView} from './components/OverviewView.tsx';
import {ReportsView} from './components/ReportsView.tsx';
import {RoutePlannerView} from './components/RoutePlannerView.tsx';
import type {
  AnalyticsSummary,
  CitizenReport,
  CollectionVehicle,
  ReportStatus,
  RouteOptimizationResult,
  SmartBin,
  WasteClassificationResult,
} from './types.ts';

type TabKey = 'overview' | 'bins' | 'routes' | 'classifier' | 'reports';

const NAV_ITEMS: Array<{key: TabKey; label: string; icon: typeof LayoutDashboard}> = [
  {key: 'overview', label: 'Overview', icon: LayoutDashboard},
  {key: 'bins', label: 'Bins & Map', icon: MapPin},
  {key: 'routes', label: 'Route Planner', icon: Route},
  {key: 'classifier', label: 'Waste Classifier', icon: ScanLine},
  {key: 'reports', label: 'Citizen Reports', icon: MessageSquareWarning},
];

const TAB_TITLES: Record<TabKey, string> = {
  overview: 'Operations Overview',
  bins: 'Smart Bins & Ward Map',
  routes: 'Collection Route Planner',
  classifier: 'Waste Stream Classifier',
  reports: 'Citizen Issue Reports',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [bins, setBins] = useState<SmartBin[]>([]);
  const [vehicles, setVehicles] = useState<CollectionVehicle[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [aRes, bRes, vRes, rRes] = await Promise.all([
        fetch('/api/analytics'),
        fetch('/api/bins'),
        fetch('/api/vehicles'),
        fetch('/api/reports'),
      ]);
      if (!aRes.ok || !bRes.ok || !vRes.ok || !rRes.ok) {
        throw new Error('Failed to load operational data from server.');
      }
      const [aData, bData, vData, rData] = await Promise.all([
        aRes.json(),
        bRes.json(),
        vRes.json(),
        rRes.json(),
      ]);
      setAnalytics(aData);
      setBins(bData);
      setVehicles(vData);
      setReports(rData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function refreshAnalyticsAndBins() {
    const [aRes, bRes] = await Promise.all([fetch('/api/analytics'), fetch('/api/bins')]);
    if (aRes.ok) setAnalytics(await aRes.json());
    if (bRes.ok) setBins(await bRes.json());
  }

  async function handleCollectBin(binId: string) {
    const res = await fetch(`/api/bins/${encodeURIComponent(binId)}/collect`, {method: 'POST'});
    if (!res.ok) throw new Error('Failed to record collection');
    await refreshAnalyticsAndBins();
  }

  async function handleSimulateTick() {
    const res = await fetch('/api/bins/simulate', {method: 'POST'});
    if (!res.ok) throw new Error('Failed to simulate sensor update');
    await refreshAnalyticsAndBins();
  }

  async function handleOptimizeRoute(params: {
    vehicleId: string;
    thresholdPct: number;
    maxStops: number;
  }): Promise<RouteOptimizationResult> {
    const res = await fetch('/api/vehicles/optimize', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to optimize route');
    const data = (await res.json()) as RouteOptimizationResult;
    const vRes = await fetch('/api/vehicles');
    if (vRes.ok) setVehicles(await vRes.json());
    return data;
  }

  async function handleClassify(item: string): Promise<WasteClassificationResult> {
    const res = await fetch('/api/classify', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({item}),
    });
    if (!res.ok) throw new Error('Classification request failed');
    return (await res.json()) as WasteClassificationResult;
  }

  async function handleCreateReport(payload: {
    title: string;
    ward: string;
    locality: string;
    issueType: CitizenReport['issueType'];
    reporterName: string;
    description: string;
  }) {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save report');
    const [rRes, aRes] = await Promise.all([fetch('/api/reports'), fetch('/api/analytics')]);
    if (rRes.ok) setReports(await rRes.json());
    if (aRes.ok) setAnalytics(await aRes.json());
  }

  async function handleUpdateReportStatus(id: string, status: ReportStatus) {
    const res = await fetch(`/api/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({status}),
    });
    if (!res.ok) throw new Error('Failed to update status');
    const [rRes, aRes] = await Promise.all([fetch('/api/reports'), fetch('/api/analytics')]);
    if (rRes.ok) setReports(await rRes.json());
    if (aRes.ok) setAnalytics(await aRes.json());
  }

  function selectTab(tab: TabKey) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => selectTab('overview')}
            className="text-left font-['Plus_Jakarta_Sans'] text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hubballi Waste AI
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map(({key, label, icon: Icon}) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectTab(key)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#0f5c4d]/10 text-[#0f5c4d]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4 text-xs leading-relaxed text-slate-500">
          Academic MCA prototype. Sensor readings, GPS tracking, and operational data are simulated for demonstration.
        </div>
      </aside>

      {/* Main layout */}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">Hubballi</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-semibold text-slate-900">{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => selectTab('reports')}
            className="rounded-md bg-[#0f5c4d] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0b463b] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Report Issue
          </button>
        </header>

        <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-lg border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
              <p className="font-medium">{error}</p>
              <button
                type="button"
                onClick={loadAll}
                className="mt-2 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-50 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && analytics && (
                <OverviewView
                  analytics={analytics}
                  bins={bins}
                  onCollectBin={handleCollectBin}
                  onNavigate={selectTab}
                />
              )}
              {activeTab === 'bins' && (
                <BinsView
                  bins={bins}
                  onCollectBin={handleCollectBin}
                  onSimulateTick={handleSimulateTick}
                />
              )}
              {activeTab === 'routes' && (
                <RoutePlannerView
                  bins={bins}
                  vehicles={vehicles}
                  onOptimize={handleOptimizeRoute}
                />
              )}
              {activeTab === 'classifier' && (
                <ClassifierView onClassify={handleClassify} />
              )}
              {activeTab === 'reports' && (
                <ReportsView
                  reports={reports}
                  onCreateReport={handleCreateReport}
                  onUpdateStatus={handleUpdateReportStatus}
                />
              )}
            </>
          )}
        </main>

        <footer className="mx-auto max-w-[1280px] border-t border-slate-200 px-4 py-5 text-xs text-slate-500 sm:px-6">
          Hubballi Smart Waste AI · Independent academic prototype (not an officially deployed HDMC system).
        </footer>
      </div>
    </div>
  );
}
