import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { Badge, Button, ConfirmModal, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

function formatRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function StudentTakeExam() {
  const { id } = useParams();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [startError, setStartError] = useState(null);
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [deadlineMs, setDeadlineMs] = useState(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [remainingMs, setRemainingMs] = useState(null);
  const [saveState, setSaveState] = useState('Saved');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const answersRef = useRef({});
  const saveTimerRef = useRef(null);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setStartError(null);
      try {
        const res = await api(`/exams/${id}/start`, { method: 'POST' });
        if (cancelled) return;
        const offset = res.serverNow ? new Date(res.serverNow).getTime() - Date.now() : 0;
        setExam(res.exam);
        setQuestions(res.questions || []);
        setAnswers(res.answers || {});
        answersRef.current = res.answers || {};
        setClockOffset(offset);
        const dl = new Date(res.deadline).getTime();
        setDeadlineMs(dl);
        setRemainingMs(Math.max(0, dl - (Date.now() + offset)));
      } catch (err) {
        if (!cancelled) setStartError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [id]);

  const doSubmit = useCallback(
    async (isAuto = false) => {
      if (submitting || submittedResult) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setSubmitting(true);
      try {
        const res = await api(`/exams/${id}/submit`, {
          method: 'POST',
          body: { answers: answersRef.current },
        });
        setConfirmSubmit(false);
        setSubmittedResult(res);
        toast.success(
          isAuto
            ? `Time is up! Exam auto-submitted. Score: ${res.score}/${res.totalMarks}`
            : `Exam submitted! Score: ${res.score}/${res.totalMarks}`
        );
      } catch (err) {
        toast.error(err.message);
        if (err.code === 'DEADLINE_PASSED') {
          setStartError(err.message);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [id, submitting, submittedResult, toast]
  );

  // Countdown tick based on server deadline
  useEffect(() => {
    if (!deadlineMs || submittedResult) return undefined;
    const tick = () => {
      const left = deadlineMs - (Date.now() + clockOffset);
      setRemainingMs(Math.max(0, left));
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        doSubmit(true);
      }
    };
    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [deadlineMs, clockOffset, submittedResult, doSubmit]);

  const selectOption = (qIndex, optIndex) => {
    if (submittedResult) return;
    const next = { ...answersRef.current, [qIndex]: optIndex };
    answersRef.current = next;
    setAnswers(next);
    setSaveState('Saving…');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        await api(`/exams/${id}/answers`, {
          method: 'PATCH',
          body: { answers: answersRef.current },
        });
        setSaveState('Saved');
      } catch (err) {
        setSaveState('Save failed');
        toast.error(err.message);
      }
    }, 350);
  };

  if (loading) return <Skeleton rows={6} />;

  if (startError) {
    return (
      <div className="max-w-xl rounded-xl border border-red-200 bg-white p-6">
        <h1 className="text-lg font-bold text-slate-900">Cannot Open Exam</h1>
        <p className="mt-2 text-sm text-red-700">{startError}</p>
        <Link
          to="/student/exams"
          className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          ← Back to Exams
        </Link>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="max-w-xl rounded-xl border border-emerald-200 bg-white p-6">
        <Badge color="green">Submitted</Badge>
        <h1 className="mt-2 text-xl font-bold text-slate-900">{exam.title}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your answers have been auto-graded on the server.
        </p>
        <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-center">
          <div className="text-xs font-semibold uppercase text-emerald-700">Your Score</div>
          <div className="mt-1 text-3xl font-bold text-emerald-950">
            {submittedResult.score} / {submittedResult.totalMarks}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Official grade and CGPA update once the administrator clicks Publish Results for this exam.
        </p>
        <Link
          to="/student/exams"
          className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          ← Back to Exams
        </Link>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const urgent = remainingMs != null && remainingMs <= 60000;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="sticky top-14 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div>
          <div className="text-xs font-semibold text-indigo-700">{exam.courseCode}</div>
          <h1 className="text-base font-bold text-slate-900">{exam.title}</h1>
          <div className="text-xs text-slate-500">
            Answered {answeredCount}/{questions.length} · <span className="font-medium">{saveState}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`rounded-lg px-3 py-1.5 font-mono text-lg font-bold ${
              urgent ? 'bg-red-100 text-red-800 animate-pulse' : 'bg-slate-100 text-slate-900'
            }`}
          >
            ⏱ {remainingMs != null ? formatRemaining(remainingMs) : '--:--'}
          </div>
          <Button variant="success" loading={submitting} onClick={() => setConfirmSubmit(true)}>
            Submit Exam
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const selected = answers[idx] ?? answers[String(idx)];
          return (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  Q{idx + 1}. {q.text}
                </p>
                <Badge color="gray">{q.marks} mark{q.marks > 1 ? 's' : ''}</Badge>
              </div>
              <div className="mt-3 space-y-2">
                {(q.options || []).map((opt, optIdx) => {
                  const checked = Number(selected) === optIdx && selected !== undefined;
                  return (
                    <label
                      key={optIdx}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                        checked
                          ? 'border-indigo-500 bg-indigo-50/70 font-medium text-indigo-950'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${idx}`}
                        checked={checked}
                        onChange={() => selectOption(idx, optIdx)}
                        className="accent-indigo-600"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button variant="success" loading={submitting} onClick={() => setConfirmSubmit(true)}>
          Submit Final Answers
        </Button>
      </div>

      <ConfirmModal
        open={confirmSubmit}
        title="Submit Exam?"
        message={`You have answered ${answeredCount} of ${questions.length} questions. Once submitted, you cannot change your answers.`}
        confirmLabel="Submit Now"
        variant="success"
        loading={submitting}
        onConfirm={() => doSubmit(false)}
        onClose={() => setConfirmSubmit(false)}
      />
    </div>
  );
}
