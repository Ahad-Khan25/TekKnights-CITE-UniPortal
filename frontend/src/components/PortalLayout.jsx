import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  ListPlus,
  BookOpen,
  CalendarDays,
  FileQuestion,
  Award,
  SlidersHorizontal,
  CalendarClock,
  FileSpreadsheet,
  GraduationCap,
  LogOut,
  Menu,
  X,
  Bell,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../api/client';

const NAV_BY_ROLE = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/fees', label: 'Fee & Challan', icon: Receipt },
    { to: '/student/register', label: 'Course Registration', icon: ListPlus },
    { to: '/student/courses', label: 'My Courses', icon: BookOpen },
    { to: '/student/datesheet', label: 'My Date Sheet', icon: CalendarDays },
    { to: '/student/exams', label: 'Take Exam', icon: FileQuestion },
    { to: '/student/results', label: 'My Results', icon: Award },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/courses', label: 'Manage Courses', icon: BookOpen },
    { to: '/admin/challans', label: 'Challan Management', icon: Receipt },
    { to: '/admin/registration', label: 'Registration & Reports', icon: SlidersHorizontal },
    { to: '/admin/exams', label: 'Exams & Date Sheet', icon: CalendarClock },
    { to: '/admin/results', label: 'Publish Results', icon: FileSpreadsheet },
  ],
  teacher: [
    { to: '/teacher', label: 'Create Online Exam', icon: FileQuestion, end: true },
  ],
};

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const loadNotifications = useCallback(() => {
    if (user?.role !== 'student') return;
    api
      .get('/api/notifications/my')
      .then((res) => {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unread ?? res.unreadCount ?? 0);
      })
      .catch(() => {});
  }, [user?.role]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    loadNotifications();
  }, [location.pathname, user?.id, loadNotifications]);

  useEffect(() => {
    if (user?.role !== 'student') return undefined;
    const id = setInterval(loadNotifications, 30000);
    return () => clearInterval(id);
  }, [user?.role, loadNotifications]);

  const markRead = async (id) => {
    try {
      await api.patch(`/api/notifications/${id}/read`, {});
      loadNotifications();
    } catch {
      // ignore
    }
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex overflow-x-hidden">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Periwinkle / Soft Indigo Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 overflow-y-auto bg-gradient-to-b from-[#7E76D6] via-[#756CD0] to-[#685EC6] dark:from-[#1F1C47] dark:via-[#1B183E] dark:to-[#151332] text-white flex flex-col justify-between shadow-xl transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-2.5 py-2 mb-6">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[15px] font-bold leading-tight text-white tracking-tight">
                  COMSATS Portal
                </div>
                <div className="text-[11px] text-white/80 font-medium">
                  Abbottabad · {user?.role === 'admin' ? 'Admin' : user?.role === 'teacher' ? 'Faculty' : 'Student'}
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pill Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `group flex items-center gap-3.5 px-4 py-3 rounded-2xl text-[13.5px] transition-all duration-200 ${
                      isActive
                        ? 'bg-white text-[#5B50C6] dark:bg-white dark:text-[#2D2675] font-bold shadow-[0_8px_20px_rgba(25,18,80,0.18)] translate-x-0.5'
                        : 'text-white/90 font-medium hover:bg-white/14 hover:text-white hover:translate-x-1'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? 'text-[#685EC6] dark:text-[#4F46E5]' : 'text-white/85'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Secondary Verify Challan Link */}
          <div className="mt-6 pt-4 border-t border-white/15">
            <Link
              to="/verify-challan"
              className="group flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white/85 hover:bg-white/14 hover:text-white hover:translate-x-1 transition-all duration-200"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 group-hover:scale-110 transition-transform" />
              <span>Verify Challan</span>
            </Link>
          </div>
        </div>

        {/* Bottom User Profile & Logout */}
        <div className="p-4 border-t border-white/15 space-y-2.5 bg-black/8">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-white text-[#5B50C6] text-xs font-bold flex items-center justify-center shrink-0 shadow-xs">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{user?.name}</div>
              <div className="text-[11px] text-white/75 tabular-nums truncate">
                {user?.rollNumber}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white/90 hover:bg-white/18 hover:text-white transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header className="no-print sticky top-0 z-30 h-16 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] px-3.5 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-indigo-400 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#756CD0]/12 text-[#5B50C6] dark:text-indigo-300 text-xs font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#685EC6]" />
              Spring 2027
            </span>
            {user?.semester && (
              <span className="hidden sm:inline-block text-xs text-[var(--text-secondary)] font-medium truncate">
                Semester {user.semester} · {user.program || user.department}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Notifications Bell (Student) */}
            {user?.role === 'student' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    if (!notifOpen) loadNotifications();
                  }}
                  className="relative p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-indigo-400 transition-all cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-auto sm:mt-2 sm:w-96 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-3.5 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-subtle)]">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Notifications ({notifications.length})
                      </span>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                            {unreadCount} unread
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="sm:hidden p-1 text-[var(--text-secondary)]"
                          aria-label="Close notifications"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)] py-4 text-center">
                        No notifications yet. Waitlist promotions and date-sheet revisions appear here.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => !n.isRead && markRead(n.id)}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                              n.isRead
                                ? 'border-transparent bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                                : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/35 text-[var(--text-primary)] font-medium'
                            }`}
                          >
                            <p>{n.message}</p>
                            <span className="block text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">
                              {new Date(n.createdAt).toLocaleString('en-PK', {
                                timeZone: 'Asia/Karachi',
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-indigo-400 transition-all cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
