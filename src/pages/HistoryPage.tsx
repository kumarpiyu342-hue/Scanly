import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { ScanHistory, type HistoryFilter } from '../components/ScanHistory';
import { ScanResultCard } from '../components/ScanResultCard';
import { parseQrPayload, type QrCategory, type ScanRecord } from '../utils/qrParser';

interface HistoryPageProps {
  history: ScanRecord[];
  activeScan: string | null;
  onSelectScan: (text: string) => void;
  onRemoveScan: (id: string) => void;
  onClearHistory: () => void;
}

const VALID_FILTERS: HistoryFilter[] = ['all', 'upi', 'link', 'wifi', 'contact', 'text'];

export function HistoryPage({
  history,
  activeScan,
  onSelectScan,
  onRemoveScan,
  onClearHistory,
}: HistoryPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramType = searchParams.get('type') as HistoryFilter | null;
  const initialFilter: HistoryFilter =
    paramType && VALID_FILTERS.includes(paramType) ? paramType : 'all';

  const [filter, setFilter] = useState<HistoryFilter>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (paramType && VALID_FILTERS.includes(paramType)) {
      setFilter(paramType);
    }
  }, [paramType]);

  const handleFilterChange = (next: HistoryFilter) => {
    setFilter(next);
    if (next === 'all') {
      searchParams.delete('type');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ type: next as QrCategory }, { replace: true });
    }
  };

  const searchedHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter((record) => {
      const parsed = parseQrPayload(record.text);
      return (
        record.text.toLowerCase().includes(q) ||
        parsed.title.toLowerCase().includes(q) ||
        parsed.label.toLowerCase().includes(q)
      );
    });
  }, [history, searchQuery]);

  const inspectedText =
    activeScan && history.some((h) => h.text === activeScan)
      ? activeScan
      : searchedHistory[0]?.text ?? null;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F5F7]">
            Scan History
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Search, filter by QR type, or select any saved scan to run quick actions.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search scans, UPI IDs, links..."
            aria-label="Search scan history"
            className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl bg-[#151820] border border-white/[0.08] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ScanHistory
            history={searchedHistory}
            activeScanText={inspectedText}
            filter={filter}
            onFilterChange={handleFilterChange}
            onSelectScan={onSelectScan}
            onRemoveScan={onRemoveScan}
            onClearHistory={() => {
              onClearHistory();
              setSearchQuery('');
              handleFilterChange('all');
            }}
          />
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <ScanResultCard scannedText={inspectedText} />
        </div>
      </div>
    </div>
  );
}
