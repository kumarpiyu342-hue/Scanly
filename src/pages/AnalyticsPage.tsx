import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { ScanAnalytics } from '../components/ScanAnalytics';
import { type QrCategory, type ScanStats } from '../utils/qrParser';

interface AnalyticsPageProps {
  stats: ScanStats;
}

export function AnalyticsPage({ stats }: AnalyticsPageProps) {
  const navigate = useNavigate();

  const last7Days = useMemo(() => {
    const days: Array<{ key: string; label: string; count: number }> = [];
    const now = new Date();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${year}-${month}-${day}`;
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      days.push({
        key,
        label,
        count: stats.dailyCounts[key] || 0,
      });
    }
    return days;
  }, [stats.dailyCounts]);

  const maxDayCount = Math.max(1, ...last7Days.map((d) => d.count));

  const handleFilterCategory = (category: QrCategory | 'all') => {
    if (category === 'all') {
      navigate('/history');
    } else {
      navigate(`/history?type=${category}`);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F5F7]">
          Local Scan Analytics
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1 max-w-2xl">
          Understand your scanning habits, most frequently scanned QR categories, and 7-day activity stored locally on your device.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <ScanAnalytics
            stats={stats}
            activeFilter="all"
            onFilterByCategory={handleFilterCategory}
          />
        </div>

        {/* 7-Day Daily Activity Chart */}
        <section
          aria-label="Last 7 Days Activity"
          className="lg:col-span-6 bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-emerald-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-semibold text-[#F4F5F7] tracking-tight">
                7-Day Scan Activity
              </h2>
            </div>
            <span className="text-xs text-[#9CA3AF] font-mono tabular-nums">
              Last 7 Days
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2.5 items-end h-48 pt-4 border-b border-white/[0.06] pb-3">
            {last7Days.map((day) => {
              const heightPct = day.count > 0 ? Math.max(12, Math.round((day.count / maxDayCount) * 100)) : 4;
              return (
                <div
                  key={day.key}
                  className="flex flex-col items-center justify-end h-full gap-2"
                >
                  <span className="text-[11px] font-mono tabular-nums text-[#9CA3AF]">
                    {day.count}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        day.count > 0 ? 'bg-emerald-500' : 'bg-[#1C202B]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      aria-label={`${day.label}: ${day.count} scans`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 gap-2.5 pt-2.5 text-center">
            {last7Days.map((day) => (
              <span key={day.key} className="text-xs text-[#9CA3AF]">
                {day.label}
              </span>
            ))}
          </div>

          <p className="text-xs text-[#9CA3AF] mt-5 leading-relaxed">
            Click any category in Scan Analytics to jump directly to matching records in Scan History.
          </p>
        </section>
      </div>
    </div>
  );
}
