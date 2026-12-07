import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, History, ImageUp, QrCode, ScanLine } from 'lucide-react';

interface LayoutProps {
  onTriggerImageScan: () => void;
  isFileScanning: boolean;
}

const NAV_ITEMS = [
  { to: '/', label: 'Scanner', icon: ScanLine, end: true },
  { to: '/history', label: 'History', icon: History, end: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/generate', label: 'Create QR', icon: QrCode, end: false },
];

export function Layout({ onTriggerImageScan, isFileScanning }: LayoutProps) {
  return (
    <div className="min-h-screen bg-[#0C0E12] text-[#F4F5F7] flex flex-col">
      {/* Compact Sticky Top App Bar (48px mobile, 56px desktop, 3 zones) */}
      <header className="sticky top-0 z-30 h-12 md:h-14 bg-[#0C0E12]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <NavLink
            to="/"
            end
            className="text-base md:text-lg font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0"
          >
            My QR Scanner
          </NavLink>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    isActive
                      ? 'text-[#F4F5F7] border-emerald-500'
                      : 'text-[#9CA3AF] border-transparent hover:text-[#F4F5F7]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={onTriggerImageScan}
            disabled={isFileScanning}
            className="min-h-[36px] md:min-h-[40px] px-3.5 md:px-4 py-1.5 md:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-60 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <ImageUp className="w-4 h-4" />
            <span>{isFileScanning ? 'Scanning...' : 'Scan Image'}</span>
          </button>
        </div>
      </header>

      {/* Main Page Content (extra bottom padding on mobile for fixed tab bar) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-20 md:py-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Tab Bar (56px, <=15% aggregate sticky height with 48px top bar) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0C0E12]/95 backdrop-blur-md border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-4 h-full">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                    isActive
                      ? 'text-emerald-400'
                      : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
