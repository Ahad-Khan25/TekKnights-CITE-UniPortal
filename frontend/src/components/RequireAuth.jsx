import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth, homeForRole } from '../context/AuthContext';

export function RequireAuth({ role, children }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  const allowed = Array.isArray(role) ? role : [role];
  if (role && !allowed.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-xl font-bold text-red-700">
            !
          </div>
          <h1 className="mt-3 text-xl font-bold text-slate-900">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account ({user.rollNumber}, role: <span className="font-semibold">{user.role}</span>) does not have permission to open this page.
          </p>
          <Link
            to={homeForRole(user.role)}
            className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }
  return children;
}
