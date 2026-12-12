import React, { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api, downloadCsv } from '../../api';
import { Badge, Button, ErrorState, Modal, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AdminResults() {
  const toast = useToast();
  const examsFetch = useFetch(() => api('/admin/exams'), []);

  const [publishingId, setPublishingId] = useState(null);
  const [filterMode, setFilterMode] = useState('course'); // 'exam' | 'course'
  const [selectedExamId, setSelectedExamId] = useState('');
  const [courseCodeInput, setCourseCodeInput] = useState('CSC361');
  const [courseCode, setCourseCode] = useState('CSC361');

  const queryParam =
    filterMode === 'exam' && selectedExamId
      ? `examId=${encodeURIComponent(selectedExamId)}`
      : courseCode
      ? `courseCode=${encodeURIComponent(courseCode)}`
      : '';

  const detailsFetch = useFetch(async () => {
    if (!queryParam) return null;
    const [stats, list] = await Promise.all([
      api(`/admin/results/stats?${queryParam}`),
      api(`/admin/results?${queryParam}`),
    ]);
    return { stats, items: list.items || [] };
  }, [queryParam]);

  const [editTarget, setEditTarget] = useState(null);
  const [newMarks, setNewMarks] = useState('');
  const [savingMark, setSavingMark] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (examsFetch.loading) return <Skeleton rows={6} />;
  if (examsFetch.error) return <ErrorState error={examsFetch.error} onRetry={examsFetch.reload} />;

  const quizzes = examsFetch.data.quizzes || [];

  const handlePublish = async (exam) => {
    setPublishingId(exam.id);
    try {
      const res = await api('/admin/results/publish', {
        method: 'PATCH',
        body: { examId: exam.id },
      });
      toast.success(res.message || 'Results published.');
      setFilterMode('exam');
      setSelectedExamId(String(exam.id));
      examsFetch.reload();
      detailsFetch.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishingId(null);
    }
  };

  const handleSaveMark = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingMark(true);
    try {
      const res = await api(`/admin/results/${editTarget.id}`, {
        method: 'PATCH',
        body: { marks: Number(newMarks) },
      });
      toast.success(res.message || 'Marks updated.');
      setEditTarget(null);
      detailsFetch.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingMark(false);
    }
  };

  const handleExport = async () => {
    if (!queryParam) return;
    setExporting(true);
    try {
      await downloadCsv(`/admin/results/export.csv?${queryParam}`);
      toast.success('Results CSV downloaded.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Publish Results &amp; Course Analytics</h1>
        <p className="text-sm text-slate-600">
          Publish graded exam attempts, inspect class averages, correct marks, and export CSV reports
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Online Exams — Result Publication</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Course</th>
                <th className="py-2 pr-4">Exam Title</th>
                <th className="py-2 pr-4">Attempts (Graded)</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quizzes.map((q) => (
                <tr key={q.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-indigo-700">{q.courseCode}</td>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{q.title}</td>
                  <td className="py-2.5 pr-4">
                    {q.attempts} ({q.graded} graded)
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge color={q.isResultPublished ? 'green' : 'amber'}>
                      {q.isResultPublished ? 'Published' : 'Unpublished'}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right space-x-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setFilterMode('exam');
                        setSelectedExamId(String(q.id));
                      }}
                    >
                      Inspect
                    </Button>
                    <Button
                      variant="success"
                      loading={publishingId === q.id}
                      onClick={() => handlePublish(q)}
                    >
                      Publish Results
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-800">Inspect Results By:</span>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFilterMode('course');
                setCourseCode(courseCodeInput.trim().toUpperCase());
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={courseCodeInput}
                onChange={(e) => setCourseCodeInput(e.target.value)}
                placeholder="Course code (e.g. CSC100)"
                className="w-40 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm uppercase"
              />
              <Button type="submit" variant="secondary">
                Load Course
              </Button>
            </form>
          </div>
          {queryParam && (
            <Button variant="secondary" loading={exporting} onClick={handleExport}>
              Export CSV
            </Button>
          )}
        </div>

        {detailsFetch.loading ? (
          <Skeleton rows={4} />
        ) : detailsFetch.error ? (
          <ErrorState error={detailsFetch.error} onRetry={detailsFetch.reload} />
        ) : detailsFetch.data ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Published Rows</div>
                <div className="text-xl font-bold text-slate-900">{detailsFetch.data.stats.count}</div>
              </div>
              <div className="rounded-lg bg-indigo-50 p-3">
                <div className="text-xs text-indigo-700">Average</div>
                <div className="text-xl font-bold text-indigo-950">
                  {detailsFetch.data.stats.averageMarks ?? '—'} (
                  {detailsFetch.data.stats.averagePercentage ?? '—'}%)
                </div>
              </div>
              <div className="rounded-lg bg-emerald-50 p-3">
                <div className="text-xs text-emerald-700">Highest</div>
                <div className="text-xl font-bold text-emerald-950">
                  {detailsFetch.data.stats.highestMarks ?? '—'} (
                  {detailsFetch.data.stats.highestPercentage ?? '—'}%)
                </div>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <div className="text-xs text-amber-700">Lowest</div>
                <div className="text-xl font-bold text-amber-950">
                  {detailsFetch.data.stats.lowestMarks ?? '—'} (
                  {detailsFetch.data.stats.lowestPercentage ?? '—'}%)
                </div>
              </div>
            </div>

            {detailsFetch.data.items.length === 0 ? (
              <p className="text-sm text-slate-500">
                No published results match ({queryParam}). Publish an exam or query a past course such as{' '}
                <code>CSC100</code>.
              </p>
            ) : (
              <div className="max-h-96 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 border-b border-slate-200 bg-white text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Roll #</th>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Course</th>
                      <th className="py-2 pr-4">Marks</th>
                      <th className="py-2 pr-4">%</th>
                      <th className="py-2 pr-4">Grade (GP)</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailsFetch.data.items.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-4 font-mono font-semibold text-slate-900">{r.rollNumber}</td>
                        <td className="py-2 pr-4">{r.name}</td>
                        <td className="py-2 pr-4 font-mono">{r.courseCode}</td>
                        <td className="py-2 pr-4">
                          {r.marks} / {r.totalMarks}
                        </td>
                        <td className="py-2 pr-4">{r.percentage}%</td>
                        <td className="py-2 pr-4 font-semibold">
                          {r.grade} ({Number(r.gradePoints).toFixed(2)})
                        </td>
                        <td className="py-2 text-right">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setEditTarget(r);
                              setNewMarks(String(r.marks));
                            }}
                          >
                            Edit Mark
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </div>

      <Modal
        open={!!editTarget}
        title={editTarget ? `Correct Mark — ${editTarget.rollNumber} (${editTarget.courseCode})` : ''}
        onClose={() => setEditTarget(null)}
        maxWidth="max-w-sm"
      >
        {editTarget && (
          <form onSubmit={handleSaveMark} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Marks (0 – {editTarget.totalMarks})
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={editTarget.totalMarks}
                required
                value={newMarks}
                onChange={(e) => setNewMarks(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <p className="text-xs text-slate-500">
              Grade, grade points, semester GPA and CGPA recalculate automatically.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={savingMark}>
                Save Correction
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
