import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDateTime } from '../../api';
import { Badge, Button, ConfirmModal, ErrorState, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function StudentRegister() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(async () => {
    const [elig, courseRes] = await Promise.all([
      api('/registrations/eligibility'),
      api('/courses'),
    ]);
    return { elig, courses: courseRes.courses || [] };
  }, []);

  const [busyId, setBusyId] = useState(null);
  const [waitlistPrompt, setWaitlistPrompt] = useState(null);

  if (loading) return <Skeleton rows={6} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { elig, courses } = data;

  const registerCourse = async (course, joinWaitlist = false) => {
    setBusyId(course.id);
    try {
      const res = await api('/registrations', {
        method: 'POST',
        body: { courseId: course.id, joinWaitlist },
      });
      toast.success(res.message || 'Registration updated.');
      setWaitlistPrompt(null);
      reload();
    } catch (err) {
      if (err.code === 'COURSE_FULL' && err.data?.waitlistAvailable && !joinWaitlist) {
        setWaitlistPrompt(course);
      } else {
        toast.error(err.message);
      }
      reload();
    } finally {
      setBusyId(null);
    }
  };

  const blockers = [];
  if (!elig.window?.isOpen) {
    blockers.push(`Registration window for semester ${elig.semester} is currently closed.`);
  }
  if (elig.feeStatus !== 'paid') {
    blockers.push('Your fee challan is unpaid. Pay your challan before registering for courses.');
  }
  if (elig.feeDefaulter) {
    blockers.push('Your account is flagged as a fee defaulter.');
  }
  if (elig.slotNotStarted && elig.slot) {
    blockers.push(`Your assigned registration slot starts at ${fmtDateTime(elig.slot.start)}.`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Course Registration — Semester {elig.semester}
          </h1>
          <p className="text-sm text-slate-600">
            Credits registered: <strong>{elig.registeredCredits}</strong> / {elig.maxCredits}
            {elig.slot && (
              <span className="ml-3 text-xs text-slate-500">
                Assigned slot: {fmtDateTime(elig.slot.start)}
              </span>
            )}
          </p>
        </div>
        <Button variant="secondary" onClick={reload}>
          Refresh Seats
        </Button>
      </div>

      {blockers.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <div className="font-semibold">Registration Eligibility Notice</div>
          <ul className="mt-1 list-disc pl-5 space-y-0.5">
            {blockers.map((b, idx) => (
              <li key={idx}>{b}</li>
            ))}
          </ul>
          {elig.feeStatus !== 'paid' && (
            <Link
              to="/student/fees"
              className="mt-2 inline-block text-xs font-semibold text-amber-900 underline"
            >
              Go to Fee &amp; Challan →
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {courses.map((c) => {
          const pct = c.totalSeats > 0 ? Math.min(100, Math.round((c.enrolledCount / c.totalSeats) * 100)) : 100;
          const isFull = c.remainingSeats <= 0;
          const barColor = isFull ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
          return (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-700">{c.code}</span>
                    <h2 className="text-base font-semibold text-slate-900">{c.title}</h2>
                  </div>
                  <Badge color="gray">{c.creditHours} Cr</Badge>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>
                      Remaining seats:{' '}
                      <strong className={isFull ? 'text-red-600' : 'text-slate-900'}>
                        {c.remainingSeats}
                      </strong>{' '}
                      of {c.totalSeats}
                    </span>
                    <span>
                      {c.enrolledCount}/{c.totalSeats} enrolled
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                {c.myStatus === 'registered' ? (
                  <Badge color="green">Registered</Badge>
                ) : c.myStatus === 'waitlisted' ? (
                  <Badge color="amber">Waitlisted #{c.waitlistPosition}</Badge>
                ) : isFull ? (
                  <Button
                    variant="amber"
                    loading={busyId === c.id}
                    onClick={() => registerCourse(c, true)}
                  >
                    Join Waitlist
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    loading={busyId === c.id}
                    onClick={() => registerCourse(c, false)}
                  >
                    Register
                  </Button>
                )}
                {c.myStatus !== 'none' && (
                  <Link
                    to="/student/courses"
                    className="text-xs font-medium text-slate-500 hover:text-indigo-600"
                  >
                    Manage →
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmModal
        open={!!waitlistPrompt}
        title="Course Full — Join Waitlist?"
        message={
          waitlistPrompt
            ? `${waitlistPrompt.code} (${waitlistPrompt.title}) just filled up. Would you like to join the waitlist? If a seat opens, the first eligible waitlisted student is registered automatically.`
            : ''
        }
        confirmLabel="Join Waitlist"
        variant="amber"
        loading={waitlistPrompt && busyId === waitlistPrompt.id}
        onConfirm={() => waitlistPrompt && registerCourse(waitlistPrompt, true)}
        onClose={() => setWaitlistPrompt(null)}
      />
    </div>
  );
}
