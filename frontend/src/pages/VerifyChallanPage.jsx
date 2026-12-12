import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, fmtDateTime, fmtRs } from '../api';
import { Button } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { useAuth, homeForRole } from '../context/AuthContext';

const RESULT_CONFIG = {
  GENUINE_PAID: {
    title: 'GENUINE — PAID',
    subtitle: 'This challan is authentic and payment is verified in the university ledger.',
    box: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    badge: 'bg-emerald-600 text-white',
  },
  INVALID_CODE: {
    title: 'INVALID VERIFICATION CODE',
    subtitle: 'The verification code does not match this paid challan — possible fake receipt.',
    box: 'border-red-300 bg-red-50 text-red-950',
    badge: 'bg-red-600 text-white',
  },
  UNPAID: {
    title: 'UNPAID CHALLAN',
    subtitle: 'This challan exists in the system, but payment has not been received.',
    box: 'border-amber-300 bg-amber-50 text-amber-950',
    badge: 'bg-amber-600 text-white',
  },
  REJECTED: {
    title: 'REJECTED BY ADMINISTRATION',
    subtitle: 'This challan was marked rejected by the accounts administration.',
    box: 'border-red-300 bg-red-50 text-red-950',
    badge: 'bg-red-700 text-white',
  },
  NOT_FOUND: {
    title: 'CHALLAN NOT FOUND',
    subtitle: 'No challan with this number exists in university records.',
    box: 'border-slate-300 bg-slate-100 text-slate-900',
    badge: 'bg-slate-700 text-white',
  },
};

export default function VerifyChallanPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const [challanNumber, setChallanNumber] = useState(params.get('challan') || '');
  const [code, setCode] = useState(params.get('code') || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runVerify = async (num, verCode) => {
    const clean = String(num || '').trim();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await api(
        `/fees/verify/${encodeURIComponent(clean)}?code=${encodeURIComponent(String(verCode || '').trim())}`,
        { skipAuthRedirect: true }
      );
      setResult(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.get('challan')) {
      runVerify(params.get('challan'), params.get('code') || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cfg = result ? RESULT_CONFIG[result.result] || RESULT_CONFIG.NOT_FOUND : null;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-bold text-indigo-700">CITE UniPortal</span>
          <Link
            to={user ? homeForRole(user.role) : '/login'}
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            {user ? 'Back to Portal →' : 'Sign In →'}
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">Verify Fee Challan</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter a challan number and its 8-character verification code to confirm authenticity.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerify(challanNumber, code);
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700">Challan Number</label>
              <input
                type="text"
                required
                value={challanNumber}
                onChange={(e) => setChallanNumber(e.target.value)}
                placeholder="e.g. CH-2027S-00040"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Verification Code (8 characters)
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. T3VPD4EV"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <Button type="submit" loading={loading} className="w-full">
              Verify Challan
            </Button>
          </form>

          {result && cfg && (
            <div className={`mt-6 rounded-xl border-2 p-5 ${cfg.box}`}>
              <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold ${cfg.badge}`}>
                {result.result}
              </span>
              <h2 className="mt-2 text-lg font-bold">{cfg.title}</h2>
              <p className="mt-1 text-sm opacity-90">{cfg.subtitle}</p>
              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-black/10 pt-3 text-xs">
                <div>
                  <dt className="opacity-70">Challan Number</dt>
                  <dd className="font-mono font-semibold">{result.challanNumber}</dd>
                </div>
                {result.term && (
                  <div>
                    <dt className="opacity-70">Term</dt>
                    <dd className="font-semibold">{result.term}</dd>
                  </div>
                )}
                {result.amount != null && (
                  <div>
                    <dt className="opacity-70">Amount</dt>
                    <dd className="font-semibold">{fmtRs(result.amount)}</dd>
                  </div>
                )}
                {result.paidAt && (
                  <div>
                    <dt className="opacity-70">Paid At</dt>
                    <dd className="font-semibold">{fmtDateTime(result.paidAt)}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
