import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  History,
  IndianRupee,
  QrCode,
  Trash2,
  UserRound,
  Wifi,
  X,
} from 'lucide-react';
import {
  formatRelativeTime,
  parseQrPayload,
  type QrCategory,
  type ScanRecord,
} from '../utils/qrParser';

export type HistoryFilter = 'all' | QrCategory;

interface ScanHistoryProps {
  history: ScanRecord[];
  activeScanText: string | null;
  filter: HistoryFilter;
  onFilterChange: (filter: HistoryFilter) => void;
  onSelectScan: (text: string) => void;
  onRemoveScan: (id: string) => void;
  onClearHistory: () => void;
}

export function ScanHistory({
  history,
  activeScanText,
  filter,
  onFilterChange,
  onSelectScan,
  onRemoveScan,
  onClearHistory,
}: ScanHistoryProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const parsedEntries = useMemo(
    () =>
      history.map((record) => ({
        record,
        parsed: parseQrPayload(record.text),
      })),
    [history]
  );

  const filteredEntries = useMemo(() => {
    if (filter === 'all') return parsedEntries;
    return parsedEntries.filter((e) => e.parsed.category === filter);
  }, [filter, parsedEntries]);

  const handleCopyItem = async (
    e: React.MouseEvent,
    id: string,
    text: string
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1400);
    } catch {
      // Ignore clipboard failure
    }
  };

  const renderCategoryIcon = (category: QrCategory) => {
    switch (category) {
      case 'upi':
        return <IndianRupee className="w-4 h-4 text-emerald-400" />;
      case 'link':
        return <ExternalLink className="w-4 h-4 text-sky-400" />;
      case 'wifi':
        return <Wifi className="w-4 h-4 text-amber-300" />;
      case 'contact':
        return <UserRound className="w-4 h-4 text-indigo-300" />;
      default:
        return <QrCode className="w-4 h-4 text-[#9CA3AF]" />;
    }
  };

  const tabs: Array<{ id: HistoryFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'upi', label: 'UPI' },
    { id: 'link', label: 'Website' },
    { id: 'wifi', label: 'Wi-Fi' },
    { id: 'contact', label: 'Contact' },
    { id: 'text', label: 'Text' },
  ];

  return (
    <section
      id="history"
      aria-label="Scan History"
      className="bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="text-base sm:text-lg font-semibold text-[#F4F5F7] tracking-tight">
            History
          </h2>
          <span className="text-xs text-[#9CA3AF] font-mono tabular-nums whitespace-nowrap">
            {history.length}/20
          </span>
        </div>

        {history.length > 0 && (
          <div className="shrink-0">
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1C202B] hover:bg-[#242937] text-[#D1D5DB] text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter Tabs across all 5 QR types */}
      <div
        role="tablist"
        aria-label="Filter scan history"
        className="flex items-center gap-1 p-1 bg-[#0C0E12] border border-white/[0.06] rounded-xl mb-4 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const isActive = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onFilterChange(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive
                  ? 'bg-[#1C202B] text-[#F4F5F7]'
                  : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* History List or Empty State */}
      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-12 px-4">
          <div className="w-11 h-11 rounded-2xl bg-[#1C202B] border border-white/[0.08] flex items-center justify-center text-[#9CA3AF] mb-3">
            <History className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-[#F4F5F7]">
            No saved scans yet
          </p>
          <p className="text-xs text-[#9CA3AF] mt-1 max-w-[240px] leading-relaxed">
            Your last 20 QR scans are saved locally on this device.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#9CA3AF]">
          No scans found in this category.
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.06] max-h-[460px] overflow-y-auto pr-1">
          {filteredEntries.map(({ record, parsed }) => {
            const isSelected = activeScanText === record.text;
            return (
              <li key={record.id} className="py-1 first:pt-0 last:pb-0">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectScan(record.text)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectScan(record.text);
                    }
                  }}
                  className={`w-full min-h-[60px] px-3 py-2.5 rounded-2xl flex items-center gap-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isSelected
                      ? 'bg-[#1C202B] border border-emerald-500/30'
                      : 'hover:bg-[#1C202B]/60 border border-transparent'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-[#0C0E12] border border-white/[0.08] flex items-center justify-center shrink-0">
                    {renderCategoryIcon(parsed.category)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                      <span>{parsed.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(record.scannedAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#F4F5F7] truncate mt-0.5">
                      {parsed.title}
                    </p>
                    <p className="font-mono text-[11px] text-[#9CA3AF] truncate">
                      {record.text}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleCopyItem(e, record.id, record.text)}
                      aria-label="Copy scanned text"
                      title="Copy"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#0C0E12]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      {copiedId === record.id ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveScan(record.id);
                      }}
                      aria-label="Remove from history"
                      title="Delete"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9CA3AF] hover:text-red-300 hover:bg-red-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
