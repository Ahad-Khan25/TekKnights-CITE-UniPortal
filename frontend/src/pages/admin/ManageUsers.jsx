import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  Briefcase,
  Plus,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const EMPTY_STUDENT = {
  id: null,
  name: '',
  rollNumber: '',
  email: '',
  password: '',
  semester: 2,
  program: 'BCS',
  department: 'Computer Science',
  feeStatus: 'generated',
  feeAmount: 58000,
  feeDefaulter: false,
};

const EMPTY_TEACHER = {
  id: null,
  name: '',
  rollNumber: '',
  email: '',
  password: '',
  department: 'Computer Science',
};

export default function ManageUsers() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') === 'teachers' ? 'teachers' : 'students';
  const [tab, setTab] = useState(initialTab);

  // Students state
  const [stuSearch, setStuSearch] = useState('');
  const [stuPage, setStuPage] = useState(1);
  const [studentsData, setStudentsData] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(true);

  // Teachers state
  const [tchSearch, setTchSearch] = useState('');
  const [tchPage, setTchPage] = useState(1);
  const [teachersData, setTeachersData] = useState(null);
  const [loadingTeachers, setLoadingTeachers] = useState(true);

  // Modals
  const [studentModal, setStudentModal] = useState(null); // 'add' | 'edit' | null
  const [studentForm, setStudentForm] = useState(EMPTY_STUDENT);
  const [savingStudent, setSavingStudent] = useState(false);

  const [teacherModal, setTeacherModal] = useState(null); // 'add' | 'edit' | null
  const [teacherForm, setTeacherForm] = useState(EMPTY_TEACHER);
  const [savingTeacher, setSavingTeacher] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'student'|'teacher', id, name, rollNumber }
  const [deleting, setDeleting] = useState(false);

  const loadStudents = useCallback(
    async (pageVal = stuPage, qVal = stuSearch) => {
      setLoadingStudents(true);
      try {
        const res = await api.get(
          `/api/admin/students?search=${encodeURIComponent(qVal)}&page=${pageVal}&limit=12`
        );
        setStudentsData(res);
      } catch (err) {
        toast.error(err.message || 'Failed to load students', {
          onRetry: () => loadStudents(pageVal, qVal),
        });
      } finally {
        setLoadingStudents(false);
      }
    },
    [stuPage, stuSearch, toast]
  );

  const loadTeachers = useCallback(
    async (pageVal = tchPage, qVal = tchSearch) => {
      setLoadingTeachers(true);
      try {
        const res = await api.get(
          `/api/admin/teachers?search=${encodeURIComponent(qVal)}&page=${pageVal}&limit=12`
        );
        setTeachersData(res);
      } catch (err) {
        toast.error(err.message || 'Failed to load teachers', {
          onRetry: () => loadTeachers(pageVal, qVal),
        });
      } finally {
        setLoadingTeachers(false);
      }
    },
    [tchPage, tchSearch, toast]
  );

  useEffect(() => {
    loadStudents(stuPage, stuSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stuPage]);

  useEffect(() => {
    loadTeachers(tchPage, tchSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tchPage]);

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab === 'teachers' || qTab === 'students') setTab(qTab);
    if (searchParams.get('add') === '1') {
      if (qTab === 'teachers') {
        setTeacherForm(EMPTY_TEACHER);
        setTeacherModal('add');
      } else {
        setStudentForm(EMPTY_STUDENT);
        setStudentModal('add');
      }
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  /* ---------------- Student Actions ---------------- */
  const openAddStudent = () => {
    setStudentForm(EMPTY_STUDENT);
    setStudentModal('add');
  };

  const openEditStudent = (s) => {
    setStudentForm({
      id: s.id,
      name: s.name || '',
      rollNumber: s.rollNumber || '',
      email: s.email || '',
      password: '',
      semester: s.semester || 2,
      program: s.program || 'BCS',
      department: s.department || 'Computer Science',
      feeStatus: s.feeStatus || 'generated',
      feeAmount: s.feeAmount || 58000,
      feeDefaulter: !!s.feeDefaulter,
    });
    setStudentModal('edit');
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setSavingStudent(true);
    try {
      if (studentModal === 'add') {
        const res = await api.post('/api/admin/students', studentForm);
        toast.success(res.message || 'Student added');
      } else {
        const payload = { ...studentForm };
        if (!payload.password) delete payload.password;
        const res = await api.patch(`/api/admin/students/${studentForm.id}`, payload);
        toast.success(res.message || 'Student updated');
      }
      setStudentModal(null);
      await loadStudents(stuPage, stuSearch);
    } catch (err) {
      toast.error(err.message || 'Could not save student');
    } finally {
      setSavingStudent(false);
    }
  };

  /* ---------------- Teacher Actions ---------------- */
  const openAddTeacher = () => {
    setTeacherForm(EMPTY_TEACHER);
    setTeacherModal('add');
  };

  const openEditTeacher = (t) => {
    setTeacherForm({
      id: t.id,
      name: t.name || '',
      rollNumber: t.rollNumber || '',
      email: t.email || '',
      password: '',
      department: t.department || 'Computer Science',
    });
    setTeacherModal('edit');
  };

  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    setSavingTeacher(true);
    try {
      if (teacherModal === 'add') {
        const res = await api.post('/api/admin/teachers', teacherForm);
        toast.success(res.message || 'Teacher added');
      } else {
        const payload = { ...teacherForm };
        if (!payload.password) delete payload.password;
        const res = await api.patch(`/api/admin/teachers/${teacherForm.id}`, payload);
        toast.success(res.message || 'Teacher updated');
      }
      setTeacherModal(null);
      await loadTeachers(tchPage, tchSearch);
    } catch (err) {
      toast.error(err.message || 'Could not save teacher');
    } finally {
      setSavingTeacher(false);
    }
  };

  /* ---------------- Delete Confirmation ---------------- */
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'student') {
        const res = await api.delete(`/api/admin/students/${deleteTarget.id}`);
        toast.success(res.message || 'Student removed');
        await loadStudents(stuPage, stuSearch);
      } else {
        const res = await api.delete(`/api/admin/teachers/${deleteTarget.id}`);
        toast.success(res.message || 'Teacher removed');
        await loadTeachers(tchPage, tchSearch);
      }
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const stuRows = studentsData?.items || [];
  const stuTotalPages = Math.max(
    1,
    Math.ceil((studentsData?.total || 0) / (studentsData?.limit || 12))
  );

  const tchRows = teachersData?.items || [];
  const tchTotalPages = Math.max(
    1,
    Math.ceil((teachersData?.total || 0) / (teachersData?.limit || 12))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Manage Students &amp; Teachers</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Add new students (auto-provisions Spring 2027 challan &amp; slot) and manage faculty teaching accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'students' ? (
            <button
              type="button"
              onClick={openAddStudent}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Student</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openAddTeacher}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Teacher</span>
            </button>
          )}
        </div>
      </div>

      {/* Role Tabs */}
      <div className="inline-flex p-1 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => switchTab('students')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            tab === 'students'
              ? 'bg-[var(--bg-surface)] text-indigo-700 dark:text-indigo-300 shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Students ({studentsData?.total ?? '...'})</span>
        </button>
        <button
          type="button"
          onClick={() => switchTab('teachers')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            tab === 'teachers'
              ? 'bg-[var(--bg-surface)] text-indigo-700 dark:text-indigo-300 shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Teachers / Faculty ({teachersData?.total ?? '...'})</span>
        </button>
      </div>

      {/* STUDENTS TAB */}
      {tab === 'students' && (
        <div className="portal-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStuPage(1);
                loadStudents(1, stuSearch);
              }}
              className="flex gap-2 w-full sm:max-w-md"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stuSearch}
                  onChange={(e) => setStuSearch(e.target.value)}
                  placeholder="Search roll number, name, or email..."
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>

            <span className="text-xs text-[var(--text-secondary)] font-medium">
              Showing {stuRows.length} of {studentsData?.total ?? 0} students
            </span>
          </div>

          {loadingStudents ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              ))}
            </div>
          ) : stuRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--text-secondary)]">
              No students found matching your search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]/60 border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-3 px-4">Roll No.</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Prog / Sem</th>
                    <th className="py-3 px-4">Fee Status</th>
                    <th className="py-3 px-4">Credits</th>
                    <th className="py-3 px-4">CGPA</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {stuRows.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--bg-subtle)]/30">
                      <td className="py-3 px-4 font-mono-num font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {s.rollNumber}
                      </td>
                      <td className="py-3 px-4 min-w-[160px]">
                        <div className="font-bold text-[var(--text-primary)]">
                          {s.name}
                          {s.feeDefaulter && (
                            <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400">
                              Defaulter
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">{s.email}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold">{s.program || 'BCS'}</span> · Sem{' '}
                        {s.semester}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            s.feeStatus === 'paid'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : s.feeStatus === 'rejected'
                              ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {s.feeStatus === 'generated' ? 'unpaid' : s.feeStatus || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                        {s.registeredCredits ?? 0} / 18
                      </td>
                      <td className="py-3 px-4 font-mono-num font-semibold whitespace-nowrap">
                        {Number(s.cgpa ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditStudent(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-indigo-400 text-[11px] font-bold cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'student',
                                id: s.id,
                                name: s.name,
                                rollNumber: s.rollNumber,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 text-[11px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>
              Page {studentsData?.page || 1} of {stuTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={stuPage <= 1}
                onClick={() => setStuPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
                aria-label="Previous students page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={stuPage >= stuTotalPages}
                onClick={() => setStuPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
                aria-label="Next students page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEACHERS TAB */}
      {tab === 'teachers' && (
        <div className="portal-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setTchPage(1);
                loadTeachers(1, tchSearch);
              }}
              className="flex gap-2 w-full sm:max-w-md"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tchSearch}
                  onChange={(e) => setTchSearch(e.target.value)}
                  placeholder="Search staff ID, faculty name, or department..."
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>

            <span className="text-xs text-[var(--text-secondary)] font-medium">
              Showing {tchRows.length} of {teachersData?.total ?? 0} faculty members
            </span>
          </div>

          {loadingTeachers ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
              ))}
            </div>
          ) : tchRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--text-secondary)]">
              No teachers found. Click &ldquo;Add New Teacher&rdquo; to create a faculty account.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]/60 border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-3 px-4">Staff ID</th>
                    <th className="py-3 px-4">Faculty Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {tchRows.map((t) => (
                    <tr key={t.id} className="hover:bg-[var(--bg-subtle)]/30">
                      <td className="py-3.5 px-4 font-mono-num font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {t.rollNumber}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[var(--text-primary)]">{t.name}</td>
                      <td className="py-3.5 px-4 text-[var(--text-secondary)]">{t.email}</td>
                      <td className="py-3.5 px-4">{t.department || 'Computer Science'}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditTeacher(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-indigo-400 text-[11px] font-bold cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'teacher',
                                id: t.id,
                                name: t.name,
                                rollNumber: t.rollNumber,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 text-[11px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>
              Page {teachersData?.page || 1} of {tchTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={tchPage <= 1}
                onClick={() => setTchPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
                aria-label="Previous teachers page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={tchPage >= tchTotalPages}
                onClick={() => setTchPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer"
                aria-label="Next teachers page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT STUDENT MODAL */}
      {studentModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-base font-bold">
                {studentModal === 'add' ? 'Add New Student' : 'Edit Student Account'}
              </h2>
              <button
                type="button"
                onClick={() => setStudentModal(null)}
                className="p-1.5 rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentForm.name}
                    onChange={(e) => setStudentForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Ali Hassan"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Roll Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentForm.rollNumber}
                    onChange={(e) =>
                      setStudentForm((f) => ({ ...f, rollNumber: e.target.value.toUpperCase() }))
                    }
                    placeholder="e.g. FA26-BCS-210"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    University Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={studentForm.email}
                    onChange={(e) => setStudentForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="fa26-bcs-210@student.cite.test"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    {studentModal === 'add' ? 'Password *' : 'New Password (optional)'}
                  </label>
                  <input
                    type="text"
                    required={studentModal === 'add'}
                    minLength={6}
                    value={studentForm.password}
                    onChange={(e) => setStudentForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder={
                      studentModal === 'add' ? 'Min 6 chars (e.g. Student@123)' : 'Leave blank to keep'
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Semester
                  </label>
                  <select
                    value={studentForm.semester}
                    onChange={(e) =>
                      setStudentForm((f) => ({ ...f, semester: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Program
                  </label>
                  <select
                    value={studentForm.program}
                    onChange={(e) => setStudentForm((f) => ({ ...f, program: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                  >
                    <option value="BCS">BCS (Computer Science)</option>
                    <option value="BSE">BSE (Software Engineering)</option>
                    <option value="BAI">BAI (Artificial Intelligence)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                    Challan Status
                  </label>
                  <select
                    value={studentForm.feeStatus}
                    onChange={(e) => setStudentForm((f) => ({ ...f, feeStatus: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                  >
                    <option value="generated">Unpaid (Generated)</option>
                    <option value="paid">Paid (Generates 8-char code)</option>
                    {studentModal === 'edit' && <option value="rejected">Rejected</option>}
                  </select>
                </div>

                {studentModal === 'add' ? (
                  <div>
                    <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                      Tuition Challan (PKR)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      value={studentForm.feeAmount}
                      onChange={(e) =>
                        setStudentForm((f) => ({ ...f, feeAmount: Number(e.target.value) }))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm font-mono"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={studentForm.department}
                      onChange={(e) =>
                        setStudentForm((f) => ({ ...f, department: e.target.value }))
                      }
                      className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                    />
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={studentForm.feeDefaulter}
                  onChange={(e) =>
                    setStudentForm((f) => ({ ...f, feeDefaulter: e.target.checked }))
                  }
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span>Mark as prior-term Fee Defaulter (blocks registration)</span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStudentModal(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingStudent
                    ? 'Saving...'
                    : studentModal === 'add'
                    ? 'Create Student'
                    : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT TEACHER MODAL */}
      {teacherModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-base font-bold">
                {teacherModal === 'add' ? 'Add New Faculty / Teacher' : 'Edit Teacher Account'}
              </h2>
              <button
                type="button"
                onClick={() => setTeacherModal(null)}
                className="p-1.5 rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  Faculty Name *
                </label>
                <input
                  type="text"
                  required
                  value={teacherForm.name}
                  onChange={(e) => setTeacherForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Dr. Kamran Majeed"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  Staff / Faculty ID *
                </label>
                <input
                  type="text"
                  required
                  value={teacherForm.rollNumber}
                  onChange={(e) =>
                    setTeacherForm((f) => ({ ...f, rollNumber: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g. TCH-002"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  University Email *
                </label>
                <input
                  type="email"
                  required
                  value={teacherForm.email}
                  onChange={(e) => setTeacherForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="kamran.majeed@faculty.cite.test"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={teacherForm.department}
                  onChange={(e) => setTeacherForm((f) => ({ ...f, department: e.target.value }))}
                  placeholder="Computer Science"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1">
                  {teacherModal === 'add' ? 'Password *' : 'New Password (optional)'}
                </label>
                <input
                  type="text"
                  required={teacherModal === 'add'}
                  minLength={6}
                  value={teacherForm.password}
                  onChange={(e) => setTeacherForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder={
                    teacherModal === 'add' ? 'Min 6 chars (e.g. Teacher@123)' : 'Leave blank to keep'
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTeacherModal(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTeacher}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingTeacher
                    ? 'Saving...'
                    : teacherModal === 'add'
                    ? 'Create Teacher'
                    : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Remove {deleteTarget.type === 'student' ? 'Student' : 'Faculty Member'}?
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Are you sure you want to remove{' '}
              <strong className="text-[var(--text-primary)]">{deleteTarget.name}</strong> (
              <span className="font-mono">{deleteTarget.rollNumber}</span>)?
              {deleteTarget.type === 'student'
                ? ' Any active course seats held by this student will be released.'
                : ''}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Removing...' : 'Yes, Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
