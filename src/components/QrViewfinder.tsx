import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  Flashlight,
  ImageUp,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface CameraDevice {
  id: string;
  label: string;
}

interface QrViewfinderProps {
  onScanSuccess: (decodedText: string) => void;
  onTriggerImageScan: () => void;
  isFileScanning: boolean;
  externalError: string | null;
}

const READER_ELEMENT_ID = 'qr-reader-viewport';

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1318.5, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 250);
  } catch {
    // Audio feedback is best-effort
  }
}

function triggerScanHaptics() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(100);
    }
  } catch {
    // Haptic feedback is best-effort on supported devices
  }
}

export function QrViewfinder({
  onScanSuccess,
  onTriggerImageScan,
  isFileScanning,
  externalError,
}: QrViewfinderProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const isMountedRef = useRef(true);

  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [activeCameraIdx, setActiveCameraIdx] = useState(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [scanFlash, setScanFlash] = useState(false);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const onScanSuccessRef = useRef(onScanSuccess);
  onScanSuccessRef.current = onScanSuccess;

  const handleDecodedText = useCallback((decodedText: string) => {
    const now = Date.now();
    // Prevent duplicate rapid-fire scans of the exact same QR within 2.5 seconds
    if (
      decodedText === lastScanRef.current.text &&
      now - lastScanRef.current.time < 2500
    ) {
      return;
    }

    lastScanRef.current = { text: decodedText, time: now };
    triggerScanHaptics();
    if (soundEnabledRef.current) {
      playScanBeep();
    }
    setScanFlash(true);
    setTimeout(() => {
      if (isMountedRef.current) setScanFlash(false);
    }, 320);

    onScanSuccessRef.current(decodedText);
  }, []);

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) {
      setIsScanning(false);
      setTorchSupported(false);
      setTorchOn(false);
      return;
    }

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      // Ignore cleanup errors if camera already stopped
    } finally {
      if (isMountedRef.current) {
        setIsScanning(false);
        setTorchSupported(false);
        setTorchOn(false);
      }
    }
  }, []);

  const startCamera = useCallback(
    async (preferredCameraId?: string) => {
      if (isStarting) return;
      setIsStarting(true);
      setErrorMessage(null);

      try {
        await stopCamera();

        if (!scannerRef.current) {
          scannerRef.current = new Html5Qrcode(READER_ELEMENT_ID, { verbose: false });
        }

        const scanner = scannerRef.current;
        const availableCameras = await Html5Qrcode.getCameras();

        if (!isMountedRef.current) return;

        if (!availableCameras || availableCameras.length === 0) {
          setErrorMessage(
            'No camera found. Use "Scan Image" below to upload a QR photo.'
          );
          setIsStarting(false);
          return;
        }

        setCameras(availableCameras);

        // Prefer back/environment camera by default on first launch
        let chosenIdx = activeCameraIdx;
        if (!preferredCameraId && availableCameras.length > 1) {
          const backIdx = availableCameras.findIndex((c) =>
            /back|rear|environment/i.test(c.label)
          );
          if (backIdx >= 0) {
            chosenIdx = backIdx;
            setActiveCameraIdx(backIdx);
          }
        } else if (preferredCameraId) {
          const idx = availableCameras.findIndex((c) => c.id === preferredCameraId);
          if (idx >= 0) chosenIdx = idx;
        }

        const cameraId = availableCameras[chosenIdx]?.id ?? availableCameras[0].id;

        await scanner.start(
          cameraId,
          {
            fps: 10,
            qrbox: { width: 230, height: 230 },
            aspectRatio: 1,
          },
          (decodedText) => {
            handleDecodedText(decodedText);
          },
          () => {
            // Frame without QR code — expected during live scanning
          }
        );

        if (!isMountedRef.current) {
          await scanner.stop().catch(() => {});
          return;
        }

        setIsScanning(true);

        try {
          const caps = scanner.getRunningTrackCameraCapabilities();
          const torchFeature = caps.torchFeature();
          setTorchSupported(Boolean(torchFeature && torchFeature.isSupported()));
        } catch {
          setTorchSupported(false);
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (/permission|denied|notallowed/i.test(msg)) {
          setErrorMessage(
            'Camera permission was denied. Allow camera access in browser settings or upload a QR image.'
          );
        } else {
          setErrorMessage(
            'Could not start camera. You can upload a QR screenshot or photo to scan.'
          );
        }
        setIsScanning(false);
      } finally {
        if (isMountedRef.current) {
          setIsStarting(false);
        }
      }
    },
    [activeCameraIdx, handleDecodedText, isStarting, stopCamera]
  );

  // Auto-start camera on mount; clean up stream on unmount
  useEffect(() => {
    isMountedRef.current = true;
    startCamera();

    return () => {
      isMountedRef.current = false;
      const scanner = scannerRef.current;
      if (scanner && scanner.isScanning) {
        scanner.stop().then(() => scanner.clear()).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwitchCamera = async () => {
    if (cameras.length < 2 || isStarting) return;
    const nextIdx = (activeCameraIdx + 1) % cameras.length;
    setActiveCameraIdx(nextIdx);
    await startCamera(cameras[nextIdx].id);
  };

  const handleToggleTorch = async () => {
    const scanner = scannerRef.current;
    if (!scanner || !scanner.isScanning) return;
    const nextState = !torchOn;

    try {
      const caps = scanner.getRunningTrackCameraCapabilities();
      const torchFeature = caps.torchFeature();
      if (torchFeature && torchFeature.isSupported()) {
        await torchFeature.apply(nextState);
        setTorchOn(nextState);
        setErrorMessage(null);
        return;
      }
    } catch {
      // Fall through to video constraints attempt
    }

    try {
      await scanner.applyVideoConstraints({
        advanced: [{ torch: nextState }],
      } as unknown as MediaTrackConstraints);
      setTorchOn(nextState);
      setErrorMessage(null);
    } catch {
      setTorchSupported(false);
      setTorchOn(false);
      setErrorMessage('Flashlight is not supported on this device camera.');
    }
  };

  const displayError = externalError || errorMessage;

  return (
    <section
      aria-label="QR Code Camera Viewfinder"
      className="bg-[#151820] border border-white/[0.08] rounded-3xl p-4 sm:p-5"
    >
      {/* Viewfinder Header Row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base sm:text-lg font-semibold text-[#F4F5F7] tracking-tight truncate">
            Scanner Viewfinder
          </h2>
          <span className="text-xs text-[#9CA3AF] whitespace-nowrap shrink-0">
            · {isScanning ? 'Camera Active' : isStarting ? 'Starting...' : 'Camera Paused'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          aria-label={soundEnabled ? 'Mute scan sound' : 'Enable scan sound'}
          title={soundEnabled ? 'Sound On' : 'Sound Off'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1C202B] border border-white/[0.08] text-[#9CA3AF] hover:text-[#F4F5F7] hover:border-white/[0.16] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Camera Viewport Box */}
      <div className="relative w-full aspect-square max-h-[380px] mx-auto rounded-2xl overflow-hidden bg-[#090B0E] border border-white/[0.08]">
        {/* html5-qrcode mounts video here */}
        <div id={READER_ELEMENT_ID} className="w-full h-full" />

        {/* Active Scanning Reticle Overlay */}
        {isScanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative w-56 h-56 sm:w-60 sm:h-60">
              {/* Four crisp corner brackets */}
              <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-emerald-400 rounded-tl-xl" />
              <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-emerald-400 rounded-tr-xl" />
              <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-emerald-400 rounded-bl-xl" />
              <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-emerald-400 rounded-br-xl" />

              {/* Subtle sweep line */}
              <div className="absolute inset-x-3 top-1/2 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent scan-sweep-line" />
            </div>
          </div>
        )}

        {/* Brief confirmation flash when a QR code is detected */}
        {scanFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-emerald-400/20 border-2 border-emerald-400 rounded-2xl transition-opacity duration-200"
          />
        )}

        {/* Idle / Error Overlay when camera is off */}
        {!isScanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#0C0E12]/90">
            <div className="w-12 h-12 rounded-2xl bg-[#1C202B] border border-white/[0.08] flex items-center justify-center mb-3 text-[#9CA3AF]">
              <CameraOff className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-[#F4F5F7] mb-1.5 max-w-xs">
              {isStarting ? 'Starting camera...' : 'Camera is off'}
            </p>
            <p className="text-xs text-[#9CA3AF] max-w-xs leading-relaxed mb-4">
              {displayError ||
                'Start the camera to scan a QR code or upload a QR image from your device.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => startCamera()}
                disabled={isStarting}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Camera className="w-4 h-4" />
                <span>Start Camera</span>
              </button>
              <button
                type="button"
                onClick={onTriggerImageScan}
                disabled={isFileScanning}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1C202B] hover:bg-[#242937] border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <ImageUp className="w-4 h-4" />
                <span>{isFileScanning ? 'Scanning...' : 'Scan Image'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inline error notice when camera IS running (e.g. failed image upload) */}
      {isScanning && displayError && (
        <p role="alert" className="mt-3 text-xs text-amber-300 text-center">
          {displayError}
        </p>
      )}

      {/* Ergonomic Thumb-Friendly Controls Row */}
      <div className="mt-4 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => (isScanning ? stopCamera() : startCamera())}
          disabled={isStarting}
          className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            isScanning
              ? 'bg-[#1C202B] hover:bg-[#242937] border border-white/[0.1] text-[#F4F5F7]'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          }`}
        >
          {isScanning ? (
            <>
              <CameraOff className="w-4 h-4" />
              <span>Stop Camera</span>
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              <span>Start Camera</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onTriggerImageScan}
          disabled={isFileScanning}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1C202B] hover:bg-[#242937] border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <ImageUp className="w-4 h-4" />
          <span>{isFileScanning ? 'Scanning...' : 'Scan Image'}</span>
        </button>

        {cameras.length > 1 && (
          <button
            type="button"
            onClick={handleSwitchCamera}
            disabled={isStarting}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1C202B] hover:bg-[#242937] border border-white/[0.1] text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Switch Lens</span>
          </button>
        )}

        {isScanning && (
          <button
            type="button"
            onClick={handleToggleTorch}
            aria-pressed={torchOn}
            title={
              torchSupported
                ? 'Toggle camera flashlight'
                : 'Try toggling camera flashlight'
            }
            className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              torchOn
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-[#1C202B] hover:bg-[#242937] border-white/[0.1] text-[#F4F5F7]'
            }`}
          >
            <Flashlight className="w-4 h-4" />
            <span>{torchOn ? 'Flashlight On' : 'Flashlight Off'}</span>
          </button>
        )}
      </div>
    </section>
  );
}
