import React from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDateTime } from '../../api';
import { Badge, ErrorState, Skeleton } from '../../components/ui';

export default function StudentExams() {
  const { data, loading, error, reload } = useFetch(() => api('/exams/available'), []);

  if (loading) return <Skeleton rows={4} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const exams = data.exams || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Online Exams (MCQ)</h1>
        <p className="text-sm text-slate-600">
          Available quizzes for your registered courses. Start time and timer are enforced on the server.
        </p>
      </div>

      {exams.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No online quizzes are assigned to your currently registered courses.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {exams.map((ex) => (
            <div
              key={ex.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {ex.courseCode} · {ex.courseTitle}
                    </span>
                    <h2 className="mt-0.5 text-base font-semibold text-slate-900">{ex.title}</h2>
                  </div>
                  {ex.inProgress ? (
                    <Badge color="amber">In Progress</Badge>
                  ) : ex.score != null ? (
                    <Badge color="green">
                      Score: {ex.score}/{ex.totalMarks}
                    </Badge>
                  ) : ex.canStart ? (
                    <Badge color="green">Open</Badge>
                  ) : (
                    <Badge color="red">{ex.reason || 'Unavailable'}</Badge>
                  )}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <dt className="text-slate-400">Duration</dt>
                    <dd className="font-medium text-slate-800">{ex.durationMinutes} minutes</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Questions / Marks</dt>
                    <dd className="font-medium text-slate-800">
                      {ex.questionCount} MCQs · {ex.totalMarks} marks
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Opens</dt>
                    <dd>{fmtDateTime(ex.opensAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Closes</dt>
                    <dd>{fmtDateTime(ex.closesAt)}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                {ex.canStart || ex.inProgress ? (
                  <Link
                    to={`/student/exams/${ex.id}`}
                    className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    {ex.inProgress ? 'Resume Exam →' : 'Take Exam →'}
                  </Link>
                ) : (
                  <p className="text-xs font-medium text-red-700">{ex.reason}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
