import React, { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDate, fmtDateTime, fmtRs } from '../../api';
import { Button, ChallanBadge, ConfirmModal, ErrorState, Pagination, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AdminChallans() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useFetch(
    () =>
      api(
        `/admin/challans?status=${encodeURIComponent(status)}&search=${encodeURIComponent(search)}&page=${page}&limit=15`
      ),
    [status, search, page]
  );

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejecting, setRejecting] = useState(false);

  const handleReject = async () => {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await api(`/admin/challans/${rejectTarget.id}/reject`, { method: 'PATCH' });
      toast.success(`Challan ${rejectTarget.challanNumber} marked as rejected.`);
      setRejectTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRejecting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Challan Management</h1>
        <p className="text-sm text-slate-600">Inspect fee challans, filter by status and reject fraudulent receipts</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { val: '', label: 'All' },
              { val: 'paid', label: 'Paid' },
              { val: 'generated', label: 'Unpaid' },
              { val: 'rejected', label: 'Rejected' },
            ].map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => {
                  setPage(1);
                  setStatus(tab.val);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  status === tab.val
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearch(searchInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Challan #, roll #, or name…"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </form>
        </div>

        {loading ? (
          <Skeleton rows={6} />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Challan #</th>
                    <th className="py-2 pr-4">Student</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Due Date</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Paid At</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((ch) => (
                    <tr key={ch.id}>
                      <td className="py-2.5 pr-4 font-mono font-semibold text-slate-900">
                        {ch.challanNumber}
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="font-medium text-slate-900">{ch.name}</div>
                        <div className="font-mono text-xs text-slate-500">{ch.rollNumber}</div>
                      </td>
                      <td className="py-2.5 pr-4 font-medium">{fmtRs(ch.amount)}</td>
                      <td className="py-2.5 pr-4 text-xs">{fmtDate(ch.dueDate)}</td>
                      <td className="py-2.5 pr-4">
                        <ChallanBadge status={ch.status} />
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-500">
                        {ch.paidAt ? fmtDateTime(ch.paidAt) : '—'}
                      </td>
                      <td className="py-2.5 text-right">
                        {ch.status !== 'rejected' && (
                          <Button variant="danger" onClick={() => setRejectTarget(ch)}>
                            Reject
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
          </>
        )}
      </div>

      <ConfirmModal
        open={!!rejectTarget}
        title="Reject Challan?"
        message={
          rejectTarget
            ? `Mark challan ${rejectTarget.challanNumber} (${rejectTarget.rollNumber} — ${rejectTarget.name}) as REJECTED? The student will be blocked from registering and verification will return REJECTED.`
            : ''
        }
        confirmLabel="Reject Challan"
        variant="danger"
        loading={rejecting}
        onConfirm={handleReject}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
