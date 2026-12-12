import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trash2, Hourglass, Plus, X, AlertTriangle } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function MyCourses() {
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dropTarget, setDropTarget] = useState(null);
  const [dropping, setDropping] = useState(false);

  const loadMyCourses = async () => {
    setLoading(true);
    try {
      const [regRes, eligRes] = await Promise.all([
        api.get('/api/registrations/my'),
        api.get('/api/registrations/eligibility'),
      ]);
      setData({
        ...regRes,
        window: eligRes.window,
      });
    } catch (err) {
      toast.error(err.message || 'Unable to load courses', { onRetry: loadMyCourses });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmDrop = async () => {
    if (!dropTarget || dropping) return;
    setDropping(true);
    try {
      const res = await api.delete(`/api/registrations/${dropTarget.id}`);
      setDropTarget(null);
      if (res.promotedWaitlistedStudent) {
        toast.success(
          `Dropped ${dropTarget.code}. The first eligible waitlisted student was automatically promoted and notified!`
        );
      } else {
        toast.success(
          res.message ||
            `${dropTarget.status === 'waitlisted' ? 'Left waitlist for' : 'Dropped'} ${dropTarget.code}.`
        );
      }
      await loadMyCourses();
    } catch (err) {
      toast.error(err.message || 'Could not drop course');
    } finally {
      setDropping(false);
    }
  };

  if (loading || !data) {
    return <div className="h-72 rounded-2xl bg-[var(--bg-subtle)] animate-pulse" />;
  }

  const registeredList = data.registered || [];
  const waitlistedList = data.waitlisted || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">My Courses</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Review your active course load, total credit hours, and waitlist queue status.
          </p>
        </div>

        <Link
          to="/student/register"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold self-start transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Register Courses</span>
        </Link>
      </div>

      {/* 3 Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="portal-card p-5">
          <span className="text-xs text-[var(--text-secondary)] font-medium block">
            Registered Courses
          </span>
          <strong className="text-2xl font-bold font-mono-num mt-1 block">
            {registeredList.length}
          </strong>
          <span className="text-xs text-[var(--text-muted)]">Active this semester</span>
        </div>

        <div className="portal-card p-5">
          <span className="text-xs text-[var(--text-secondary)] font-medium block">
            Total Credit Hours
          </span>
          <strong className="text-2xl font-bold font-mono-num mt-1 block">
            {data.totalCreditHours}{' '}
            <span className="text-sm font-normal text-[var(--text-secondary)]">
              / {data.maxCreditHours}
            </span>
          </strong>
          <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-2">
            <div
              className="h-full bg-indigo-600 rounded-full"
              style={{
                width: `${Math.min(100, (data.totalCreditHours / data.maxCreditHours) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="portal-card p-5">
          <span className="text-xs text-[var(--text-secondary)] font-medium block">
            Waitlisted Courses
          </span>
          <strong className="text-2xl font-bold font-mono-num mt-1 block">
            {waitlistedList.length}
          </strong>
          <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
            FIFO auto-promotion enabled
          </span>
        </div>
      </div>

      {/* Registered Courses Table */}
      <div className="portal-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold">Registered Courses</h2>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            Window: {data.window?.isOpen ? 'Open for Add/Drop' : 'Closed'}
          </span>
        </div>

        {registeredList.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--text-secondary)]">
            You have no registered courses for this semester.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3 px-5">Course Code</th>
                  <th className="py-3 px-5">Course Title</th>
                  <th className="py-3 px-5">Department</th>
                  <th className="py-3 px-5">Credits</th>
                  <th className="py-3 px-5">Class Capacity</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {registeredList.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-subtle)]/30">
                    <td className="py-3.5 px-5 font-mono-num font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="py-3.5 px-5 font-semibold min-w-[160px]">{c.title}</td>
                    <td className="py-3.5 px-5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {c.department || 'Computing'}
                    </td>
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold whitespace-nowrap">
                      {c.creditHours}.0 Cr
                    </td>
                    <td className="py-3.5 px-5 font-mono-num text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {c.enrolledCount != null && c.totalSeats != null
                        ? `${c.enrolledCount} / ${c.totalSeats} seats`
                        : '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDropTarget(c)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Drop</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Waitlist Queue Section */}
      {waitlistedList.length > 0 && (
        <div className="portal-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Hourglass className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold">Waitlisted Courses</h2>
          </div>
          <div className="space-y-2.5">
            {waitlistedList.map((w) => (
              <div
                key={w.id}
                className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {w.code}
                    </span>
                    <strong className="text-sm">{w.title}</strong>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono-num">
                      #{w.waitlistPosition} in Queue
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {w.creditHours} Credit Hours · Auto-enrolls if a seat opens and total credits stay ≤ 18
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDropTarget(w)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:border-red-400 text-xs font-semibold text-red-600 dark:text-red-400 cursor-pointer self-start sm:self-auto"
                >
                  Leave Waitlist
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drop Confirmation Modal */}
      {dropTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="portal-card max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-lg font-bold">
                  {dropTarget.status === 'waitlisted' ? 'Leave Waitlist?' : 'Drop Course?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={dropping}
                onClick={() => setDropTarget(null)}
                className="p-1 text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[var(--text-secondary)] mb-5">
              Are you sure you want to drop{' '}
              <strong className="text-[var(--text-primary)]">
                {dropTarget.code} — {dropTarget.title}
              </strong>{' '}
              ({dropTarget.creditHours} Cr)? If another eligible student is waitlisted, your seat will immediately transfer to them.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={dropping}
                onClick={() => setDropTarget(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dropping}
                onClick={confirmDrop}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {dropping ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Dropping...</span>
                  </>
                ) : (
                  <span>Confirm Drop</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
