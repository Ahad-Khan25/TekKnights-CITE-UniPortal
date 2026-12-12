import React, { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api } from '../../api';
import { Badge, ChallanBadge, ErrorState, Pagination, Skeleton } from '../../components/ui';

export default function AdminDashboard() {
  const statsFetch = useFetch(() => api('/admin/stats'), []);

  const [search, setSearch] = useState('');
  const [queryText, setQueryText] = useState('');
  const [page, setPage] = useState(1);

  const studentsFetch = useFetch(
    () => api(`/admin/students?search=${encodeURIComponent(queryText)}&page=${page}&limit=10`),
    [queryText, page]
  );

  if (statsFetch.loading) return <Skeleton rows={5} />;
  if (statsFetch.error) return <ErrorState error={statsFetch.error} onRetry={statsFetch.reload} />;

  const s = statsFetch.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Administration Overview</h1>
        <p className="text-sm text-slate-600">Live fee, registration and seat-capacity telemetry</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Students</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{s.totalStudents}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-emerald-700">Challans Paid</div>
          <div className="mt-1 text-2xl font-bold text-emerald-800">{s.challans.paid}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-amber-700">Challans Unpaid</div>
          <div className="mt-1 text-2xl font-bold text-amber-800">{s.challans.unpaid}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-red-700">Challans Rejected</div>
          <div className="mt-1 text-2xl font-bold text-red-800">{s.challans.rejected}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-indigo-700">Registrations Today</div>
          <div className="mt-1 text-2xl font-bold text-indigo-900">{s.registrationsToday}</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Courses Nearly Full (≤ 2 seats left or ≥ 80% full)
          </h2>
          <Badge color="amber">{s.nearlyFullCourses.length} courses</Badge>
        </div>
        {s.nearlyFullCourses.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No courses are currently near capacity.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Semester</th>
                  <th className="py-2 pr-4">Enrolled / Seats</th>
                  <th className="py-2">Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {s.nearlyFullCourses.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 pr-4 font-mono font-semibold text-indigo-700">{c.code}</td>
                    <td className="py-2 pr-4 font-medium text-slate-900">{c.title}</td>
                    <td className="py-2 pr-4">{c.semester}</td>
                    <td className="py-2 pr-4">
                      {c.enrolledCount} / {c.totalSeats}
                    </td>
                    <td className="py-2">
                      <Badge color={c.remainingSeats === 0 ? 'red' : 'amber'}>
                        {c.remainingSeats} left
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Student Directory Search</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQueryText(search);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or roll number…"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {studentsFetch.loading ? (
          <div className="mt-4">
            <Skeleton rows={4} />
          </div>
        ) : studentsFetch.error ? (
          <div className="mt-4">
            <ErrorState error={studentsFetch.error} onRetry={studentsFetch.reload} />
          </div>
        ) : (
          <>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Roll Number</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Program</th>
                    <th className="py-2 pr-4">Sem</th>
                    <th className="py-2">Fee Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentsFetch.data.items.map((st) => (
                    <tr key={st.id}>
                      <td className="py-2 pr-4 font-mono font-semibold text-slate-900">{st.rollNumber}</td>
                      <td className="py-2 pr-4">{st.name}</td>
                      <td className="py-2 pr-4">{st.program || '—'}</td>
                      <td className="py-2 pr-4">{st.semester}</td>
                      <td className="py-2 flex items-center gap-1.5">
                        <ChallanBadge status={st.feeStatus} />
                        {st.feeDefaulter && <Badge color="red">Defaulter</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={studentsFetch.data.page}
              limit={studentsFetch.data.limit}
              total={studentsFetch.data.total}
              onPage={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
