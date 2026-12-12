import React, { useState, useEffect } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api, downloadCsv, fmtDateTime } from '../../api';
import { Badge, Button, ErrorState, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AdminRegistration() {
  const toast = useToast();
  const winFetch = useFetch(() => api('/admin/windows'), []);
  const coursesFetch = useFetch(() => api('/admin/courses?limit=50'), []);

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [togglingSem, setTogglingSem] = useState(null);
  const [togglingSlots, setTogglingSlots] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!selectedCourseId && coursesFetch.data?.items?.length) {
      setSelectedCourseId(String(coursesFetch.data.items[0].id));
    }
  }, [coursesFetch.data, selectedCourseId]);

  const regsFetch = useFetch(
    () => (selectedCourseId ? api(`/admin/courses/${selectedCourseId}/registrations`) : Promise.resolve(null)),
    [selectedCourseId]
  );

  if (winFetch.loading || coursesFetch.loading) return <Skeleton rows={6} />;
  if (winFetch.error) return <ErrorState error={winFetch.error} onRetry={winFetch.reload} />;
  if (coursesFetch.error) return <ErrorState error={coursesFetch.error} onRetry={coursesFetch.reload} />;

  const toggleWindow = async (w) => {
    setTogglingSem(w.semester);
    try {
      const res = await api('/admin/window', {
        method: 'PATCH',
        body: { semester: w.semester, isOpen: !w.isOpen },
      });
      toast.success(res.message);
      winFetch.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTogglingSem(null);
    }
  };

  const toggleSlots = async () => {
    setTogglingSlots(true);
    try {
      const next = !winFetch.data.enforceSlots;
      await api('/admin/settings/enforce-slots', {
        method: 'PATCH',
        body: { value: next },
      });
      toast.success(`Staggered slot enforcement ${next ? 'enabled' : 'disabled'}.`);
      winFetch.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTogglingSlots(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedCourseId) return;
    setDownloading(true);
    try {
      await downloadCsv(`/admin/courses/${selectedCourseId}/registrations.csv`);
      toast.success('CSV downloaded.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Registration Windows &amp; Reports</h1>
        <p className="text-sm text-slate-600">
          Control semester registration windows, staggered slot enforcement, and export course rosters
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Staggered Slot Enforcement</h2>
            <p className="text-xs text-slate-500">
              When active, students attempting to register before their assigned slot start receive{' '}
              <code>SLOT_NOT_STARTED</code>.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge color={winFetch.data.enforceSlots ? 'amber' : 'gray'}>
              {winFetch.data.enforceSlots ? 'Enforcing Slots' : 'Slots Informational'}
            </Badge>
            <Button variant="secondary" loading={togglingSlots} onClick={toggleSlots}>
              {winFetch.data.enforceSlots ? 'Disable Slot Gate' : 'Enable Slot Gate'}
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {winFetch.data.windows.map((w) => (
            <div key={w.semester} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Semester {w.semester}</span>
                <Badge color={w.isOpen ? 'green' : 'red'}>{w.isOpen ? 'Open' : 'Closed'}</Badge>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Scheduled: {fmtDateTime(w.opensAt)} → {fmtDateTime(w.closesAt)}
              </p>
              <Button
                variant={w.isOpen ? 'danger' : 'success'}
                loading={togglingSem === w.semester}
                onClick={() => toggleWindow(w)}
                className="mt-3 w-full"
              >
                {w.isOpen ? 'Close Window' : 'Open Window'}
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Course Registrations Roster</h2>
            <p className="text-xs text-slate-500">Inspect registered, waitlisted and dropped rows per course</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {coursesFetch.data.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title} ({c.enrolledCount}/{c.totalSeats})
                </option>
              ))}
            </select>
            <Button variant="secondary" loading={downloading} onClick={handleExportCsv}>
              Export CSV
            </Button>
          </div>
        </div>

        {regsFetch.loading ? (
          <div className="mt-4">
            <Skeleton rows={4} />
          </div>
        ) : regsFetch.error ? (
          <div className="mt-4">
            <ErrorState error={regsFetch.error} onRetry={regsFetch.reload} />
          </div>
        ) : regsFetch.data ? (
          regsFetch.data.items.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No registrations recorded for this course yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Roll Number</th>
                    <th className="py-2 pr-4">Student Name</th>
                    <th className="py-2 pr-4">Program</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {regsFetch.data.items.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 pr-4 font-mono font-semibold text-slate-900">{r.rollNumber}</td>
                      <td className="py-2 pr-4">{r.name}</td>
                      <td className="py-2 pr-4">{r.program || '—'}</td>
                      <td className="py-2 pr-4">
                        <Badge
                          color={
                            r.status === 'registered'
                              ? 'green'
                              : r.status === 'waitlisted'
                              ? 'amber'
                              : 'gray'
                          }
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-xs text-slate-500">{fmtDateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
