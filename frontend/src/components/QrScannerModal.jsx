import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, Upload, X, AlertCircle, QrCode } from 'lucide-react';

function parseQrPayload(rawText) {
  const raw = String(rawText || '').trim();
  if (!raw) return null;

  // 1. URL with ?challan=...&code=...
  try {
    const url = new URL(raw, window.location.origin);
    const ch = url.searchParams.get('challan') || url.searchParams.get('challanNumber');
    const code = url.searchParams.get('code') || url.searchParams.get('verificationCode') || '';
    if (ch) {
      return { challanNumber: ch.trim().toUpperCase(), code: code.trim().toUpperCase() };
    }
  } catch {
    // fall through
  }

  // 2. JSON object
  try {
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.challan || parsed.challanNumber)) {
      return {
        challanNumber: String(parsed.challan || parsed.challanNumber).trim().toUpperCase(),
        code: String(parsed.code || parsed.verificationCode || '').trim().toUpperCase(),
      };
    }
  } catch {
    // fall through
  }

  // 3. Delimited text e.g. "CH-2027S-00124|VHEQ7YJL" or challan regex
  const chMatch = raw.match(/CH-[A-Z0-9-]+/i);
  if (chMatch) {
    const rest = raw.replace(chMatch[0], '').replace(/[^A-Z0-9]/gi, '').trim();
    return {
      challanNumber: chMatch[0].toUpperCase(),
      code: rest.slice(0, 8).toUpperCase(),
    };
  }

  return null;
}

export default function QrScannerModal({ onClose, onDetected }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const handleDecoded = useCallback(
    (rawData) => {
      const parsed = parseQrPayload(rawData);
      if (!parsed || !parsed.challanNumber) {
        setErrorMsg('QR code detected, but it does not contain a valid UniAxis fee challan.');
        return false;
      }
      stopCamera();
      onDetected(parsed);
      return true;
    },
    [onDetected, stopCamera]
  );

  const startCamera = useCallback(async () => {
    setCameraError('');
    setErrorMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera access is not supported in this browser. Use "Upload QR Image" below.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          const w = video.videoWidth;
          const h = video.videoHeight;
          if (w > 0 && h > 0) {
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(video, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const code = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
            if (code && code.data) {
              if (handleDecoded(code.data)) return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraError(
        'Could not access camera (permission denied or no camera available). You can upload a QR image or screenshot below.'
      );
      stopCamera();
    }
  }, [handleDecoded, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        // Try native size, then scaled size (for high-res screenshots)
        for (const maxDim of [img.width, 900, 500]) {
          const scale = img.width > maxDim ? maxDim / img.width : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          canvas.width = w;
          canvas.height = h;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);
          const found = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
          if (found && found.data) {
            handleDecoded(found.data);
            return;
          }
        }
        setErrorMsg('No readable QR code was found in that image. Try a clearer QR image.');
      };
      img.onerror = () => setErrorMsg('Could not read that image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden text-[var(--text-primary)]">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-bold">Scan Challan QR Code</h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Point camera at a paid challan QR or upload a QR image
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Live Camera Viewport */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] flex items-center justify-center border border-[var(--border-subtle)]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            {cameraActive && (
              <div className="inset-0 absolute pointer-events-none flex items-center justify-center">
                <div className="w-48 h-48 rounded-2xl border-2 border-[#E3C49B] shadow-[0_0_0_9999px_rgba(0,0,0,0.38)]" />
              </div>
            )}
            {!cameraActive && (
              <div className="p-6 text-center text-white/80 space-y-2">
                <Camera className="w-8 h-8 mx-auto text-[#E3C49B]" />
                <p className="text-xs leading-relaxed">
                  {cameraError || 'Starting camera...'}
                </p>
                {cameraError && (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                  >
                    Retry Camera
                  </button>
                )}
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-200 flex items-start gap-2 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload QR Image / Screenshot Fallback */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
            <label className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>Upload / Scan QR Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
