import React, { useState } from 'react';
import { useFetch } from '../hooks/useFetch';
import { api } from '../api';
import { Button, ErrorState, Skeleton } from './ui';
import { useToast } from '../context/ToastContext';

const emptyQuestion = () => ({
  text: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  marks: 1,
});

function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CreateOnlineExam({ onCreated }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api('/admin/course-options'), []);

  const now = new Date();
  const later = new Date(now.getTime() + 2 * 3600 * 1000);

  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [opensAt, setOpensAt] = useState(toLocalInput(now));
  const [closesAt, setClosesAt] = useState(toLocalInput(later));
  const [questions, setQuestions] = useState(() => Array.from({ length: 10 }, emptyQuestion));
  const [saving, setSaving] = useState(false);

  if (loading) return <Skeleton rows={4} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const courses = data.courses || [];

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx, optIdx, val) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx
          ? { ...q, options: q.options.map((o, j) => (j === optIdx ? val : o)) }
          : q
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (questions.length < 10) {
      toast.error('An online exam requires at least 10 multiple-choice questions.');
      return;
    }
    setSaving(true);
    try {
      const res = await api('/admin/exams', {
        method: 'POST',
        body: {
          type: 'quiz',
          courseId: Number(courseId),
          title,
          durationMinutes: Number(durationMinutes),
          opensAt: new Date(opensAt).toISOString(),
          closesAt: new Date(closesAt).toISOString(),
          questions,
        },
      });
      toast.success(res.message || 'Online exam created.');
      setTitle('');
      setQuestions(Array.from({ length: 10 }, emptyQuestion));
      if (onCreated) onCreated();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div>
        <h2 className="text-base font-bold text-slate-900">Create Online MCQ Exam (≥ 10 Questions)</h2>
        <p className="text-xs text-slate-500">
          Answer keys remain on the server and are never exposed to the browser before submission.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Course</label>
          <select
            required
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select course…</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title} (Sem {c.semester})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Exam Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Quiz 2 — REST & SQL"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Duration (minutes)</label>
          <input
            type="number"
            min={1}
            max={300}
            required
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Opens At</label>
            <input
              type="datetime-local"
              required
              value={opensAt}
              onChange={(e) => setOpensAt(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Closes At</label>
            <input
              type="datetime-local"
              required
              value={closesAt}
              onChange={(e) => setClosesAt(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Question {idx + 1}</span>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-600">
                  Marks:{' '}
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={q.marks}
                    onChange={(e) => updateQuestion(idx, { marks: Number(e.target.value) || 1 })}
                    className="w-14 rounded border border-slate-300 bg-white px-2 py-0.5 text-xs"
                  />
                </label>
                {questions.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <input
              type="text"
              required
              value={q.text}
              onChange={(e) => updateQuestion(idx, { text: e.target.value })}
              placeholder={`Question ${idx + 1} prompt…`}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {q.options.map((opt, optIdx) => (
                <div key={optIdx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${idx}`}
                    checked={q.correctIndex === optIdx}
                    onChange={() => updateQuestion(idx, { correctIndex: optIdx })}
                    title="Mark as correct option"
                  />
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => updateOption(idx, optIdx, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
        >
          + Add Question ({questions.length})
        </Button>
        <Button type="submit" loading={saving}>
          Create Online Exam
        </Button>
      </div>
    </form>
  );
}
