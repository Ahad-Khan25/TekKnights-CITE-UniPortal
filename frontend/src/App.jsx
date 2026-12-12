import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, homeForRole } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RequireAuth } from './components/RequireAuth';
import { StudentLayout, AdminLayout, TeacherLayout } from './components/Layouts';

import LoginPage from './pages/LoginPage';
import VerifyChallanPage from './pages/VerifyChallanPage';
import NotFoundPage from './pages/NotFoundPage';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentFees from './pages/student/StudentFees';
import StudentRegister from './pages/student/StudentRegister';
import StudentCourses from './pages/student/StudentCourses';
import StudentDateSheet from './pages/student/StudentDateSheet';
import StudentExams from './pages/student/StudentExams';
import StudentTakeExam from './pages/student/StudentTakeExam';
import StudentResults from './pages/student/StudentResults';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCourses from './pages/admin/AdminCourses';
import AdminChallans from './pages/admin/AdminChallans';
import AdminRegistration from './pages/admin/AdminRegistration';
import AdminExams from './pages/admin/AdminExams';
import AdminResults from './pages/admin/AdminResults';

import TeacherPage from './pages/TeacherPage';

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(user.role)} replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/verify-challan" element={<VerifyChallanPage />} />

              <Route
                path="/student"
                element={
                  <RequireAuth role="student">
                    <StudentLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<StudentDashboard />} />
                <Route path="fees" element={<StudentFees />} />
                <Route path="register" element={<StudentRegister />} />
                <Route path="courses" element={<StudentCourses />} />
                <Route path="datesheet" element={<StudentDateSheet />} />
                <Route path="exams" element={<StudentExams />} />
                <Route path="exams/:id" element={<StudentTakeExam />} />
                <Route path="results" element={<StudentResults />} />
              </Route>

              <Route
                path="/admin"
                element={
                  <RequireAuth role="admin">
                    <AdminLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="courses" element={<AdminCourses />} />
                <Route path="challans" element={<AdminChallans />} />
                <Route path="registration" element={<AdminRegistration />} />
                <Route path="exams" element={<AdminExams />} />
                <Route path="results" element={<AdminResults />} />
              </Route>

              <Route
                path="/teacher"
                element={
                  <RequireAuth role="teacher">
                    <TeacherLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<TeacherPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
