import {useState, type FormEvent} from 'react';
import type {WasteClassificationResult} from '../types.ts';

interface ClassifierViewProps {
  onClassify: (item: string) => Promise<WasteClassificationResult>;
}

const SAMPLE_ITEMS = [
  'Banana peels and leftover rice',
  'Crushed plastic water bottle',
  'Old laptop charger and USB cable',
  'Expired medicine strips and paint tin',
  'Corrugated cardboard delivery box',
  'Coconut shells and garden leaves',
];

export function ClassifierView({onClassify}: ClassifierViewProps) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<WasteClassificationResult | null>(null);
  const [history, setHistory] = useState<WasteClassificationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runClassification(itemText: string) {
    const trimmed = itemText.trim();
    if (!trimmed) {
      setError('Enter a waste item description to classify.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await onClassify(trimmed);
      setResult(data);
      setHistory((prev) => [data, ...prev.slice(0, 5)]);
    } catch {
      setError('Could not classify the item. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runClassification(input);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">Waste Stream Classifier</h2>
          <p className="mt-1 text-xs text-slate-500">
            Prototype rule-based classifier mapping household and market items to municipal segregation streams.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label htmlFor="waste-item-input" className="block text-xs font-medium text-slate-700">
                Item Description
              </label>
              <input
                id="waste-item-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g., empty milk packet, used AA battery, vegetable peels..."
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f5c4d] focus:outline-none focus:ring-2 focus:ring-[#0f5c4d]/20"
              />
            </div>

            {error && <p className="text-xs text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-[#0f5c4d] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0b463b] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Classifying...' : 'Classify Waste Item'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-xs font-medium text-slate-500">Quick sample items</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {SAMPLE_ITEMS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setInput(sample);
                    runClassification(sample);
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">Classification Output</h2>

          {!result ? (
            <div className="flex min-h-[220px] items-center justify-center text-sm text-slate-500">
              Submit an item description or select a sample to see its waste stream and disposal guidance.
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              <div>
                <p className="text-xs text-slate-500">Predicted stream for &ldquo;{result.input}&rdquo;</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">{result.category} Waste</p>
                <p className="mt-0.5 text-xs font-medium text-[#0f5c4d]">{result.binColor}</p>
              </div>

              <dl className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                <div className="py-2.5">
                  <dt className="text-xs font-medium text-slate-500">Recommended handling</dt>
                  <dd className="mt-0.5 text-slate-800">{result.disposalMethod}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs font-medium text-slate-500">Hubballi drop / processing facility</dt>
                  <dd className="mt-0.5 text-slate-800">{result.facilityHint}</dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-medium text-slate-500">Category confidence distribution</p>
                {result.confidenceScores.map((c) => (
                  <div key={c.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">{c.category}</span>
                      <span className="font-mono text-slate-600 tabular-nums">{c.score}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full ${
                          c.category === result.category ? 'bg-[#0f5c4d]' : 'bg-slate-300'
                        }`}
                        style={{width: `${c.score}%`}}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {history.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Recent Classifications</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {history.map((item, idx) => (
              <div key={`${item.input}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span className="font-medium text-slate-900">{item.input}</span>
                <span className="text-xs text-slate-600">
                  {item.category} Waste · {item.confidenceScores[0]?.score ?? 0}% confidence · {item.binColor}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
