import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDate } from '../../api';
import { Badge, Button, ErrorState, Skeleton } from '../../components/ui';

export default function StudentDateSheet() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => api('/exams/datesheet/my'), []);

  if (loading) return <Skeleton rows={5} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Personalized Date Sheet</h1>
          <p className="text-sm text-slate-600">
            {user.name} ({user.rollNumber}) · Semester {user.semester}
          </p>
        </div>
        {data.published && (
          <Button variant="secondary" className="no-print" onClick={() => window.print()}>
            Print Date Sheet
          </Button>
        )}
      </div>

      {!data.published ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-base font-medium text-slate-700">
            The date sheet has not been published yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Once the examination office resolves all schedule clashes and publishes the date sheet, your registered courses will appear here.
          </p>
        </div>
      ) : (
        <>
          {data.entryBlocked && (
            <div className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-950">
              <div className="text-base font-bold">Exam entry blocked: fee unpaid</div>
              <p className="mt-1 text-xs">
                Your fee challan is not paid. Clear your fee dues to unlock exam hall entry.
              </p>
              <Link
                to="/student/fees"
                className="no-print mt-2 inline-block text-xs font-semibold text-red-900 underline"
              >
                Pay Challan →
              </Link>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            {data.entries.length === 0 ? (
              <p className="text-sm text-slate-500">
                No scheduled exams found for your registered courses.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Start (PKT)</th>
                      <th className="py-2 pr-4">Course</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Duration</th>
                      <th className="py-2 pr-4">Room</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.entries.map((e) => (
                      <tr key={e.id}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{fmtDate(e.date)}</td>
                        <td className="py-2.5 pr-4 font-mono">{e.startTime}</td>
                        <td className="py-2.5 pr-4">
                          <span className="font-mono font-semibold text-indigo-700">{e.courseCode}</span>{' '}
                          <span className="text-slate-800">{e.courseTitle}</span>
                        </td>
                        <td className="py-2.5 pr-4 capitalize">{e.type}</td>
                        <td className="py-2.5 pr-4">{e.durationMinutes} min</td>
                        <td className="py-2.5 pr-4 font-semibold">{e.room}</td>
                        <td className="py-2.5">
                          {e.revised ? (
                            <Badge color="amber">Revised</Badge>
                          ) : (
                            <Badge color="green">Scheduled</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
