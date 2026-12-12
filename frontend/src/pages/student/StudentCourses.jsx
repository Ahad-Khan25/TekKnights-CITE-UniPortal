import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDateTime } from '../../api';
import { Badge, Button, ConfirmModal, ErrorState, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function StudentCourses() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api('/registrations/my'), []);
  const [dropTarget, setDropTarget] = useState(null);
  const [dropping, setDropping] = useState(false);

  if (loading) return <Skeleton rows={5} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const handleDrop = async () => {
    if (!dropTarget) return;
    setDropping(true);
    try {
      const res = await api(`/registrations/${dropTarget.id}`, { method: 'DELETE' });
      toast.success(res.message || 'Course dropped.');
      setDropTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDropping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Courses</h1>
          <p className="text-sm text-slate-600">
            Total Registered Credit Hours:{' '}
            <strong className="text-slate-900">{data.totalCreditHours}</strong> / {data.maxCreditHours}
          </p>
        </div>
        <Link
          to="/student/register"
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          + Add Courses
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Registered Courses</h2>
        {data.registered.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">You have no registered courses this term.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Credit Hours</th>
                  <th className="py-2 pr-4">Registered At</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.registered.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-indigo-700">{r.code}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{r.title}</td>
                    <td className="py-2.5 pr-4">{r.creditHours}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">{fmtDateTime(r.createdAt)}</td>
                    <td className="py-2.5 text-right">
                      <Button variant="danger" onClick={() => setDropTarget(r)}>
                        Drop
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Waitlisted Courses</h2>
        {data.waitlisted.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">You are not on any waitlists.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Position</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.waitlisted.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-indigo-700">{r.code}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{r.title}</td>
                    <td className="py-2.5 pr-4">
                      <Badge color="amber">#{r.waitlistPosition}</Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <Button variant="secondary" onClick={() => setDropTarget(r)}>
                        Leave Waitlist
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!dropTarget}
        title={dropTarget?.status === 'waitlisted' ? 'Leave Waitlist' : 'Drop Course'}
        message={
          dropTarget
            ? `Are you sure you want to drop ${dropTarget.code} (${dropTarget.title})?`
            : ''
        }
        confirmLabel="Confirm Drop"
        variant="danger"
        loading={dropping}
        onConfirm={handleDrop}
        onClose={() => setDropTarget(null)}
      />
    </div>
  );
}
