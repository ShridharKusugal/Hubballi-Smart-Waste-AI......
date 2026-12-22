import {Plus, X} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import type {CitizenReport, ReportStatus} from '../types.ts';

interface ReportsViewProps {
  reports: CitizenReport[];
  onCreateReport: (payload: {
    title: string;
    ward: string;
    locality: string;
    issueType: CitizenReport['issueType'];
    reporterName: string;
    description: string;
  }) => Promise<void>;
  onUpdateStatus: (id: string, status: ReportStatus) => Promise<void>;
}

const HUBBALLI_WARDS = [
  {ward: 'Ward 28', locality: 'Navanagar'},
  {ward: 'Ward 34', locality: 'Unkal'},
  {ward: 'Ward 39', locality: 'Gokul Road'},
  {ward: 'Ward 41', locality: 'Vidyanagar'},
  {ward: 'Ward 44', locality: 'Hosur'},
  {ward: 'Ward 46', locality: 'Keshwapur'},
  {ward: 'Ward 48', locality: 'Deshpande Nagar'},
  {ward: 'Ward 52', locality: 'Old Hubballi'},
  {ward: 'Ward 56', locality: 'Gadag Road'},
];

const STATUS_TABS: Array<'All' | ReportStatus> = ['All', 'Open', 'Dispatched', 'Resolved'];

export function ReportsView({reports, onCreateReport, onUpdateStatus}: ReportsViewProps) {
  const [filter, setFilter] = useState<'All' | ReportStatus>('All');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [selectedWardIdx, setSelectedWardIdx] = useState(3);
  const [issueType, setIssueType] = useState<CitizenReport['issueType']>('Overflowing Bin');
  const [reporterName, setReporterName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const visibleReports = useMemo(() => {
    if (filter === 'All') return reports;
    return reports.filter((r) => r.status === filter);
  }, [reports, filter]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !reporterName.trim()) {
      setError('Please provide both an issue title and your name.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const wardEntry = HUBBALLI_WARDS[selectedWardIdx] ?? HUBBALLI_WARDS[0];
      await onCreateReport({
        title: title.trim(),
        ward: wardEntry.ward,
        locality: wardEntry.locality,
        issueType,
        reporterName: reporterName.trim(),
        description: description.trim(),
      });
      setTitle('');
      setReporterName('');
      setDescription('');
      setShowForm(false);
    } catch {
      setError('Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0f5c4d] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0b463b] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? 'Close Form' : 'Submit Report'}
        </button>
      </div>

      {showForm && (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">New Citizen Issue Report</h2>
          <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="report-title" className="block text-xs font-medium text-slate-700">
                Issue Title
              </label>
              <input
                id="report-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Overflowing bin near bus stand"
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              />
            </div>

            <div>
              <label htmlFor="report-reporter" className="block text-xs font-medium text-slate-700">
                Reporter Name
              </label>
              <input
                id="report-reporter"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Full name"
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              />
            </div>

            <div>
              <label htmlFor="report-ward" className="block text-xs font-medium text-slate-700">
                Ward &amp; Locality
              </label>
              <select
                id="report-ward"
                value={selectedWardIdx}
                onChange={(e) => setSelectedWardIdx(Number(e.target.value))}
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              >
                {HUBBALLI_WARDS.map((w, idx) => (
                  <option key={w.ward} value={idx}>
                    {w.ward} · {w.locality}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-type" className="block text-xs font-medium text-slate-700">
                Issue Type
              </label>
              <select
                id="report-type"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value as CitizenReport['issueType'])}
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              >
                <option value="Overflowing Bin">Overflowing Bin</option>
                <option value="Illegal Dumping">Illegal Dumping</option>
                <option value="Missed Pickup">Missed Pickup</option>
                <option value="Damaged Sensor">Damaged Sensor</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="report-desc" className="block text-xs font-medium text-slate-700">
                Location Notes (Optional)
              </label>
              <textarea
                id="report-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Landmark or additional details for sanitation crew..."
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              />
            </div>

            {error && <p className="text-xs text-red-700 md:col-span-2">{error}</p>}

            <div className="flex justify-end gap-2 md:col-span-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-[#0f5c4d] px-4 py-2 text-xs font-medium text-white hover:bg-[#0b463b] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Save Report'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {visibleReports.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              No reports in this status category.
            </div>
          ) : (
            visibleReports.map((report) => (
              <div
                key={report.id}
                className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono">{report.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{report.issueType}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {report.locality} ({report.ward})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{report.createdAt}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{report.title}</h3>
                  <p className="text-xs text-slate-600">{report.description}</p>
                  <p className="text-xs text-slate-500">Reported by {report.reporterName}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label htmlFor={`status-${report.id}`} className="sr-only">
                    Status for {report.id}
                  </label>
                  <select
                    id={`status-${report.id}`}
                    value={report.status}
                    onChange={(e) => onUpdateStatus(report.id, e.target.value as ReportStatus)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20 cursor-pointer ${
                      report.status === 'Open'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : report.status === 'Dispatched'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-green-200 bg-green-50 text-green-800'
                    }`}
                  >
                    <option value="Open">Open</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
