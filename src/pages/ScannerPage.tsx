import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, IndianRupee, QrCode, UserRound, Wifi } from 'lucide-react';
import { QrViewfinder } from '../components/QrViewfinder';
import { ScanResultCard } from '../components/ScanResultCard';
import {
  formatRelativeTime,
  parseQrPayload,
  type QrCategory,
  type ScanRecord,
} from '../utils/qrParser';

interface ScannerPageProps {
  activeScan: string | null;
  history: ScanRecord[];
  onScanSuccess: (decodedText: string) => void;
  onSelectScan: (text: string) => void;
  onTriggerImageScan: () => void;
  isFileScanning: boolean;
  fileScanError: string | null;
}

export function ScannerPage({
  activeScan,
  history,
  onScanSuccess,
  onSelectScan,
  onTriggerImageScan,
  isFileScanning,
  fileScanError,
}: ScannerPageProps) {
  const recentScans = history.slice(0, 4);

  const renderIcon = (category: QrCategory) => {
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

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F5F7] [text-wrap:balance]">
          Scan QR codes for UPI, websites, Wi-Fi, and contacts
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1.5 max-w-2xl">
          Point your camera with flashlight support or upload a QR image to detect type and run quick actions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <QrViewfinder
            onScanSuccess={onScanSuccess}
            onTriggerImageScan={onTriggerImageScan}
            isFileScanning={isFileScanning}
            externalError={fileScanError}
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <ScanResultCard scannedText={activeScan} />

          {/* Compact Recent Scans Preview */}
          <section
            aria-label="Recent Scans"
            className="bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-[#F4F5F7]">
                Recent Scans
              </h2>
              <Link
                to="/history"
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentScans.length === 0 ? (
              <p className="text-xs text-[#9CA3AF] py-3">
                No scans yet. Your recent scans will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {recentScans.map((record) => {
                  const parsed = parseQrPayload(record.text);
                  return (
                    <li key={record.id} className="py-1 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onSelectScan(record.text)}
                        className="w-full min-h-[52px] px-2.5 py-2 rounded-xl hover:bg-[#1C202B]/70 flex items-center gap-3 text-left transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#0C0E12] border border-white/[0.08] flex items-center justify-center shrink-0">
                          {renderIcon(parsed.category)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[#F4F5F7] truncate">
                            {parsed.title}
                          </p>
                          <p className="text-[11px] text-[#9CA3AF] flex items-center gap-1.5">
                            <span>{parsed.label}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTime(record.scannedAt)}
                            </span>
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
