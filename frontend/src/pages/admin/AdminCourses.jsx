import React, { useState } from 'react';
import { useFetch } from '../../hooks/useFetch';
import { api } from '../../api';
import { Badge, Button, ErrorState, Modal, Pagination, Skeleton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AdminCourses() {
  const toast = useToast();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useFetch(
    () => api(`/admin/courses?search=${encodeURIComponent(search)}&page=${page}&limit=12`),
    [search, page]
  );

  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [form, setForm] = useState({
    id: null,
    code: '',
    title: '',
    creditHours: 3,
    semester: 6,
    department: 'Computing',
    totalSeats: 40,
    enrolledCount: 0,
  });
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setForm({
      id: null,
      code: '',
      title: '',
      creditHours: 3,
      semester: 6,
      department: 'Computing',
      totalSeats: 40,
      enrolledCount: 0,
    });
    setModalMode('add');
  };

  const openEdit = (c) => {
    setForm({
      id: c.id,
      code: c.code,
      title: c.title,
      creditHours: c.creditHours,
      semester: c.semester,
      department: c.department || 'Computing',
      totalSeats: c.totalSeats,
      enrolledCount: c.enrolledCount,
    });
    setModalMode('edit');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalMode === 'add') {
        await api('/admin/courses', {
          method: 'POST',
          body: {
            code: form.code,
            title: form.title,
            creditHours: Number(form.creditHours),
            semester: Number(form.semester),
            department: form.department,
            totalSeats: Number(form.totalSeats),
          },
        });
        toast.success(`Course ${form.code.toUpperCase()} added.`);
      } else {
        await api(`/admin/courses/${form.id}`, {
          method: 'PATCH',
          body: {
            title: form.title,
            creditHours: Number(form.creditHours),
            totalSeats: Number(form.totalSeats),
          },
        });
        toast.success(`Course ${form.code} updated.`);
      }
      setModalMode(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manage Courses</h1>
          <p className="text-sm text-slate-600">Add courses, update titles, credits and seat capacity</p>
        </div>
        <Button onClick={openAdd}>+ Add Course</Button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput);
          }}
          className="mb-4 flex gap-2"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter by course code or title…"
            className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </form>

        {loading ? (
          <Skeleton rows={6} />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Code</th>
                    <th className="py-2 pr-4">Title</th>
                    <th className="py-2 pr-4">Sem</th>
                    <th className="py-2 pr-4">Cr</th>
                    <th className="py-2 pr-4">Enrolled / Seats</th>
                    <th className="py-2 pr-4">Waitlist</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-4 font-mono font-semibold text-indigo-700">{c.code}</td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{c.title}</td>
                      <td className="py-2.5 pr-4">{c.semester}</td>
                      <td className="py-2.5 pr-4">{c.creditHours}</td>
                      <td className="py-2.5 pr-4">
                        <span className="font-semibold">{c.enrolledCount}</span> / {c.totalSeats}{' '}
                        <Badge color={c.remainingSeats === 0 ? 'red' : 'green'}>
                          {c.remainingSeats} left
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4">{c.waitlisted || 0}</td>
                      <td className="py-2.5 text-right">
                        <Button variant="secondary" onClick={() => openEdit(c)}>
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
          </>
        )}
      </div>

      <Modal
        open={!!modalMode}
        title={modalMode === 'add' ? 'Add New Course' : `Edit ${form.code}`}
        onClose={() => setModalMode(null)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          {modalMode === 'add' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Code (e.g. CSC499)</label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Semester (1–8)</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  required
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700">Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Credit Hours</label>
              <input
                type="number"
                min={1}
                max={6}
                required
                value={form.creditHours}
                onChange={(e) => setForm({ ...form, creditHours: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Total Seats {modalMode === 'edit' && `(min ${form.enrolledCount})`}
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                required
                value={form.totalSeats}
                onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="secondary" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Course
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
