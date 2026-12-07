import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  IndianRupee,
  Mail,
  Phone,
  QrCode,
  Search,
  UserRound,
  Wifi,
} from 'lucide-react';
import { parseQrPayload } from '../utils/qrParser';

interface ScanResultCardProps {
  scannedText: string | null;
}

export function ScanResultCard({ scannedText }: ScanResultCardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (value: string, key: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1600);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleSaveVCard = (vcardText: string, name?: string) => {
    const blob = new Blob([vcardText], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (name || 'contact').replace(/[^a-z0-9-_]+/gi, '_').toLowerCase();
    link.href = url;
    link.download = `${safeName}.vcf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!scannedText) {
    return (
      <section
        aria-label="Scan Result"
        className="bg-[#151820] border border-white/[0.08] rounded-3xl p-5 flex items-center gap-4"
      >
        <div className="w-11 h-11 rounded-2xl bg-[#1C202B] border border-white/[0.08] flex items-center justify-center text-[#9CA3AF] shrink-0">
          <QrCode className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#F4F5F7]">
            Scan Result
          </h3>
          <p className="text-xs text-[#9CA3AF] mt-0.5 leading-relaxed">
            Hold a QR code inside the viewfinder. UPI payments, websites, Wi-Fi, contacts, or text will appear here with quick actions.
          </p>
        </div>
      </section>
    );
  }

  const parsed = parseQrPayload(scannedText);

  const renderCategoryIcon = () => {
    switch (parsed.category) {
      case 'upi':
        return <IndianRupee className="w-5 h-5 text-emerald-400" />;
      case 'link':
        return <ExternalLink className="w-5 h-5 text-sky-400" />;
      case 'wifi':
        return <Wifi className="w-5 h-5 text-amber-300" />;
      case 'contact':
        return <UserRound className="w-5 h-5 text-indigo-300" />;
      default:
        return <QrCode className="w-5 h-5 text-[#9CA3AF]" />;
    }
  };

  return (
    <section
      aria-live="polite"
      aria-label="Scanned QR Result"
      className="bg-[#151820] border border-emerald-500/30 rounded-3xl p-5"
    >
      {/* Header metadata without pills */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#1C202B] border border-white/[0.08] flex items-center justify-center shrink-0">
            {renderCategoryIcon()}
          </div>
          <div className="min-w-0">
            <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
              <span>Scanned</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9CA3AF]">{parsed.label}</span>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-[#F4F5F7] truncate mt-0.5">
              {parsed.title}
            </h3>
          </div>
        </div>
      </div>

      {/* Structured details for UPI */}
      {parsed.upi && (
        <div className="mb-4 space-y-2 border-t border-white/[0.06] pt-3 text-sm">
          {parsed.upi.payeeAddress && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF] shrink-0">UPI ID</span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs sm:text-sm text-[#F4F5F7] truncate">
                  {parsed.upi.payeeAddress}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(parsed.upi!.payeeAddress, 'upi-id')}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-medium whitespace-nowrap shrink-0"
                >
                  {copiedKey === 'upi-id' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}
          {parsed.upi.amount && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF] shrink-0">Amount</span>
              <span className="font-mono tabular-nums text-base font-semibold text-emerald-400">
                {parsed.upi.currency === 'INR' ? '₹' : `${parsed.upi.currency} `}
                {parsed.upi.amount}
              </span>
            </div>
          )}
          {parsed.upi.note && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF] shrink-0">Note</span>
              <span className="text-xs text-[#F4F5F7] truncate">{parsed.upi.note}</span>
            </div>
          )}
        </div>
      )}

      {/* Structured details for Wi-Fi */}
      {parsed.wifi && (
        <div className="mb-4 space-y-2 border-t border-white/[0.06] pt-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#9CA3AF]">Security</span>
            <span className="text-xs text-[#F4F5F7]">{parsed.wifi.encryption}</span>
          </div>
          {parsed.wifi.password && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF]">Password</span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs text-[#F4F5F7] truncate">
                  {parsed.wifi.password}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(parsed.wifi!.password!, 'wifi-pass')}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-medium whitespace-nowrap shrink-0"
                >
                  {copiedKey === 'wifi-pass' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Structured details for Contact */}
      {parsed.contact && (
        <div className="mb-4 space-y-2 border-t border-white/[0.06] pt-3 text-sm">
          {parsed.contact.organization && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF] shrink-0">Organization</span>
              <span className="text-xs text-[#F4F5F7] truncate">{parsed.contact.organization}</span>
            </div>
          )}
          {parsed.contact.phone && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF] shrink-0">Phone</span>
              <span className="font-mono text-xs text-[#F4F5F7] truncate">{parsed.contact.phone}</span>
            </div>
          )}
          {parsed.contact.email && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9CA3AF] shrink-0">Email</span>
              <span className="font-mono text-xs text-[#F4F5F7] truncate">{parsed.contact.email}</span>
            </div>
          )}
        </div>
      )}

      {/* Raw Scanned Payload */}
      <div className="bg-[#0C0E12] border border-white/[0.06] rounded-2xl p-3 mb-4">
        <p className="font-mono text-xs text-[#D1D5DB] break-all leading-relaxed max-h-28 overflow-y-auto">
          {parsed.raw}
        </p>
      </div>

      {/* Custom Action Buttons per QR Type (>= 48px touch target) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {parsed.category === 'upi' && parsed.actionHref && (
          <a
            href={parsed.actionHref}
            className="flex-1 min-w-[160px] min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <IndianRupee className="w-4 h-4" />
            <span>Pay Now</span>
          </a>
        )}

        {parsed.category === 'link' && parsed.actionHref && (
          <a
            href={parsed.actionHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-[160px] min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open Link</span>
          </a>
        )}

        {parsed.category === 'wifi' && parsed.wifi?.password && (
          <button
            type="button"
            onClick={() => handleCopy(parsed.wifi!.password!, 'wifi-btn')}
            className="flex-1 min-w-[160px] min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {copiedKey === 'wifi-btn' ? (
              <>
                <Check className="w-4 h-4" />
                <span>Password Copied</span>
              </>
            ) : (
              <>
                <Wifi className="w-4 h-4" />
                <span>Copy Password</span>
              </>
            )}
          </button>
        )}

        {parsed.category === 'contact' && parsed.contact?.vcardText && (
          <button
            type="button"
            onClick={() =>
              handleSaveVCard(parsed.contact!.vcardText!, parsed.contact?.name)
            }
            className="flex-1 min-w-[160px] min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Download className="w-4 h-4" />
            <span>Save Contact</span>
          </button>
        )}

        {parsed.category === 'contact' && parsed.contact?.phone && (
          <a
            href={`tel:${parsed.contact.phone}`}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Phone className="w-4 h-4" />
            <span>Call</span>
          </a>
        )}

        {parsed.category === 'contact' && parsed.contact?.email && (
          <a
            href={`mailto:${parsed.contact.email}`}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#1C202B] hover:bg-[#242937] border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Mail className="w-4 h-4" />
            <span>Email</span>
          </a>
        )}

        {parsed.category === 'text' && (
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(parsed.raw)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#1C202B] hover:bg-[#242937] border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Search className="w-4 h-4" />
            <span>Search Web</span>
          </a>
        )}

        <button
          type="button"
          onClick={() => handleCopy(parsed.raw, 'raw')}
          className={`min-h-[48px] px-4 py-3 rounded-xl bg-[#1C202B] hover:bg-[#242937] active:scale-[0.98] border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            parsed.actionHref || parsed.wifi?.password || parsed.contact?.vcardText
              ? 'shrink-0'
              : 'flex-1 min-w-[180px]'
          }`}
        >
          {copiedKey === 'raw' ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy to Clipboard</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
