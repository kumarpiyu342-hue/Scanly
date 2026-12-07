import { BarChart3 } from 'lucide-react';
import {
  computeScanAnalytics,
  type QrCategory,
  type ScanStats,
} from '../utils/qrParser';

interface ScanAnalyticsProps {
  stats: ScanStats;
  activeFilter: QrCategory | 'all';
  onFilterByCategory: (category: QrCategory | 'all') => void;
}

const BAR_COLORS: Record<QrCategory, string> = {
  upi: 'bg-emerald-500',
  link: 'bg-sky-400',
  wifi: 'bg-amber-400',
  contact: 'bg-indigo-400',
  text: 'bg-zinc-400',
};

export function ScanAnalytics({
  stats,
  activeFilter,
  onFilterByCategory,
}: ScanAnalyticsProps) {
  const summary = computeScanAnalytics(stats);

  return (
    <section
      id="analytics"
      aria-label="Local Scan Analytics"
      className="bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
          <h2 className="text-base sm:text-lg font-semibold text-[#F4F5F7] tracking-tight truncate">
            Scan Analytics
          </h2>
        </div>
        <span className="text-xs text-[#9CA3AF] whitespace-nowrap shrink-0">
          Local Device Data
        </span>
      </div>

      {/* 3-Column Summary Metrics */}
      <div className="grid grid-cols-3 gap-2.5 pb-4 mb-4 border-b border-white/[0.06]">
        <div className="bg-[#0C0E12] border border-white/[0.06] rounded-2xl p-3">
          <p className="text-[11px] text-[#9CA3AF]">Total Scans</p>
          <p className="text-xl font-bold font-mono tabular-nums text-[#F4F5F7] mt-0.5">
            {summary.totalScans}
          </p>
        </div>

        <div className="bg-[#0C0E12] border border-white/[0.06] rounded-2xl p-3">
          <p className="text-[11px] text-[#9CA3AF]">Today</p>
          <p className="text-xl font-bold font-mono tabular-nums text-[#F4F5F7] mt-0.5">
            {summary.todayScans}
          </p>
        </div>

        <div className="bg-[#0C0E12] border border-white/[0.06] rounded-2xl p-3 min-w-0">
          <p className="text-[11px] text-[#9CA3AF]">Most Scanned</p>
          <p className="text-sm sm:text-base font-semibold text-emerald-400 truncate mt-1">
            {summary.mostScanned ? summary.mostScanned.label : '—'}
          </p>
        </div>
      </div>

      {/* QR Type Breakdown Bars */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#9CA3AF] mb-1">
          <span>QR Type Breakdown</span>
          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onFilterByCategory('all')}
              className="text-emerald-400 hover:text-emerald-300 font-medium"
            >
              Show All
            </button>
          )}
        </div>

        {summary.breakdown.map((item) => {
          const isActive = activeFilter === item.category;
          return (
            <button
              key={item.category}
              type="button"
              onClick={() =>
                onFilterByCategory(isActive ? 'all' : item.category)
              }
              className={`w-full text-left rounded-xl px-2.5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive
                  ? 'bg-[#1C202B] border border-emerald-500/30'
                  : 'hover:bg-[#1C202B]/50 border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-[#F4F5F7]">{item.label}</span>
                <span className="font-mono tabular-nums text-[#9CA3AF]">
                  {item.count} · {item.percent}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#0C0E12] overflow-hidden">
                <div
                  className={`h-full rounded-full ${BAR_COLORS[item.category]} transition-all duration-300`}
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
