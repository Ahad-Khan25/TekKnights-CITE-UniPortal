import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDate, fmtDateTime, fmtRs } from '../../api';
import { Badge, ChallanBadge, ErrorState, Skeleton } from '../../components/ui';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(async () => {
    const [fee, elig, regs, notifs] = await Promise.all([
      api('/fees/my-challan'),
      api('/registrations/eligibility'),
      api('/registrations/my'),
      api('/notifications/my'),
    ]);
    return {
      challan: fee.challan,
      elig,
      regs,
      notifications: notifs.notifications || [],
    };
  }, []);

  if (loading) return <Skeleton rows={5} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { challan, elig, regs, notifications } = data;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h1 className="text-xl font-bold text-slate-900">Welcome, {user.name}</h1>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <span>
            Roll: <strong className="text-slate-900">{user.rollNumber}</strong>
          </span>
          <span>
            Semester: <strong className="text-slate-900">{user.semester}</strong>
          </span>
          {user.program && (
            <span>
              Program: <strong className="text-slate-900">{user.program}</strong>
            </span>
          )}
          {user.feeDefaulter && <Badge color="red">Fee Defaulter</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Fee Challan ({challan.term})
            </span>
            <ChallanBadge status={challan.status} />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{fmtRs(challan.amount)}</div>
          <div className="mt-1 text-xs text-slate-500">
            {challan.challanNumber} · Due {fmtDate(challan.dueDate)}
          </div>
          <Link
            to="/student/fees"
            className="mt-3 inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            {challan.status === 'generated' ? 'Pay Challan Now →' : 'View Challan Details →'}
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Semester {elig.semester} Window
            </span>
            <Badge color={elig.window?.isOpen ? 'green' : 'red'}>
              {elig.window?.isOpen ? 'Open' : 'Closed'}
            </Badge>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            <div className="font-semibold text-slate-800">Assigned Staggered Slot:</div>
            {elig.slot ? (
              <div className="mt-0.5">
                {fmtDateTime(elig.slot.start)} — {fmtDateTime(elig.slot.end)}
              </div>
            ) : (
              <div>No slot assigned</div>
            )}
            <div className="mt-1 text-[11px] text-slate-500">
              Slot enforcement: {elig.enforceSlots ? 'Active' : 'Off (open access)'}
            </div>
          </div>
          <Link
            to="/student/register"
            className="mt-3 inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            Go to Course Registration →
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Registered Load
          </span>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {regs.totalCreditHours}{' '}
            <span className="text-sm font-normal text-slate-500">/ {regs.maxCreditHours} credit hours</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {regs.registered.length} registered · {regs.waitlisted.length} waitlisted
          </div>
          <Link
            to="/student/courses"
            className="mt-3 inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            Manage My Courses →
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Recent Notifications</h2>
        {notifications.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No notifications yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {notifications.slice(0, 8).map((n) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span className={n.isRead ? 'text-slate-600' : 'font-medium text-slate-900'}>
                  {n.message}
                </span>
                <span className="text-xs text-slate-400">{fmtDateTime(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
