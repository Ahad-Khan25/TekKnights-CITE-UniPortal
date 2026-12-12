import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, fmtDateTime } from '../api';

const STUDENT_LINKS = [
  { to: '/student', label: 'Dashboard', end: true },
  { to: '/student/fees', label: 'Fee & Challan' },
  { to: '/student/register', label: 'Course Registration' },
  { to: '/student/courses', label: 'My Courses' },
  { to: '/student/datesheet', label: 'My Date Sheet' },
  { to: '/student/exams', label: 'Take Exam' },
  { to: '/student/results', label: 'My Results' },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/courses', label: 'Manage Courses' },
  { to: '/admin/challans', label: 'Challan Management' },
  { to: '/admin/registration', label: 'Registration & Reports' },
  { to: '/admin/exams', label: 'Exams & Date Sheet' },
  { to: '/admin/results', label: 'Publish Results' },
];

const TEACHER_LINKS = [{ to: '/teacher', label: 'Create Online Exam', end: true }];

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const res = await api('/notifications/my');
      setItems(res.notifications || []);
      setUnread(res.unread || 0);
    } catch {
      /* ignore background poll failure */
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [refresh]);

  const markRead = async (n) => {
    if (n.isRead) return;
    try {
      await api(`/notifications/${n.id}/read`, { method: 'PATCH' });
      refresh();
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) refresh();
        }}
        className="relative rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
        aria-label="Notifications"
      >
        Notifications
        {unread > 0 && (
          <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Notifications
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-slate-400 hover:text-slate-700"
            >
              Close
            </button>
          </div>
          {items.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {items.map((n) => (
                <li
                  key={n.id}
                  onClick={() => markRead(n)}
                  className={`cursor-pointer rounded p-2 text-xs ${
                    n.isRead ? 'text-slate-600' : 'bg-indigo-50/70 font-medium text-slate-900'
                  }`}
                >
                  <p>{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{fmtDateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function RoleShell({ title, links, showBell = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 md:hidden"
              aria-label="Toggle menu"
            >
              ☰ Menu
            </button>
            <div>
              <span className="text-base font-bold text-indigo-700">CITE UniPortal</span>
              <span className="ml-2 hidden rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 sm:inline">
                {title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/verify-challan"
              className="hidden text-xs font-medium text-indigo-600 hover:underline sm:inline"
            >
              Verify Challan
            </Link>
            {showBell && <NotificationBell />}
            <div className="hidden text-right sm:block">
              <div className="text-xs font-semibold text-slate-900">{user?.name}</div>
              <div className="text-[11px] text-slate-500">{user?.rollNumber}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside
          className={`no-print ${
            menuOpen ? 'block' : 'hidden'
          } w-full border-b border-slate-200 bg-white p-4 md:block md:w-60 md:shrink-0 md:border-b-0 md:border-r md:min-h-[calc(100vh-57px)]`}
        >
          <div className="mb-3 border-b border-slate-100 pb-3 sm:hidden">
            <div className="text-sm font-semibold text-slate-900">{user?.name}</div>
            <div className="text-xs text-slate-500">{user?.rollNumber}</div>
          </div>
          <nav className="space-y-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <Link
              to="/verify-challan"
              onClick={() => setMenuOpen(false)}
              className="mt-3 block rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 sm:hidden"
            >
              Public Challan Verifier →
            </Link>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function StudentLayout() {
  return <RoleShell title="Student Portal" links={STUDENT_LINKS} showBell />;
}

export function AdminLayout() {
  return <RoleShell title="Admin Portal" links={ADMIN_LINKS} />;
}

export function TeacherLayout() {
  return <RoleShell title="Teacher Portal" links={TEACHER_LINKS} />;
}
