import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download } from 'lucide-react';

export default function ChallanQrBadge({ challanNumber, verificationCode }) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  const verifyUrl = useMemo(() => {
    if (!challanNumber || !verificationCode) return '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/verify-challan?challan=${encodeURIComponent(
      challanNumber
    )}&code=${encodeURIComponent(verificationCode)}`;
  }, [challanNumber, verificationCode]);

  useEffect(() => {
    let active = true;
    if (!verifyUrl) {
      setQrDataUrl('');
      return undefined;
    }
    QRCode.toDataURL(verifyUrl, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#221E29',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  if (!challanNumber || !verificationCode) return null;

  return (
    <div className="mt-6 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center gap-5">
      <div className="p-3 rounded-2xl bg-white border border-[#DAD0C6] shadow-xs shrink-0">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`Verification QR code for ${challanNumber}`}
            className="w-36 h-36 sm:w-40 sm:h-40 block"
          />
        ) : (
          <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-xl bg-slate-100 animate-pulse" />
        )}
      </div>

      <div className="space-y-2 text-center sm:text-left flex-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
          <QrCode className="w-3.5 h-3.5" />
          <span>Instant QR Verification</span>
        </div>
        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
          Scan to Auto-Verify Paid Fee Challan
        </h3>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-lg">
          Scan this QR code with any smartphone camera or via the{' '}
          <strong>Scan QR Code</strong> tool on the public Verify Challan page. It opens the verification portal with challan{' '}
          <span className="font-mono font-bold">{challanNumber}</span> and your cryptographic receipt code pre-loaded.
        </p>
        {qrDataUrl && (
          <div className="no-print pt-1">
            <a
              href={qrDataUrl}
              download={`${challanNumber}_Verify_QR.png`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-indigo-400 text-xs font-bold text-[var(--text-primary)] transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Download QR Image</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
