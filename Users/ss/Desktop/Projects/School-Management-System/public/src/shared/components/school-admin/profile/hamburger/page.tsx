'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStaff, Staff, Class, Section, Student } from '@/shared/components/school-admin/profile/Services/staffRoles';
import { useTranslation } from "react-i18next";

interface StaffSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function StaffSidebar({ isOpen, onClose }: StaffSidebarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const validStaffRoles = ['IT Admin', 'Teacher', 'Accountant', 'Receptionist', 'Librarian'];
  const roleFromParams = validStaffRoles.includes(searchParams.get('role') || '') 
    ? searchParams.get('role') || 'IT Admin'
    : searchParams.get('role') === 'student' 
    ? 'student' 
    : 'IT Admin';
  const classIdFromParams = searchParams.get('class');
  const sectionIdFromParams = searchParams.get('section');

  const [activeRole, setActiveRole] = useState(roleFromParams);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(
    classIdFromParams ? parseInt(classIdFromParams) : null
  );
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(
    sectionIdFromParams ? parseInt(sectionIdFromParams) : null
  );

  const { staffData, classData, sectionData, studentData, loading, error } = useStaff(
    activeRole,
    selectedClassId,
    selectedSectionId
  );

  useEffect(() => {
    if (!searchParams.toString()) {
      setActiveRole('IT Admin');
      const params = new URLSearchParams();
      params.set('role', 'IT Admin');
      router.replace(`/school-admin/profile?${params.toString()}`);
    }
  }, [searchParams, router]);

  const selectedClassName = classData.find(c => c.id === selectedClassId)?.name || '';
  const selectedSectionName = sectionData.find(s => s.id === selectedSectionId)?.name || '';

  const handleStaffClick = (member: Staff) => {
    const params = new URLSearchParams(searchParams);
    params.set('role', activeRole);
    params.set('id', member.id.toString());
    router.push(`/school-admin/profile?${params.toString()}`);
    onClose();
  };

  const handleClassClick = (classItem: Class) => {
    setSelectedClassId(classItem.id);
    setSelectedSectionId(null);
  };

  const handleSectionClick = (section: Section) => {
    setSelectedSectionId(section.id);
  };

  const handleStudentClick = (student: Student) => {
    const params = new URLSearchParams(searchParams);
    params.set('role', activeRole);
    params.set('class', selectedClassId!.toString());
    params.set('section', selectedSectionId!.toString());
    params.set('id', student.id.toString());
    router.push(`/school-admin/profile?${params.toString()}`);
    onClose();
  };

  const handleRoleClick = (role: string) => {
    setActiveRole(role);
    setSelectedClassId(null);
    setSelectedSectionId(null);
    const params = new URLSearchParams(searchParams);
    params.set('role', role);
    router.push(`/school-admin/profile?${params.toString()}`);
  };

  if (!isOpen) return null;

  const isStudentView = activeRole === 'student' && selectedClassId;

  return (
    <div className="w-80 h-screen bg-white shadow-lg flex flex-col">
      <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
        <h2 className="text-white text-lg font-semibold bg-[#4E99AD] px-3 py-1 rounded">
          {isStudentView
            ? selectedClassName || t("studentInformation.profileDetail.Students")
            : activeRole === 'student'
            ? 'Students'
            : 'Staff'}
        </h2>
        <X
          className="w-5 h-5 text-gray-500 cursor-pointer hover:text-gray-700"
          onClick={onClose}
        />
      </div>

      {!isStudentView && activeRole !== 'student' && (
        <div className="flex bg-gray-700 px-2 py-2 gap-2 overflow-x-auto flex-nowrap">
          {validStaffRoles.map((role) => (
            <button
              key={role}
              onClick={() => handleRoleClick(role)}
              className={`flex-none px-3 py-2 rounded text-sm font-medium transition-colors ${
                activeRole === role
                  ? 'bg-gray-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      )}

      {isStudentView && selectedClassId && (
        <div className="px-6 py-2 bg-gray-50 border-b border-gray-200">
          <div className="text-xs text-gray-500 flex items-center gap-1 mb-2">
            <span>{t("studentInformation.profileDetail.Students")}</span>
            <span>&gt;</span>
            <span className="font-medium text-gray-800">{selectedClassName}</span>
          </div>
          {sectionData.length > 0 ? (
            <div className="flex bg-gray-700 px-2 py-2 gap-2 overflow-x-auto flex-nowrap">
              {sectionData.map((section: Section) => (
                <button
                  key={section.id}
                  onClick={() => handleSectionClick(section)}
                  className={`flex-none px-3 py-2 rounded text-sm font-medium transition-colors ${
                    selectedSectionId === section.id
                      ? 'bg-gray-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {section.name}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-500">{t("studentInformation.profileDetail.No sections available")}</div>
          )}
        </div>
      )}

      {isStudentView && selectedClassId && selectedSectionId && (
        <div className="px-6 py-2 bg-gray-50 border-b border-gray-200">
          <div className="text-xs text-gray-500 flex items-center gap-1">
            <span>{t("studentInformation.profileDetail.Students")}</span>
            <span>&gt;</span>
            <span className="font-medium text-gray-800">{selectedClassName}</span>
            <span>&gt;</span>
            <span className="font-medium text-gray-800">{selectedSectionName}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col px-6 py-4 overflow-hidden max-h-full">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
            {t("studentInformation.profileDetail.Loading...")}
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center text-red-500 text-sm">
            {error}
          </div>
        ) : isStudentView ? (
          // Simplified Student View: Students
          selectedClassId && selectedSectionId ? (
            // Display students for selected section
            studentData.length > 0 ? (
              <div>
                <div className="mb-3 pb-2 border-b border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-800">
                    {t("studentInformation.profileDetail.Students")} ({studentData.length})
                  </h3>
                </div>
                <table className="w-full text-left">
                  <tbody>
                    {studentData.map((student: Student) => (
                      <tr
                        key={student.id}
                        className="border-b border-gray-100 cursor-pointer hover:bg-gray-50"
                        onClick={() => handleStudentClick(student)}
                      >
                        <td className="py-2">
                          <div className="w-8 h-8 rounded-full bg-[#4E99AD]/10 flex items-center justify-center text-lg">
                            👤
                          </div>
                        </td>
                        <td className="py-2 text-sm text-gray-800">
                          {student.firstName} {student.lastName}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                {t("studentInformation.profileDetail.No students available")}
              </div>
            )
          ) : selectedClassId ? (
            // Display sections if no section selected (but class is selected)
            <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
              {t("studentInformation.profileDetail.Select a section to view students")}
            </div>
          ) : (
            // Display classes if no class selected
            classData.length > 0 ? (
              <div>
                <div className="mb-3 pb-2 border-b border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-800">
                    {t("studentInformation.profileDetail.Classes")} ({classData.length})
                  </h3>
                </div>
                <table className="w-full text-left">
                  <tbody>
                    {classData.map((classItem: Class) => (
                      <tr
                        key={classItem.id}
                        className="border-b border-gray-100 cursor-pointer hover:bg-gray-50"
                        onClick={() => handleClassClick(classItem)}
                      >
                        <td className="py-2">
                          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-lg">
                            📚
                          </div>
                        </td>
                        <td className="py-2 text-sm text-gray-800">{classItem.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                {t("studentInformation.profileDetail.No classes available")}
              </div>
            )
          )
        ) : (
          // Original Staff View
          staffData.length > 0 ? (
            <table className="w-full text-left">
              <tbody>
                {staffData.map((member: Staff) => (
                  <tr
                    key={member.id}
                    className="border-b border-gray-100 cursor-pointer hover:bg-gray-50"
                    onClick={() => handleStaffClick(member)}
                  >
                    <td className="py-2">
                      <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-xl">
                        {member.attachmentUrl ? (
                          <img
                            src={member.attachmentUrl}
                            alt={`${member.firstName} ${member.lastName}`}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          '👤'
                        )}
                      </div>
                    </td>
                    <td className="py-2 text-sm text-gray-800">
                      {member.firstName} {member.lastName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
              {t("studentInformation.profileDetail.No staff members available")}
            </div>
          )
        )}
      </div>

      {/* Counter */}
      <div className="px-6 py-4 text-center text-xs text-gray-500">
        {isStudentView && selectedClassId && selectedSectionId
          ? `${studentData.length} ${t("studentInformation.profileDetail.student")}${studentData.length !== 1 ? 's' : ''}`
          : isStudentView && selectedClassId
          ? `${sectionData.length} section${sectionData.length !== 1 ? 's' : ''}`
          : activeRole === 'student'
          ? `${classData.length} class${classData.length !== 1 ? 'es' : ''}`
          : `${staffData.length} staff member${staffData.length !== 1 ? 's' : ''}`}
      </div>
    </div>
  );
}