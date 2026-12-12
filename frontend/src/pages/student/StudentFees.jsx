import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDate, fmtDateTime, fmtRs } from '../../api';
import { Button, ChallanBadge, ConfirmModal, ErrorState, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function StudentFees() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api('/fees/my-challan'), []);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paying, setPaying] = useState(false);

  if (loading) return <Skeleton rows={4} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { challan } = data;

  const handlePay = async () => {
    setPaying(true);
    try {
      const res = await api(`/fees/pay/${challan.id}`, { method: 'POST' });
      setConfirmOpen(false);
      if (res.alreadyPaid) {
        toast.info('This challan is already paid.');
      } else {
        toast.success('Payment verified! Verification code generated.');
      }
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Fee &amp; Challan</h1>
        <p className="text-sm text-slate-600">Current semester fee challan and payment verification</p>
      </div>

      {challan.status === 'rejected' && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          This challan was rejected by the administration. Please contact the accounts office.
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Challan Number</div>
            <div className="font-mono text-lg font-bold text-slate-900">{challan.challanNumber}</div>
          </div>
          <ChallanBadge status={challan.status} />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Term</dt>
            <dd className="font-semibold text-slate-900">{challan.term}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Amount Due</dt>
            <dd className="text-lg font-bold text-slate-900">{fmtRs(challan.amount)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Due Date</dt>
            <dd className="font-medium text-slate-800">{fmtDate(challan.dueDate)}</dd>
          </div>
          {challan.paidAt && (
            <div>
              <dt className="text-xs text-slate-500">Paid At</dt>
              <dd className="font-medium text-slate-800">{fmtDateTime(challan.paidAt)}</dd>
            </div>
          )}
        </dl>

        {challan.status === 'generated' && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <Button onClick={() => setConfirmOpen(true)} loading={paying}>
              Pay Fee Challan ({fmtRs(challan.amount)})
            </Button>
          </div>
        )}

        {challan.status === 'paid' && challan.verificationCode && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Verification Code
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tracking-wider text-emerald-950">
              {challan.verificationCode}
            </div>
            <p className="mt-1 text-xs text-emerald-800">
              Use this code to verify your challan on the public verification portal.
            </p>
            <Link
              to={`/verify-challan?challan=${encodeURIComponent(challan.challanNumber)}&code=${encodeURIComponent(challan.verificationCode)}`}
              className="mt-3 inline-block text-xs font-semibold text-emerald-900 underline hover:text-emerald-700"
            >
              Open in Verify Challan →
            </Link>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Simulated Payment"
        message={`Confirm simulated fee payment of ${fmtRs(challan.amount)} for challan ${challan.challanNumber}? (No real payment gateway or real money is charged.)`}
        confirmLabel="Confirm Simulated Payment"
        variant="success"
        loading={paying}
        onConfirm={handlePay}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
