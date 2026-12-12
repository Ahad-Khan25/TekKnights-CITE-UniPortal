import React, { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api, fmtDate, fmtDateTime } from '../../api';
import { Badge, Button, ErrorState, Modal, Skeleton } from '../../components/ui';
import CreateOnlineExam from '../../components/CreateOnlineExam';
import { useToast } from '../../context/ToastContext';

export default function AdminExams() {
  const toast = useToast();
  const examsFetch = useFetch(() => api('/admin/exams'), []);
  const coursesFetch = useFetch(() => api('/admin/course-options'), []);

  const [publishConflicts, setPublishConflicts] = useState([]);
  const [publishing, setPublishing] = useState(false);

  const [entryModal, setEntryModal] = useState(null); // 'add' | 'edit' | null
  const [formConflicts, setFormConflicts] = useState([]);
  const [savingEntry, setSavingEntry] = useState(false);
  const [form, setForm] = useState({
    id: null,
    courseId: '',
    type: 'final',
    date: '2027-05-16',
    startTime: '09:00',
    durationMinutes: 120,
    room: 'LH-1',
    totalMarks: 100,
    title: '',
  });

  if (examsFetch.loading || coursesFetch.loading) return <Skeleton rows={6} />;
  if (examsFetch.error) return <ErrorState error={examsFetch.error} onRetry={examsFetch.reload} />;

  const { dateSheet, quizzes, dateSheetPublished } = examsFetch.data;
  const courseOptions = coursesFetch.data?.courses || [];

  const openAdd = () => {
    setFormConflicts([]);
    setForm({
      id: null,
      courseId: courseOptions[0]?.id || '',
      type: 'final',
      date: '2027-05-16',
      startTime: '09:00',
      durationMinutes: 120,
      room: 'LH-1',
      totalMarks: 100,
      title: '',
    });
    setEntryModal('add');
  };

  const openEdit = (e) => {
    setFormConflicts([]);
    setForm({
      id: e.id,
      courseId: e.courseId,
      type: e.type,
      date: e.date,
      startTime: e.startTime || '09:00',
      durationMinutes: e.durationMinutes,
      room: e.room || '',
      totalMarks: e.totalMarks,
      title: e.title,
    });
    setEntryModal('edit');
  };

  const handleSaveEntry = async (ev) => {
    ev.preventDefault();
    setSavingEntry(true);
    setFormConflicts([]);
    try {
      const payload = {
        courseId: Number(form.courseId),
        type: form.type,
        date: form.date,
        startTime: form.startTime,
        durationMinutes: Number(form.durationMinutes),
        room: form.room,
        totalMarks: Number(form.totalMarks),
        ...(form.title ? { title: form.title } : {}),
      };
      const res =
        entryModal === 'add'
          ? await api('/admin/exams', { method: 'POST', body: payload })
          : await api(`/admin/exams/${form.id}`, { method: 'PATCH', body: payload });
      toast.success(res.message || 'Date sheet saved.');
      setEntryModal(null);
      setPublishConflicts([]);
      examsFetch.reload();
    } catch (err) {
      if (err.data?.conflicts) {
        setFormConflicts(err.data.conflicts);
      }
      toast.error(err.message);
    } finally {
      setSavingEntry(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setPublishConflicts([]);
    try {
      const res = await api('/admin/datesheet/publish', { method: 'PATCH' });
      toast.success(res.message || 'Date sheet published.');
      examsFetch.reload();
    } catch (err) {
      if (err.data?.conflicts) {
        setPublishConflicts(err.data.conflicts);
      }
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const clashCount = dateSheet.filter((d) => d.clashes && d.clashes.length > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manage Exams &amp; Date Sheet</h1>
          <p className="text-sm text-slate-600">
            Room and student clashes are automatically detected and highlighted before publishing
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge color={dateSheetPublished ? 'green' : 'amber'}>
            {dateSheetPublished ? 'Date Sheet Published' : 'Date Sheet Unpublished'}
          </Badge>
          <Button variant="secondary" onClick={openAdd}>
            + Add Date Sheet Entry
          </Button>
          <Button variant="success" loading={publishing} onClick={handlePublish}>
            Publish Date Sheet
          </Button>
        </div>
      </div>

      {publishConflicts.length > 0 && (
        <div className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-sm text-red-950">
          <div className="font-bold">Cannot Publish — Active Schedule Clashes:</div>
          <ul className="mt-1 list-disc pl-5 space-y-0.5 text-xs">
            {publishConflicts.map((c, idx) => (
              <li key={idx}>{c.message}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-red-800">
            Click <strong>Edit</strong> on a highlighted row below to move its room or time, then publish again.
          </p>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Scheduled Midterm / Final Date Sheet ({dateSheet.length})
          </h2>
          {clashCount > 0 ? (
            <Badge color="red">{clashCount} entries with clashes</Badge>
          ) : (
            <Badge color="green">0 clashes</Badge>
          )}
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Course</th>
                <th className="py-2 pr-3">Sem</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Start</th>
                <th className="py-2 pr-3">Room</th>
                <th className="py-2 pr-3">Status / Clashes</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dateSheet.map((e) => {
                const hasClash = e.clashes && e.clashes.length > 0;
                return (
                  <tr key={e.id} className={hasClash ? 'bg-red-50 text-red-950' : ''}>
                    <td className="py-2.5 pr-3">
                      <span className="font-mono font-semibold text-indigo-700">{e.courseCode}</span>{' '}
                      <span className="font-medium">{e.courseTitle}</span>
                    </td>
                    <td className="py-2.5 pr-3">{e.semester}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{fmtDate(e.date)}</td>
                    <td className="py-2.5 pr-3 font-mono">
                      {e.startTime} ({e.durationMinutes}m)
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{e.room}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {e.isDateSheetPublished && <Badge color="green">Published</Badge>}
                        {e.isRevised && <Badge color="amber">Revised</Badge>}
                        {hasClash && <Badge color="red">CLASH</Badge>}
                      </div>
                      {hasClash && (
                        <ul className="mt-1 space-y-0.5 text-xs font-medium text-red-700">
                          {e.clashes.map((c, idx) => (
                            <li key={idx}>• {c.message}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button variant="secondary" onClick={() => openEdit(e)}>
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Online MCQ Exams ({quizzes.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Course</th>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Questions</th>
                <th className="py-2 pr-4">Window</th>
                <th className="py-2">Attempts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quizzes.map((q) => (
                <tr key={q.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-indigo-700">{q.courseCode}</td>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{q.title}</td>
                  <td className="py-2.5 pr-4">
                    {q.questionCount} ({q.totalMarks} marks, {q.durationMinutes}m)
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600">
                    {fmtDateTime(q.opensAt)} → {fmtDateTime(q.closesAt)}
                  </td>
                  <td className="py-2.5">{q.attempts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CreateOnlineExam onCreated={examsFetch.reload} />

      <Modal
        open={!!entryModal}
        title={entryModal === 'add' ? 'Add Date Sheet Entry' : 'Edit Date Sheet Entry'}
        onClose={() => setEntryModal(null)}
      >
        <form onSubmit={handleSaveEntry} className="space-y-3">
          {formConflicts.length > 0 && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900">
              <div className="font-bold">Clash Detected:</div>
              <ul className="mt-1 list-disc pl-4">
                {formConflicts.map((c, idx) => (
                  <li key={idx}>{c.message}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Course</label>
            <select
              required
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title} (Sem {c.semester})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Exam Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="final">Final</option>
                <option value="midterm">Midterm</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Room / Hall</label>
              <input
                type="text"
                required
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder="e.g. LH-4"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Date (YYYY-MM-DD)</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Start Time (PKT)</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Duration (minutes)</label>
              <input
                type="number"
                min={15}
                max={600}
                required
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Total Marks</label>
              <input
                type="number"
                min={1}
                required
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="secondary" onClick={() => setEntryModal(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEntry}>
              Save Entry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
