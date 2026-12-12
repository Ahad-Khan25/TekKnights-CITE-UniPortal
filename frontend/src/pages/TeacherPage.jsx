import React from 'react';
import CreateOnlineExam from '../components/CreateOnlineExam';

export default function TeacherPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Faculty Exam Authoring</h1>
        <p className="text-sm text-slate-600">Create timed online MCQ exams for university courses</p>
      </div>
      <CreateOnlineExam />
    </div>
  );
}
