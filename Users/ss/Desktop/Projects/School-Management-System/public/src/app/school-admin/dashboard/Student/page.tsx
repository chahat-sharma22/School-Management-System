"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { User as UserIcon } from "lucide-react";
import Panel from "@/components/ui/Panel";
import ProgressBar from "@/components/ui/ProgressBar";
import StatusBadge from "@/components/ui/StatusBadge";
import { useStudentDashboard } from "@/shared/hooks/useStudentDashboard";
import { useTranslation } from "react-i18next";

export default function StudentDashboardPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const {
    loading,
    studentName,
    welcomeName,
    attendancePct,
    subjects,
    nextClasses,
    tasks,
    teachers,
    visitors,
    books,
    notices,
    photoUrl,
    qrCodeUrl,
    barCodeUrl,
  } = useStudentDashboard();

  const handleNoticeClick = () => {
    router.push('/school-admin/communicate/notice-board');
  };

  const handleHomeworkClick = () => {
    router.push('/school-admin/homework/student-homework');
  };

  // data handled by useStudentDashboard

  return (
    <div className="min-h-screen w-full bg-gray-100 p-4">
      <div className="max-w-[1600px] mx-auto space-y-4">
        
        {/* Header Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Welcome Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 h-80 flex flex-col">
            <div className="flex gap-6 flex-1">
              <div className="flex-shrink-0">
                <div className={`w-32 h-32 rounded-lg overflow-hidden flex items-center justify-center border-2 border-gray-300 ${photoUrl ? 'bg-[#4E99AD]/10' : 'bg-[#A9A9A9]'}`}>
                  {photoUrl ? (
                    <img src={photoUrl} alt="Student" className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon className="w-20 h-20 text-white" />
                  )}
                </div>
              </div>
              
              <div className="flex-1 flex flex-col justify-between">
                <h1 className="text-xl font-semibold text-gray-800 mb-2">{t("dashboard.student.welcome")}, {welcomeName || studentName}! {t("dashboard.student.keepGoing")}.</h1>
                <p className={`text-sm ${attendancePct >= 75 ? 'text-green-600' : 'text-red-600'}`}>
                  {t("dashboard.student.yourCurrentAttendance")} {attendancePct.toFixed(2)}% {t("dashboard.student.whichIs")} {attendancePct >= 75 ? 'above' : 'below'} {t("dashboard.student.minimumMark")}
                </p>
                
                <div className="flex gap-3 items-center pt-4">
                  {qrCodeUrl && (
                    <div className="w-20 h-20 bg-white border-2 border-gray-300 rounded p-1">
                      <img src={qrCodeUrl} alt="QR" className="w-full h-full object-contain" />
                    </div>
                  )}
                  {barCodeUrl && (
                    <div className="h-20 bg-white border-2 border-gray-300 rounded px-2 flex items-center">
                      <img src={barCodeUrl} alt="Barcode" className="h-12 object-contain" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Notice Board */}
          <div>
            <Panel title={t("dashboard.student.title")} fixedHeight={true}>
              <div className="space-y-3">
                {notices.length > 0 ? notices.map((n, i) => (
                  <div 
                    key={i} 
                    className="flex items-start gap-4 text-sm cursor-pointer bg-gray-50 p-4 rounded-lg border border-gray-200"
                    onClick={handleNoticeClick}
                  >
                    <div className="text-red-500 mt-1">
                      📮
                    </div>
                    <div className="flex-1">
                      <span className="text-gray-900 font-semibold block">{n.title}</span>
                      {n.date && <span className="text-[#4E99AD] text-xs font-medium">(📅 {n.date})</span>}
                    </div>
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center text-gray-400 text-sm font-medium">{t("dashboard.student.noNoticeMessage")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>
        </div>

        {/* Main Content - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* Subject Progress */}
          <div>
            <Panel title={t("dashboard.student.progressTitle")}>
              <div className="space-y-4">
                <div className="grid grid-cols-2 text-sm font-semibold text-gray-600 pb-2 border-b border-gray-300">
                  <div>Subject</div>
                  <div className="text-right">{t("dashboard.student.progress")}</div>
                </div>
                {subjects.length > 0 ? subjects.map((s, i) => (
                  <div key={i} className="space-y-2 p-3 border border-gray-200 rounded-md bg-gray-50">
                    <div className="grid grid-cols-2 text-sm">
                      <div className="text-gray-700">{s.name}</div>
                      <div className="text-right text-gray-700 font-medium">{s.progress}%</div>
                    </div>
                    <ProgressBar percent={s.progress} />
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-40">
                    <div className="text-center text-gray-500 text-sm">{t("dashboard.student.noSubjectData")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* Upcoming Classes */}
          <div>
            <Panel title={t("dashboard.student.upcomingClassTitle")}>
              <div className="space-y-3">
                {nextClasses.length > 0 ? nextClasses.map((c, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-gray-50 rounded border border-gray-200">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#4E99AD] to-[#4E99AD] flex-shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-800 text-sm">{c.teacher}</div>
                      <div className="text-xs text-gray-600">{c.subject}</div>
                    </div>
                    <div className="text-right text-xs text-gray-600 flex-shrink-0">
                      <div>{c.room}</div>
                      <div className="mt-1">{c.time}</div>
                    </div>
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-40">
                    <div className="text-center text-gray-500 text-sm">{t("dashboard.student.noUpcomingClasses")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* Homework */}
          <div>
            <Panel title={t("dashboard.student.homeworkTitle")}>
              <div className="space-y-3">
                {tasks.length > 0 ? tasks.map((task, i) => (
                  <div 
                    key={i} 
                    className="border border-gray-200 rounded p-3 bg-gray-50 cursor-pointer hover:bg-gray-100 hover:border-[#4E99AD] transition-colors duration-200"
                    onClick={handleHomeworkClick}
                  >
                    <div className="font-semibold text-gray-800 text-sm mb-2 hover:text-[#4E99AD] transition-colors duration-200">{task.subject}</div>
                    <div className="text-xs text-gray-600 mb-2">
                      <div>{t("dashboard.student.homeworkDate")} {task.assign}, {t("dashboard.student.submissionDate")} {task.due},</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span>Status:</span>
                        <StatusBadge status={task.status} />
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-40">
                    <div className="text-center text-gray-500 text-sm">{t("dashboard.student.noHomework")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>
        </div>

        {/* Bottom Section - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* Teacher List */}
          <div>
            <Panel title={t("dashboard.student.teacherListTitle")}>
              <div className="space-y-3">
                {teachers.length > 0 ? teachers.map((t, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 px-3 border border-gray-200 rounded-md bg-gray-50">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#4E99AD] to-[#4E99AD] flex items-center justify-center text-white font-bold flex-shrink-0">
                      {t.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-800 text-sm">{t.name}</div>
                      <div className="text-xs text-gray-600">({t.id})</div>
                    </div>
                    <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 font-medium flex-shrink-0">
                      {t.role}
                    </span>
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-40">
                    <div className="text-center text-gray-500 text-sm">{t("dashboard.student.noTeacher")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* Visitor List */}
          <div>
            <Panel title={t("dashboard.student.visitorListTitle")}>
              <div className="space-y-3">
                {visitors.length > 0 ? visitors.map((v, i) => (
                  <div key={i} className="text-sm p-3 border border-gray-200 rounded-md bg-gray-50">
                    <div className="font-semibold text-gray-800">{v.name}</div>
                    <div className="text-xs text-gray-600">(Purpose: {v.purpose})</div>
                    <div className="text-xs text-gray-500">{v.date}</div>
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-40">
                    <div className="text-center text-gray-500 text-sm">{t("dashboard.student.noVisitor")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* Library Books */}
          <div>
            <Panel title={t("dashboard.student.libraryBookList.title")}>
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-gray-600 pb-2 border-b border-gray-300">
                  <div>{t("dashboard.student.libraryBookList.bookNo")}</div>
                  <div>{t("dashboard.student.libraryBookList.bookTitle")}</div>
                  <div>{t("dashboard.student.libraryBookList.issueDate")}</div>
                  <div>{t("dashboard.student.libraryBookList.dueReturn")}</div>
                </div>
                {books.length > 0 ? books.map((b, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2 text-xs text-gray-700 p-3 border border-gray-200 rounded-md bg-gray-50">
                    <div>{b.no}</div>
                    <div className="truncate">{b.title}</div>
                    <div>{b.issue}</div>
                    <div>{b.due}</div>
                  </div>
                )) : (
                  <div className="col-span-4 flex items-center justify-center h-40">
                    <div className="text-center text-gray-500 text-sm">{t("dashboard.student.libraryBookList.noBooks")}</div>
                  </div>
                )}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}