export type QrCategory = 'upi' | 'link' | 'wifi' | 'contact' | 'text';

export interface UpiDetails {
  payeeAddress: string;
  payeeName?: string;
  amount?: string;
  currency: string;
  note?: string;
}

export interface WifiDetails {
  ssid: string;
  encryption: string;
  password?: string;
  hidden: boolean;
}

export interface ContactDetails {
  name?: string;
  phone?: string;
  email?: string;
  organization?: string;
  vcardText?: string;
}

export interface ParsedQr {
  raw: string;
  category: QrCategory;
  label: string;
  title: string;
  subtitle?: string;
  actionHref?: string;
  upi?: UpiDetails;
  wifi?: WifiDetails;
  contact?: ContactDetails;
}

export interface ScanRecord {
  id: string;
  text: string;
  scannedAt: number;
}

export interface ScanStats {
  totalScans: number;
  countsByCategory: Record<QrCategory, number>;
  dailyCounts: Record<string, number>;
}

export interface CategoryBreakdownItem {
  category: QrCategory;
  label: string;
  count: number;
  percent: number;
}

export interface ScanAnalyticsSummary {
  totalScans: number;
  todayScans: number;
  mostScanned: CategoryBreakdownItem | null;
  breakdown: CategoryBreakdownItem[];
}

export const CATEGORY_LABELS: Record<QrCategory, string> = {
  upi: 'UPI',
  link: 'Website',
  wifi: 'Wi-Fi',
  contact: 'Contact',
  text: 'Text',
};

const STORAGE_KEY = 'scans';
const STATS_STORAGE_KEY = 'scan_stats';
const MAX_HISTORY_ITEMS = 20;

function getLocalDateKey(timestamp = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function emptyCounts(): Record<QrCategory, number> {
  return {
    upi: 0,
    link: 0,
    wifi: 0,
    contact: 0,
    text: 0,
  };
}

function buildVCardString(contact: ContactDetails): string {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
  if (contact.name) lines.push(`FN:${contact.name}`);
  if (contact.organization) lines.push(`ORG:${contact.organization}`);
  if (contact.phone) lines.push(`TEL:${contact.phone}`);
  if (contact.email) lines.push(`EMAIL:${contact.email}`);
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function parseQrPayload(rawText: string): ParsedQr {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  if (lower.startsWith('upi://')) {
    const queryIndex = text.indexOf('?');
    const params = new URLSearchParams(queryIndex >= 0 ? text.slice(queryIndex + 1) : '');
    const pa = params.get('pa') || '';
    const pn = params.get('pn') || undefined;
    const am = params.get('am') || undefined;
    const cu = params.get('cu') || 'INR';
    const tn = params.get('tn') || undefined;

    return {
      raw: text,
      category: 'upi',
      label: CATEGORY_LABELS.upi,
      title: pn || pa || 'UPI Payment Request',
      subtitle: pa ? (pn ? pa : undefined) : undefined,
      actionHref: text,
      upi: {
        payeeAddress: pa,
        payeeName: pn,
        amount: am,
        currency: cu,
        note: tn,
      },
    };
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    let hostname = text;
    try {
      const parsed = new URL(text);
      hostname = parsed.hostname.replace(/^www\./, '');
      return {
        raw: text,
        category: 'link',
        label: CATEGORY_LABELS.link,
        title: hostname || text,
        subtitle: parsed.pathname !== '/' ? `${parsed.pathname}${parsed.search}` : undefined,
        actionHref: parsed.href,
      };
    } catch {
      return {
        raw: text,
        category: 'link',
        label: CATEGORY_LABELS.link,
        title: text,
        actionHref: text,
      };
    }
  }

  if (text.toUpperCase().startsWith('WIFI:')) {
    const body = text.slice(5);
    const getField = (key: string): string => {
      const match = body.match(new RegExp(`(?:^|;)${key}:((?:\\\\.|[^;])*)`, 'i'));
      return match ? match[1].replace(/\\([\\;,:"])/g, '$1') : '';
    };
    const ssid = getField('S') || 'Unknown Network';
    const encryption = getField('T') || 'Open';
    const password = getField('P') || undefined;
    const hidden = getField('H').toLowerCase() === 'true';

    return {
      raw: text,
      category: 'wifi',
      label: CATEGORY_LABELS.wifi,
      title: ssid,
      subtitle: `${encryption}${hidden ? ' · Hidden' : ''}`,
      wifi: {
        ssid,
        encryption,
        password,
        hidden,
      },
    };
  }

  // vCard format
  if (/^BEGIN:VCARD/i.test(text)) {
    const getLine = (prefix: string) => {
      const regex = new RegExp(`^${prefix}(?:;[^:]*)?:(.*)$`, 'im');
      const match = text.match(regex);
      return match ? match[1].trim() : undefined;
    };
    const fn = getLine('FN') || getLine('N')?.replace(/;/g, ' ').trim();
    const phone = getLine('TEL');
    const email = getLine('EMAIL');
    const org = getLine('ORG');

    return {
      raw: text,
      category: 'contact',
      label: CATEGORY_LABELS.contact,
      title: fn || org || phone || email || 'Contact Card',
      subtitle: org || phone || email,
      actionHref: phone ? `tel:${phone}` : email ? `mailto:${email}` : undefined,
      contact: {
        name: fn,
        phone,
        email,
        organization: org,
        vcardText: text,
      },
    };
  }

  // MeCard format
  if (/^MECARD:/i.test(text)) {
    const body = text.slice(7);
    const getMeField = (key: string) => {
      const match = body.match(new RegExp(`(?:^|;)${key}:([^;]*)`, 'i'));
      return match ? match[1].trim() : undefined;
    };
    const name = getMeField('N')?.replace(/,/g, ' ').trim();
    const phone = getMeField('TEL');
    const email = getMeField('EMAIL');
    const org = getMeField('ORG');
    const contact: ContactDetails = { name, phone, email, organization: org };
    contact.vcardText = buildVCardString(contact);

    return {
      raw: text,
      category: 'contact',
      label: CATEGORY_LABELS.contact,
      title: name || phone || email || 'Contact Card',
      subtitle: org || phone || email,
      actionHref: phone ? `tel:${phone}` : email ? `mailto:${email}` : undefined,
      contact,
    };
  }

  if (lower.startsWith('mailto:')) {
    const email = text.slice(7).split('?')[0];
    return {
      raw: text,
      category: 'contact',
      label: CATEGORY_LABELS.contact,
      title: email || text,
      actionHref: text,
      contact: {
        email,
      },
    };
  }

  if (lower.startsWith('tel:')) {
    const phone = text.slice(4);
    return {
      raw: text,
      category: 'contact',
      label: CATEGORY_LABELS.contact,
      title: phone || text,
      actionHref: text,
      contact: {
        phone,
      },
    };
  }

  return {
    raw: text,
    category: 'text',
    label: CATEGORY_LABELS.text,
    title: text.length > 72 ? `${text.slice(0, 72)}...` : text,
  };
}

export function loadScanHistory(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item, idx): ScanRecord | null => {
        if (typeof item === 'string' && item.trim()) {
          return {
            id: `legacy-${idx}-${item.slice(0, 8)}`,
            text: item,
            scannedAt: Date.now() - idx * 60000,
          };
        }
        if (item && typeof item === 'object' && typeof item.text === 'string') {
          return {
            id: typeof item.id === 'string' ? item.id : `scan-${idx}`,
            text: item.text,
            scannedAt: typeof item.scannedAt === 'number' ? item.scannedAt : Date.now(),
          };
        }
        return null;
      })
      .filter((item): item is ScanRecord => item !== null)
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function loadScanStats(fallbackHistory: ScanRecord[] = []): ScanStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const counts = { ...emptyCounts(), ...(parsed.countsByCategory || {}) };
        return {
          totalScans: typeof parsed.totalScans === 'number' ? parsed.totalScans : 0,
          countsByCategory: counts,
          dailyCounts:
            parsed.dailyCounts && typeof parsed.dailyCounts === 'object'
              ? parsed.dailyCounts
              : {},
        };
      }
    }
  } catch {
    // Fallback to deriving from history
  }

  const seeded: ScanStats = {
    totalScans: fallbackHistory.length,
    countsByCategory: emptyCounts(),
    dailyCounts: {},
  };

  for (const record of fallbackHistory) {
    const { category } = parseQrPayload(record.text);
    seeded.countsByCategory[category] += 1;
    const dateKey = getLocalDateKey(record.scannedAt);
    seeded.dailyCounts[dateKey] = (seeded.dailyCounts[dateKey] || 0) + 1;
  }

  return seeded;
}

function recordScanInStats(text: string, scannedAt: number): ScanStats {
  const existingHistory = loadScanHistory();
  const stats = loadScanStats(existingHistory);
  const { category } = parseQrPayload(text);
  const dateKey = getLocalDateKey(scannedAt);

  const updated: ScanStats = {
    totalScans: stats.totalScans + 1,
    countsByCategory: {
      ...stats.countsByCategory,
      [category]: (stats.countsByCategory[category] || 0) + 1,
    },
    dailyCounts: {
      ...stats.dailyCounts,
      [dateKey]: (stats.dailyCounts[dateKey] || 0) + 1,
    },
  };

  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }

  return updated;
}

export function saveScanToHistory(text: string): {
  history: ScanRecord[];
  stats: ScanStats;
} {
  const existing = loadScanHistory();
  const scannedAt = Date.now();
  const nextRecord: ScanRecord = {
    id: `${scannedAt}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    scannedAt,
  };

  const stats = recordScanInStats(text, scannedAt);
  const updatedHistory = [nextRecord, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return { history: updatedHistory, stats };
}

export function removeScanFromHistory(id: string): ScanRecord[] {
  const existing = loadScanHistory();
  const updated = existing.filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearScanHistory(): {
  history: ScanRecord[];
  stats: ScanStats;
} {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STATS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return {
    history: [],
    stats: {
      totalScans: 0,
      countsByCategory: emptyCounts(),
      dailyCounts: {},
    },
  };
}

export function computeScanAnalytics(stats: ScanStats): ScanAnalyticsSummary {
  const categories: QrCategory[] = ['upi', 'link', 'wifi', 'contact', 'text'];
  const total = stats.totalScans;
  const todayKey = getLocalDateKey();
  const todayScans = stats.dailyCounts[todayKey] || 0;

  const breakdown: CategoryBreakdownItem[] = categories
    .map((category) => {
      const count = stats.countsByCategory[category] || 0;
      const percent = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        category,
        label: CATEGORY_LABELS[category],
        count,
        percent,
      };
    })
    .sort((a, b) => b.count - a.count);

  const top = breakdown.find((item) => item.count > 0) || null;

  return {
    totalScans: total,
    todayScans,
    mostScanned: top,
    breakdown,
  };
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
