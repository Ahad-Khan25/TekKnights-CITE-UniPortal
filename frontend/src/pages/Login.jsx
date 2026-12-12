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
import BrandLogo from '../components/BrandLogo';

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
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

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

  const handleMouseMove = (e) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    setParallax({ x: nx * -14, y: ny * -10 });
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
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between p-4 sm:p-6 lg:p-10"
    >
      {/* FULL-SCREEN ATTACHED COMSATS ABBOTTABAD CAMPUS PHOTO */}
      <div className="fixed inset-0 z-0 overflow-hidden bg-[#2B2727]">
        <div
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.03)`,
          }}
        >
          <img
            src="/cui-campus-login.jpg"
            alt="COMSATS University Islamabad, Abbottabad Campus"
            className="w-full h-full object-cover object-center animate-campus-pan"
          />
        </div>

        {/* Warm Golden-Hour & Charcoal Contrast Vignette */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#241E26]/78 via-[#2B242D]/42 to-[#1E1920]/58 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1D1820]/80 via-transparent to-[#1D1820]/35 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#E3C49B]/25 blur-3xl animate-sunbeam pointer-events-none"
          aria-hidden="true"
        />
      </div>

      {/* Top Floating Navigation Bar */}
      <header className="relative z-20 w-full max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-all"
        >
          <span>← Portal Overview</span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-black/35 backdrop-blur-md border border-[#E3C49B]/35 text-white text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <MapPin className="w-3.5 h-3.5 text-[#E3C49B]" />
            <span>Abbottabad Campus · Spring 2027</span>
          </div>

          <Link
            to="/verify-challan"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#E3C49B] hover:bg-[#d8b78c] text-[#2B2727] text-xs font-bold shadow-md transition-all"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-[#5E4883]" />
            <span>Verify Challan</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/20 text-white cursor-pointer transition-all"
            title="Toggle Dark / Light Mode"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Over Full-Screen Campus Backdrop */}
      <main className="relative z-10 w-full max-w-7xl mx-auto my-6 lg:my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        {/* Left Frosted Warm-Alabaster Sign-In Card */}
        <div className="lg:col-span-5 xl:col-span-5 animate-card-reveal rounded-3xl bg-[#FBF9F7]/94 dark:bg-[#221F27]/93 backdrop-blur-xl border border-[#E3C49B]/55 dark:border-[#AF9AC9]/30 shadow-[0_28px_72px_rgba(18,14,22,0.52)] p-6 sm:p-9 text-[var(--text-primary)]">
          <div className="space-y-5 animate-fade-up-1">
            <Link to="/" className="group inline-block">
              <BrandLogo
                size="md"
                subtitle="COMSATS Abbottabad · Smart Portal"
              />
            </Link>

            {/* Role Separation Pill Switch */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#E9E3DE] dark:bg-[#2C2833] border border-[#DAD0C6] dark:border-[#3A3342]">
              <button
                type="button"
                onClick={() => switchPortalMode('student')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                  portalMode === 'student'
                    ? 'bg-[#FBF9F7] dark:bg-[#3A3346] text-[#6E5394] dark:text-[#E3C49B] shadow-sm'
                    : 'text-[#666161] dark:text-[#C2BAB3] hover:text-[var(--text-primary)]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Student Portal</span>
              </button>
              <button
                type="button"
                onClick={() => switchPortalMode('staff')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                  portalMode === 'staff'
                    ? 'bg-[#FBF9F7] dark:bg-[#3A3346] text-[#6E5394] dark:text-[#E3C49B] shadow-sm'
                    : 'text-[#666161] dark:text-[#C2BAB3] hover:text-[var(--text-primary)]'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Admin &amp; Faculty</span>
              </button>
            </div>
          </div>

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
                  <User className="w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[#76599C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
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
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] hover:border-[#A5937B] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] tabular-nums focus:outline-none focus:border-[#76599C] focus:bg-[var(--bg-surface)] focus:ring-3 focus:ring-[#AF9AC9]/30 transition-all"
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
                  <Lock className="w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[#76599C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors" />
                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 pl-10 pr-11 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] hover:border-[#A5937B] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#76599C] focus:bg-[var(--bg-surface)] focus:ring-3 focus:ring-[#AF9AC9]/30 transition-all"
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
                    className="w-4 h-4 rounded accent-[#76599C] cursor-pointer"
                  />
                  <span>Keep me signed in</span>
                </label>
                <span className="text-xs font-semibold text-[#A5937B]">Spring 2027</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group w-full h-11 rounded-xl bg-gradient-to-r from-[#8D73B4] to-[#6E5394] hover:from-[#7C62A5] hover:to-[#5C4380] disabled:opacity-60 text-white text-sm font-semibold shadow-[0_8px_22px_-4px_rgba(110,83,148,0.5)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 mt-2"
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
              className="font-bold text-[#76599C] dark:text-[#E3C49B] hover:underline inline-flex items-center gap-1 group"
            >
              <span>Verify a Challan</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Right Campus Caption Floating Over Full-Screen Campus View */}
        <div className="lg:col-span-7 flex flex-col items-start lg:items-end justify-end">
          <div className="max-w-lg p-5 sm:p-6 rounded-3xl bg-black/42 backdrop-blur-md border border-[#E3C49B]/35 text-white shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E3C49B]/20 border border-[#E3C49B]/40 text-[#E3C49B] text-[11px] font-bold uppercase tracking-wider mb-2.5">
              <span>UniAxis · COMSATS Abbottabad</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight leading-snug">
              Smart Registration &amp; Fee Verification Portal
            </h2>
            <p className="text-xs sm:text-sm text-[#E9E3DE]/90 mt-1.5 leading-relaxed">
              Fair atomic seat allocation, tamper-proof 8-character fee challan verification, and clash-free examination schedules.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full max-w-7xl mx-auto text-center lg:text-right text-[11px] text-white/75">
        UniAxis · COMSATS University Islamabad, Abbottabad Campus · CITE 2026
      </footer>
    </div>
  );
}
