import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode } from 'lucide-react';

type GeneratorType = 'upi' | 'link' | 'wifi' | 'text';

export function CreateQrPage() {
  const [qrType, setQrType] = useState<GeneratorType>('upi');

  // UPI fields
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  // Website field
  const [url, setUrl] = useState('https://');

  // Wi-Fi fields
  const [ssid, setSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  // Plain Text field
  const [plainText, setPlainText] = useState('');

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const payload = useMemo(() => {
    if (qrType === 'upi') {
      const pa = upiId.trim();
      if (!pa) return '';
      const params = new URLSearchParams();
      params.set('pa', pa);
      if (payeeName.trim()) params.set('pn', payeeName.trim());
      if (amount.trim()) params.set('am', amount.trim());
      params.set('cu', 'INR');
      if (note.trim()) params.set('tn', note.trim());
      return `upi://pay?${params.toString()}`;
    }

    if (qrType === 'link') {
      const trimmed = url.trim();
      if (!trimmed || trimmed === 'https://' || trimmed === 'http://') return '';
      return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    }

    if (qrType === 'wifi') {
      const cleanSsid = ssid.trim();
      if (!cleanSsid) return '';
      const escapeWifi = (val: string) => val.replace(/([\\;,:"])/g, '\\$1');
      const passPart =
        wifiSecurity === 'nopass' ? '' : `P:${escapeWifi(wifiPassword)};`;
      return `WIFI:T:${wifiSecurity};S:${escapeWifi(cleanSsid)};${passPart};`;
    }

    return plainText.trim();
  }, [qrType, upiId, payeeName, amount, note, url, ssid, wifiPassword, wifiSecurity, plainText]);

  useEffect(() => {
    let cancelled = false;
    if (!payload) {
      setQrDataUrl(null);
      return;
    }

    QRCode.toDataURL(payload, {
      width: 560,
      margin: 2,
      color: {
        dark: '#0C0E12',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [payload]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `qr-${qrType}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPayload = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const typeTabs: Array<{ id: GeneratorType; label: string }> = [
    { id: 'upi', label: 'UPI' },
    { id: 'link', label: 'Website' },
    { id: 'wifi', label: 'Wi-Fi' },
    { id: 'text', label: 'Text' },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F5F7]">
          Create QR Code
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1 max-w-2xl">
          Generate custom QR codes for UPI payments, website links, Wi-Fi sharing, or plain text directly on your device.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <section className="lg:col-span-7 bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5">
          <div
            role="tablist"
            aria-label="QR Code Type"
            className="grid grid-cols-4 gap-1 p-1 bg-[#0C0E12] border border-white/[0.06] rounded-xl mb-5"
          >
            {typeTabs.map((tab) => {
              const isActive = qrType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setQrType(tab.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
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

          {qrType === 'upi' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="upi-id" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  UPI ID (required)
                </label>
                <input
                  id="upi-id"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@okaxis"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm font-mono text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="payee-name" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Payee Name
                  </label>
                  <input
                    id="payee-name"
                    type="text"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    placeholder="Store or person name"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="upi-amount" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Amount (INR)
                  </label>
                  <input
                    id="upi-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Optional"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm font-mono tabular-nums text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="upi-note" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Payment Note
                </label>
                <input
                  id="upi-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional reference"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          {qrType === 'link' && (
            <div>
              <label htmlFor="website-url" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Website URL
              </label>
              <input
                id="website-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm font-mono text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          {qrType === 'wifi' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="wifi-ssid" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Network Name (SSID)
                </label>
                <input
                  id="wifi-ssid"
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  placeholder="MyHomeWiFi"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wifi-security" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                    Security Type
                  </label>
                  <select
                    id="wifi-security"
                    value={wifiSecurity}
                    onChange={(e) => setWifiSecurity(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm text-[#F4F5F7] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None (Open)</option>
                  </select>
                </div>
                {wifiSecurity !== 'nopass' && (
                  <div>
                    <label htmlFor="wifi-password" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                      Password
                    </label>
                    <input
                      id="wifi-password"
                      type="text"
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      placeholder="Wi-Fi password"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm font-mono text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {qrType === 'text' && (
            <div>
              <label htmlFor="plain-text" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Text Content
              </label>
              <textarea
                id="plain-text"
                rows={4}
                value={plainText}
                onChange={(e) => setPlainText(e.target.value)}
                placeholder="Enter any message, code, or note..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.08] text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
        </section>

        {/* Live QR Preview Column */}
        <section className="lg:col-span-5 bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#F4F5F7]">Preview</h2>
            <span className="text-xs text-[#9CA3AF]">PNG Ready</span>
          </div>

          <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl bg-white p-3 flex items-center justify-center mb-5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Generated QR code"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center text-slate-500 px-4">
                <QrCode className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-medium">
                  Fill in the details to generate your QR code
                </p>
              </div>
            )}
          </div>

          <div className="w-full flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrDataUrl}
              className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>

            <button
              type="button"
              onClick={handleCopyPayload}
              disabled={!payload}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-[#1C202B] hover:bg-[#242937] disabled:opacity-40 border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Payload</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
