import { useCallback, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { Layout } from './components/Layout';
import { ScannerPage } from './pages/ScannerPage';
import { HistoryPage } from './pages/HistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CreateQrPage } from './pages/CreateQrPage';
import {
  clearScanHistory,
  loadScanHistory,
  loadScanStats,
  removeScanFromHistory,
  saveScanToHistory,
  type ScanRecord,
  type ScanStats,
} from './utils/qrParser';

const GLOBAL_FILE_READER_ID = 'global-qr-file-scanner';

function AppRoutes() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<ScanRecord[]>(() => loadScanHistory());
  const [stats, setStats] = useState<ScanStats>(() => loadScanStats(loadScanHistory()));
  const [activeScan, setActiveScan] = useState<string | null>(null);
  const [isFileScanning, setIsFileScanning] = useState(false);
  const [fileScanError, setFileScanError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleScanSuccess = useCallback((decodedText: string) => {
    setActiveScan(decodedText);
    setFileScanError(null);
    const updated = saveScanToHistory(decodedText);
    setHistory(updated.history);
    setStats(updated.stats);
  }, []);

  const handleSelectHistoryItem = useCallback((text: string) => {
    setActiveScan(text);
  }, []);

  const handleRemoveScan = useCallback((id: string) => {
    const updated = removeScanFromHistory(id);
    setHistory(updated);
  }, []);

  const handleClearHistory = useCallback(() => {
    const cleared = clearScanHistory();
    setHistory(cleared.history);
    setStats(cleared.stats);
    setActiveScan(null);
  }, []);

  const handleTriggerImageScan = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsFileScanning(true);
    setFileScanError(null);

    try {
      const fileScanner = new Html5Qrcode(GLOBAL_FILE_READER_ID, { verbose: false });
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(100);
        }
      } catch {
        // Ignore unsupported vibration errors
      }
      handleScanSuccess(decodedText);
      navigate('/');
    } catch {
      setFileScanError(
        'No clear QR code found in this image. Please try a sharper QR photo.'
      );
      navigate('/');
    } finally {
      setIsFileScanning(false);
    }
  };

  return (
    <>
      <div id={GLOBAL_FILE_READER_ID} className="hidden" aria-hidden="true" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload QR code image"
      />

      <Routes>
        <Route
          element={
            <Layout
              onTriggerImageScan={handleTriggerImageScan}
              isFileScanning={isFileScanning}
            />
          }
        >
          <Route
            path="/"
            element={
              <ScannerPage
                activeScan={activeScan}
                history={history}
                onScanSuccess={handleScanSuccess}
                onSelectScan={handleSelectHistoryItem}
                onTriggerImageScan={handleTriggerImageScan}
                isFileScanning={isFileScanning}
                fileScanError={fileScanError}
              />
            }
          />
          <Route
            path="/history"
            element={
              <HistoryPage
                history={history}
                activeScan={activeScan}
                onSelectScan={handleSelectHistoryItem}
                onRemoveScan={handleRemoveScan}
                onClearHistory={handleClearHistory}
              />
            }
          />
          <Route path="/analytics" element={<AnalyticsPage stats={stats} />} />
          <Route path="/generate" element={<CreateQrPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
