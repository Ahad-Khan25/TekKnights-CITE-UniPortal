import { useState } from 'react';
import {
  KeyRound,
  Mail,
  User,
  Lock,
  Eye,
  EyeOff,
  X,
  CheckCircle2,
  AlertCircle,
  Copy,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordModal({ initialIdentifier = '', onClose, onResetSuccess }) {
  const { toast } = useToast();

  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [rollOrStaffId, setRollOrStaffId] = useState(
    initialIdentifier && !initialIdentifier.includes('@') ? initialIdentifier.toUpperCase() : ''
  );
  const [email, setEmail] = useState(
    initialIdentifier && initialIdentifier.includes('@') ? initialIdentifier : ''
  );
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const [dispatchedPreview, setDispatchedPreview] = useState(null);
  const [adminRequestedNotice, setAdminRequestedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setAdminRequestedNotice('');
    if (!rollOrStaffId.trim() || !email.trim()) {
      setErrorMsg('Enter both your Roll Number / Staff ID and registered university email.');
      return;
    }

    setBusy(true);
    try {
      const res = await api.post('/api/auth/forgot-password', {
        identifier: rollOrStaffId.trim(),
        email: email.trim(),
      });
      setDispatchedPreview({
        code: res.resetCode,
        maskedEmail: res.maskedEmail,
        validMinutes: res.validMinutes || 30,
      });
      setCode(res.resetCode || '');
      setStep('reset');
      toast.success(res.message || 'Verification code generated');
    } catch (err) {
      setErrorMsg(err.message || 'Could not verify account details.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestAdminHelp = async () => {
    setErrorMsg('');
    const idVal = rollOrStaffId.trim() || email.trim();
    if (!idVal) {
      setErrorMsg('Enter your Roll Number / Staff ID (or email) first so Admin knows which account to reset.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/api/auth/forgot-password', {
        identifier: idVal,
        requestAdmin: true,
      });
      setAdminRequestedNotice(res.message);
      setStep('reset');
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit reset request.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const idVal = rollOrStaffId.trim() || email.trim();
    if (!idVal || !code.trim()) {
      setErrorMsg('Enter your Roll Number / Staff ID and the 8-character reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await api.post('/api/auth/reset-password', {
        identifier: idVal,
        code: code.trim(),
        newPassword,
      });
      toast.success(res.message || 'Password reset successful!');
      if (onResetSuccess) onResetSuccess(res.rollNumber || idVal);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#FBF9F7] dark:bg-[#221F27] border border-[#E3C49B]/60 dark:border-[#AF9AC9]/35 shadow-2xl overflow-hidden text-[var(--text-primary)]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#AF9AC9]/25 text-[#76599C] dark:text-[#E3C49B] flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold">Reset Your Password</h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {step === 'request'
                  ? 'Step 1 of 2 · Verify your identity'
                  : 'Step 2 of 2 · Enter code & choose new password'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E9E3DE] dark:bg-[#2C2833] border border-[#DAD0C6] dark:border-[#3A3342] text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep('request');
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all ${
                step === 'request'
                  ? 'bg-[#FBF9F7] dark:bg-[#3A3346] text-[#6E5394] dark:text-[#E3C49B] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              1. Get Reset Code
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep('reset');
              }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all ${
                step === 'reset'
                  ? 'bg-[#FBF9F7] dark:bg-[#3A3346] text-[#6E5394] dark:text-[#E3C49B] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              2. Have a Code
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-200 flex items-start gap-2 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleSendResetCode} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Roll Number or Staff ID
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={rollOrStaffId}
                    onChange={(e) => setRollOrStaffId(e.target.value.toUpperCase())}
                    placeholder="e.g. FA24-BCS-001 or TCH-001"
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] text-xs sm:text-sm font-mono focus:outline-none focus:border-[#76599C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Registered University Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. fa24-bcs-001@student.cite.test"
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] text-xs sm:text-sm focus:outline-none focus:border-[#76599C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-xl bg-gradient-to-r from-[#8D73B4] to-[#6E5394] hover:from-[#7C62A5] hover:to-[#5C4380] text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Verifying...' : 'Send Verification Code →'}
              </button>

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                <span>Forgot your university email?</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRequestAdminHelp}
                  className="font-bold text-[#76599C] dark:text-[#E3C49B] hover:underline cursor-pointer"
                >
                  Request Code from Admin
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              {/* Simulated Email Dispatch Preview */}
              {dispatchedPreview?.code && (
                <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Simulated Campus Email ({dispatchedPreview.maskedEmail})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(dispatchedPreview.code);
                        setCode(dispatchedPreview.code);
                        toast.success('Reset code copied');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    One-time reset code (expires in {dispatchedPreview.validMinutes} mins):{' '}
                    <strong className="font-mono text-sm text-[var(--text-primary)] tracking-wider">
                      {dispatchedPreview.code}
                    </strong>
                  </div>
                </div>
              )}

              {adminRequestedNotice && (
                <div className="p-3 rounded-2xl bg-[#E3C49B]/30 border border-[#A5937B]/50 text-xs text-[var(--text-primary)]">
                  {adminRequestedNotice}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Roll Number / Staff ID (or Email)
                </label>
                <input
                  type="text"
                  required
                  value={rollOrStaffId}
                  onChange={(e) => setRollOrStaffId(e.target.value)}
                  placeholder="FA24-BCS-001 or TCH-001"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] text-xs sm:text-sm font-mono focus:outline-none focus:border-[#76599C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  8-Character Reset Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="XXXXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] text-sm font-mono tracking-widest uppercase focus:outline-none focus:border-[#76599C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full h-10 pl-10 pr-10 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] text-xs sm:text-sm focus:outline-none focus:border-[#76599C]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F2EDE7] dark:bg-[#1A171F] border border-[#DAD0C6] dark:border-[#3A3342] text-xs sm:text-sm focus:outline-none focus:border-[#76599C]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-xl bg-gradient-to-r from-[#8D73B4] to-[#6E5394] hover:from-[#7C62A5] hover:to-[#5C4380] text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Resetting Password...' : 'Set New Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
