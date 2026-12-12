import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  FileCheck2,
  AlertCircle,
  Sun,
  Moon,
  Shield,
  GraduationCap,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function Login({ defaultMode }) {
  const location = useLocation();
  const initialPortal =
    defaultMode || (location.pathname.includes('admin') ? 'staff' : 'student');

  const [portalMode, setPortalMode] = useState(initialPortal);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [imgSrc, setImgSrc] = useState('/cui-campus-hd.jpg');

  const [parallax, setParallax] = useState({ x: 0, y: 0, hovered: false });

  const { user, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  if (user) {
    const dest =
      user.role === 'admin' ? '/admin' : user.role === 'teacher' ? '/teacher' : '/student';
    return <Navigate to={dest} replace />;
  }

  const switchPortalMode = (nextMode) => {
    setPortalMode(nextMode);
    setErrorMsg('');
    setIdentifier('');
    setPassword('');
  };

  const handlePhotoMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * -18, y: ny * -14, hovered: true });
  };

  const handlePhotoMouseLeave = () => {
    setParallax({ x: 0, y: 0, hovered: false });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const idVal = identifier.trim();
    const pwVal = password;
    if (!idVal || !pwVal) {
      setErrorMsg(
        portalMode === 'staff'
          ? 'Please enter your Staff ID or university email and password.'
          : 'Please enter your Roll Number or university email and password.'
      );
      setShakeKey((k) => k + 1);
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const loggedUser = await login(idVal, pwVal);
      if (portalMode === 'student' && loggedUser.role !== 'student') {
        setPortalMode('staff');
      }
      toast.success(`Welcome back, ${loggedUser.name}`);
      if (loggedUser.role === 'admin') navigate('/admin');
      else if (loggedUser.role === 'teacher') navigate('/teacher');
      else navigate('/student');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid credentials');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] relative flex flex-col justify-center items-center p-3.5 sm:p-6 lg:p-10 overflow-x-hidden">
      {/* Soft Ambient Portal Glows */}
      <div
        className="fixed -top-32 -left-24 w-96 h-96 rounded-full bg-[#756CD0]/18 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="fixed -bottom-32 -right-24 w-96 h-96 rounded-full bg-[#685EC6]/18 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Top Navigation Strip */}
      <div className="relative z-20 w-full max-w-[1080px] flex flex-wrap items-center justify-between gap-2 mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#685EC6] dark:hover:text-indigo-300 transition-all hover:-translate-x-0.5"
        >
          <span>← Portal Overview</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/verify-challan"
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#756CD0] text-xs font-semibold text-[var(--text-primary)] shadow-2xs hover:-translate-y-0.5 transition-all"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-[#685EC6] dark:text-indigo-400" />
            <span>Verify Challan</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#756CD0] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:-translate-y-0.5 transition-all cursor-pointer"
            title="Toggle Dark / Light Mode"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Split-Screen Login Card */}
      <div className="animate-card-reveal relative z-10 w-full max-w-[1080px] min-h-[560px] rounded-3xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[0_24px_64px_-12px_rgba(30,34,53,0.16)] dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.6)] grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Sign-In Form */}
        <div className="lg:col-span-5 p-5 sm:p-10 lg:p-11 flex flex-col justify-between bg-[var(--bg-surface)]">
          <div className="space-y-5 animate-fade-up-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#7E76D6] to-[#5B50C6] text-white flex items-center justify-center shadow-md shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)] leading-tight">
                  COMSATS University Islamabad
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Abbottabad Campus · Academic Portal
                </div>
              </div>
            </div>

            {/* Role Separation Pill Switch */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => switchPortalMode('student')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  portalMode === 'student'
                    ? 'bg-white dark:bg-[#232B42] text-[#5B50C6] dark:text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Student Portal</span>
              </button>
              <button
                type="button"
                onClick={() => switchPortalMode('staff')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  portalMode === 'staff'
                    ? 'bg-white dark:bg-[#232B42] text-[#5B50C6] dark:text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Admin &amp; Faculty</span>
              </button>
            </div>
          </div>

          {/* Form Body */}
          <div className="my-6">
            <div className="mb-5 animate-fade-up-2">
              <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {portalMode === 'staff' ? 'Staff & Admin Sign In' : 'Student Sign In'}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {portalMode === 'staff'
                  ? 'Access course management, challan verification, and date sheet controls.'
                  : 'Sign in with your Roll Number or university email to manage fees and courses.'}
              </p>
            </div>

            {errorMsg && (
              <div
                key={shakeKey}
                role="alert"
                className="animate-shake mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-200 flex items-center gap-2 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 animate-fade-up-3">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  {portalMode === 'staff' ? 'Staff ID or Email' : 'Roll Number or University Email'}
                </label>
                <div className="relative group">
                  <User className="w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[#685EC6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
                  <input
                    id="identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      portalMode === 'staff'
                        ? 'Enter Staff ID or university email'
                        : 'Enter Roll Number or university email'
                    }
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[#756CD0]/60 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] tabular-nums focus:outline-none focus:border-[#685EC6] focus:bg-[var(--bg-surface)] focus:ring-3 focus:ring-[#685EC6]/15 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative group">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[#685EC6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 pl-10 pr-11 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[#756CD0]/60 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#685EC6] focus:bg-[var(--bg-surface)] focus:ring-3 focus:ring-[#685EC6]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer transition-colors"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#685EC6] cursor-pointer"
                  />
                  <span>Keep me signed in</span>
                </label>
                <span className="text-xs text-[var(--text-muted)]">Spring 2027</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group w-full h-11 rounded-xl bg-gradient-to-r from-[#756CD0] to-[#5B50C6] hover:from-[#685EC6] hover:to-[#4E43B8] disabled:opacity-60 text-white text-sm font-semibold shadow-[0_8px_20px_-4px_rgba(91,80,198,0.45)] hover:shadow-[0_12px_26px_-4px_rgba(91,80,198,0.6)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer Link */}
          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)] animate-fade-up-4">
            <span>Public Fee Verification</span>
            <Link
              to="/verify-challan"
              className="font-semibold text-[#685EC6] dark:text-indigo-400 hover:underline inline-flex items-center gap-1 group"
            >
              <span>Verify a Challan</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* RIGHT PANEL: Crisp HD Animated & Interactive Campus Photo */}
        <div
          onMouseMove={handlePhotoMouseMove}
          onMouseLeave={handlePhotoMouseLeave}
          className="lg:col-span-7 relative min-h-[250px] sm:min-h-[300px] lg:min-h-full overflow-hidden bg-[#1E2235] group cursor-default"
        >
          <div
            className="absolute inset-0 transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(${
                parallax.hovered ? 1.04 : 1
              })`,
            }}
          >
            <img
              src={imgSrc}
              onError={() => {
                if (imgSrc !== '/cui-campus.jpg') setImgSrc('/cui-campus.jpg');
              }}
              alt="COMSATS University Islamabad, Abbottabad Campus"
              className="w-full h-full object-cover object-center animate-campus-pan"
            />
          </div>

          <div
            className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-300/25 blur-3xl animate-sunbeam pointer-events-none"
            aria-hidden="true"
          />

          <div
            className="absolute inset-0 bg-gradient-to-t from-[#131629]/85 via-[#131629]/15 to-transparent pointer-events-none transition-opacity duration-300 group-hover:opacity-95"
            aria-hidden="true"
          />

          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/35 group-hover:bg-black/50 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-sm transition-all duration-300 group-hover:-translate-y-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>Abbottabad Campus · Spring 2027</span>
            </div>
          </div>

          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 z-20">
            <div className="p-4 sm:p-5 rounded-2xl bg-black/35 group-hover:bg-black/48 backdrop-blur-md border border-white/15 text-white transition-all duration-300 group-hover:-translate-y-1 shadow-lg">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-indigo-200 mb-1">
                COMSATS University Islamabad · Abbottabad
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-tight leading-snug">
                Smart Registration &amp; Fee Verification Portal
              </h2>
              <p className="text-xs sm:text-sm text-white/85 mt-1 leading-relaxed">
                Fair atomic seat allocation, tamper-proof 8-character fee challan verification, and clash-free examination schedules.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
