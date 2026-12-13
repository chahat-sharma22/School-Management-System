"use client";

import React, { useEffect, useState } from 'react';
import { trytonApiCall } from '@/lib/utils';
import { MdOutlineSwapHoriz } from 'react-icons/md';
import Modal from '@/shared/core/Modal';

interface Student {
  id: number;
  name: string;
  admission_no: string;
  class_name: string;
  class_id: number;
  section_id: number;
  section_name: string;
  photo_url?: string;
}

interface ParentStudentSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStudentSwitch: (studentId: number) => void;
}

export default function ParentStudentSwitcherModal({ 
  isOpen, 
  onClose, 
  onStudentSwitch 
}: ParentStudentSwitcherModalProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<number | null>(null);
  const [currentStudentId, setCurrentStudentId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchChildren();
    }
  }, [isOpen]);

  useEffect(() => {
    const studentId = localStorage.getItem('student');
    setCurrentStudentId(studentId ? Number(studentId) : null);
  }, []);

  const fetchChildren = async () => {
    setLoading(true);
    try {
      const userId = localStorage.getItem('userId');
      const userRaw = localStorage.getItem('user');
      const user = userRaw ? JSON.parse(userRaw) : null;
      
      if (!user) {
        setLoading(false);
        return;
      }

      const parentId = user?.["parent."]?.id ?? user?.parent ?? localStorage.getItem("parentId");
      
      if (!parentId) {
        setLoading(false);
        return;
      }

      const payload = {
        method: "model.school.dashboard.student.get_student_with_parents",
        params: [null, Number(parentId), {}]
      };

      const response = await trytonApiCall(payload);
      
      if (response && Array.isArray(response.students_data)) {
        const formattedStudents = response.students_data
          .filter((stu: any) => stu.student?.id) // Filter out any students without ID
          .map((stu: any) => ({
            id: stu.student.id,
            name: stu.student.name || stu.student.first_name || 'Student',
            admission_no: stu.student.admission_no || '',
            class_name: stu.student.class || '',
            class_id: stu.student.class_id || '',
            section_name: stu.student.section || '',
            section_id: stu.student.section_id || '',
            photo_url: stu.student.photo_url
          }));
        setStudents(formattedStudents);
        
        // If no student is currently selected in localStorage, select the first student by default
        if (!currentStudentId && formattedStudents.length > 0) {
          const firstStudentId = formattedStudents[0].id;
          setSelectedStudent(firstStudentId);
          localStorage.setItem('student', String(firstStudentId));
          localStorage.setItem('studentId', String(firstStudentId));
          localStorage.setItem('classId', String(formattedStudents[0].class_id));
          localStorage.setItem('sectionId', String(formattedStudents[0].section_id));
          window.dispatchEvent(new CustomEvent("studentSwitched", {
            detail: { studentId: firstStudentId }
          }));
        } else {
          setSelectedStudent(currentStudentId);
        }
      }
    } catch (error) {
      // Handle error silently
    } finally {
      setLoading(false);
    }
  };

  const handleSwitch = () => {
    if (selectedStudent && selectedStudent !== currentStudentId) {
      localStorage.setItem('student', String(selectedStudent));
      localStorage.setItem('studentId', String(selectedStudent));
      localStorage.setItem('classId', String(students.find((s) => s.id === selectedStudent)?.class_id || ''));
      localStorage.setItem('sectionId', String(students.find((s) => s.id === selectedStudent)?.section_id || ''));
      onStudentSwitch(selectedStudent);
      onClose();
      
      window.dispatchEvent(new CustomEvent("studentSwitched", {
        detail: { studentId: selectedStudent }
      }));
      
      window.location.reload();
    }
  };

  if (!isOpen) return null;

  return (
    <Modal open={isOpen} onClose={onClose} title="Switch Class" width="max-w-md" height="auto">
      <div className="p-2">
        <div className="mb-3">
          <p className="text-sm text-gray-600">
            Select a student to view their dashboard and information.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No students found
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {students.map((student) => (
              <div
                key={student.id}
                onClick={() => setSelectedStudent(student.id)}
                className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                  selectedStudent === student.id
                    ? 'border-orange-600 bg-orange-50'
                    : 'border-gray-200 hover:border-orange-300'
                }`}
              >
                <div className="flex items-center space-x-3">
                  {student.photo_url ? (
                    <img
                      src={student.photo_url}
                      alt={student.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <span className="text-gray-600 text-base font-semibold">
                        {student.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-900 truncate">{student.name}</div>
                    <div className="text-xs text-gray-600 truncate">
                      {student.class_name && student.section_name 
                        ? `${student.class_name} - ${student.section_name}` 
                        : student.admission_no ? `Admission: ${student.admission_no}` : 'Student'}
                    </div>
                  </div>
                  {selectedStudent === student.id && (
                    <MdOutlineSwapHoriz className="text-orange-600 text-xl flex-shrink-0" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end space-x-3 mt-4 pt-3 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSwitch}
            disabled={!selectedStudent || selectedStudent === currentStudentId}
            className={`px-4 py-2 rounded-md transition ${
              selectedStudent && selectedStudent !== currentStudentId
                ? 'bg-orange-600 text-white hover:bg-orange-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Update
          </button>
        </div>
      </div>
    </Modal>
  );
}

