import React from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api } from '../../api';
import { Badge, ErrorState, Skeleton } from '../../components/ui';

export default function StudentResults() {
  const { data, loading, error, reload } = useFetch(async () => {
    const [my, cgpa] = await Promise.all([api('/results/my'), api('/results/cgpa')]);
    return { my, cgpa };
  }, []);

  if (loading) return <Skeleton rows={6} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { my, cgpa } = data;
  const semStats = Object.fromEntries((cgpa.semesters || []).map((s) => [s.semester, s]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Academic Results &amp; CGPA</h1>
          <p className="text-sm text-slate-600">
            Weighted by credit hours across all published semester &amp; exam results
          </p>
        </div>
        <div className="flex gap-4">
          <div className="rounded-lg bg-indigo-50 px-4 py-2 text-center">
            <div className="text-[11px] font-semibold uppercase text-indigo-700">Total CGPA</div>
            <div className="text-2xl font-bold text-indigo-950">{Number(cgpa.cgpa).toFixed(2)}</div>
          </div>
          <div className="rounded-lg bg-slate-100 px-4 py-2 text-center">
            <div className="text-[11px] font-semibold uppercase text-slate-600">Completed Credits</div>
            <div className="text-2xl font-bold text-slate-900">{cgpa.totalCreditHours}</div>
          </div>
        </div>
      </div>

      {(my.semesters || []).length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          No published results yet.
        </div>
      ) : (
        (my.semesters || []).map((sem) => {
          const st = semStats[sem.semester];
          return (
            <div key={sem.semester} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">Semester {sem.semester}</h2>
                {st && (
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge color="blue">Semester GPA: {Number(st.gpa).toFixed(2)}</Badge>
                    <Badge color="green">Running CGPA: {Number(st.cgpa).toFixed(2)}</Badge>
                    <Badge color="gray">{st.creditHours} Cr</Badge>
                  </div>
                )}
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Course</th>
                      <th className="py-2 pr-4">Credits</th>
                      <th className="py-2 pr-4">Marks</th>
                      <th className="py-2 pr-4">Percentage</th>
                      <th className="py-2 pr-4">Grade</th>
                      <th className="py-2">Grade Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sem.results.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-4">
                          <span className="font-mono font-semibold text-indigo-700">{r.courseCode}</span>{' '}
                          <span className="text-slate-800">{r.courseTitle}</span>
                          {r.source === 'exam' && (
                            <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              Published Exam
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4">{r.creditHours}</td>
                        <td className="py-2.5 pr-4">
                          {r.marks} / {r.totalMarks}
                        </td>
                        <td className="py-2.5 pr-4">{r.percentage}%</td>
                        <td className="py-2.5 pr-4 font-bold text-slate-900">{r.grade}</td>
                        <td className="py-2.5">{Number(r.gradePoints).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Official University Grading Scale</h2>
        <p className="mt-1 text-xs text-slate-500">
          GPA = Σ(Grade Points × Credit Hours) / Σ(Credit Hours)
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full max-w-lg text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Percentage</th>
                <th className="py-2 pr-4">Letter Grade</th>
                <th className="py-2">Grade Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(my.gradingScale || []).map((g) => (
                <tr key={g.grade}>
                  <td className="py-1.5 pr-4">{g.minMarks === 0 ? '< 50%' : `≥ ${g.minMarks}%`}</td>
                  <td className="py-1.5 pr-4 font-semibold">{g.grade}</td>
                  <td className="py-1.5">{Number(g.gradePoints).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
