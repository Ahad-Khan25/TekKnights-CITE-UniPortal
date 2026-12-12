import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth, homeForRole } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Ayesha (Sem 6, Paid)', roll: 'FA24-BCS-001', pass: 'Student@123' },
  { label: 'Hamza (Sem 6, Paid)', roll: 'FA24-BCS-002', pass: 'Student@123' },
  { label: 'Sana (Sem 6, Unpaid)', roll: 'FA24-BCS-003', pass: 'Student@123' },
  { label: 'Bilal (Sem 6, 17 Cr)', roll: 'FA24-BAI-002', pass: 'Student@123' },
  { label: 'Maryam (Sem 4, Closed)', roll: 'FA25-BCS-001', pass: 'Student@123' },
  { label: 'Admin Officer', roll: 'ADMIN-001', pass: 'Admin@123' },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(identifier, password);
      toast.success(`Welcome, ${u.name}`);
      navigate(homeForRole(u.role), { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            CITE 2026
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Smart Registration &amp; Fee Portal</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in with your roll number or email</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Roll Number or Email
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. FA24-BCS-001 or admin@cite.test"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full">
            Sign In
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link
            to="/verify-challan"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
          >
            Verify a Fee Challan (Public) →
          </Link>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Quick Demo Accounts (click to fill)
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.roll}
                type="button"
                onClick={() => {
                  setIdentifier(d.roll);
                  setPassword(d.pass);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-left text-xs hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
              >
                <div className="font-semibold text-slate-800">{d.roll}</div>
                <div className="text-[11px] text-slate-500">{d.label}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
