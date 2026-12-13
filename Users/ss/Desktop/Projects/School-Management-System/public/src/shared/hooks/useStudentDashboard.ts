"use client";

import { useEffect, useMemo, useState } from "react";
import { trytonApiCall } from "@/lib/utils";

import { getCurrentTenantId } from "@/lib/utils";

// === Tenant Id from store
const tenantId = getCurrentTenantId();

export type SubjectProgress = { name: string; progress: number };
export type UpcomingClass = { teacher: string; subject: string; room: string; time: string };
export type Homework = { subject: string; assign: string; due: string; status: string };
export type Teacher = { name: string; id: string; role: string };
export type Visitor = { name: string; purpose: string; date: string };
export type BookIssue = { no: string; title: string; issue: string; due: string };
export type Notice = { title: string; date: string };

export function useStudentDashboard() {
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState("-");
  const [welcomeName, setWelcomeName] = useState<string>("-");
  const [attendancePct, setAttendancePct] = useState<number>(87.02);
  const [subjects, setSubjects] = useState<SubjectProgress[]>([]);
  const [nextClasses, setNextClasses] = useState<UpcomingClass[]>([]);
  const [tasks, setTasks] = useState<Homework[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [books, setBooks] = useState<BookIssue[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [barCodeUrl, setBarCodeUrl] = useState<string | null>(null);

  const [studentId, setStudentId] = useState(() => {
    if (typeof window === "undefined") return 125;
    const stored = localStorage.getItem("student");
    return stored ? Number(stored) : 125;
  });

  // Listen for localStorage changes and custom student switch events
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "student") {
        const newStudentId = e.newValue ? Number(e.newValue) : 125;
        setStudentId(newStudentId);
      }
    };

    const handleStudentSwitch = (e: CustomEvent) => {
      const newStudentId = e.detail?.studentId || 125;
      setStudentId(newStudentId);
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("studentSwitched", handleStudentSwitch as EventListener);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("studentSwitched", handleStudentSwitch as EventListener);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    
    async function load() {
      try {
        let effectiveStudentId: number = studentId;
        let parentWelcomeName: string | null = null;
        let isParentFlag = false;
        let parentRes: any | null = null;
        try {
          const userRaw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
          const user = userRaw ? JSON.parse(userRaw) : null;
          
          const isParent = user?.user_type === "SCHOOL_PARENT";
          if (isParent) {
            const parentId = (user?.["parent."]?.id ?? user?.parent ?? (typeof window !== "undefined" ? Number(localStorage.getItem("parentId")) : null)) as number | null;
            parentWelcomeName = user?.["parent."]?.name ?? (typeof window !== "undefined" ? localStorage.getItem("parentName") : null);
            if (parentId) {
              const parentPayload = {
                method: "model.school.dashboard.student.get_student_with_parents",
                params: [null, parentId, tenantId, {}]
              };
              parentRes = await trytonApiCall(parentPayload);
              if (!isMounted) return;
              if (parentRes && Array.isArray(parentRes.students_data) && parentRes.students_data.length > 0) {
                // Find the selected student from the students_data array based on studentId from localStorage
                let selectedStudent = parentRes.students_data.find((stu: any) => stu.student?.id === studentId);
                
                // If no matching student found, use the first one
                if (!selectedStudent) {
                  selectedStudent = parentRes.students_data[0];
                }
                
                const stuInfo = selectedStudent.student ?? {};
                const computedName = (selectedStudent.student?.full_name ?? `${selectedStudent.student?.first_name ?? ""} ${selectedStudent.student?.last_name ?? ""}`.trim());
                setStudentName(String(stuInfo.name ?? (computedName || "Student")));
                setPhotoUrl(stuInfo.photo_url ? String(stuInfo.photo_url) : null);
                setQrCodeUrl(stuInfo.qr_code_url ? String(stuInfo.qr_code_url) : null);
                setBarCodeUrl(stuInfo.bar_code_url ? String(stuInfo.bar_code_url) : null);
                if (typeof stuInfo.id === "number") {
                  effectiveStudentId = stuInfo.id;
                }
              }
              isParentFlag = true;
            }
          }
        } catch {}

        if (isParentFlag && parentRes) {
          const res = parentRes;
          if (res.parent && res.parent.guardian_name) {
            setWelcomeName(String(res.parent.guardian_name));
          } else if (parentWelcomeName) {
            setWelcomeName(parentWelcomeName);
          }

          if (Array.isArray(res.notice_board)) {
            setNotices(res.notice_board.map((n: any) => ({ title: String(n.title ?? "-"), date: String(n.date ?? "") })));
          }

          if (Array.isArray(res.visitor_list)) {
            setVisitors(res.visitor_list.map((v: any) => ({ name: String(v.name ?? "-"), purpose: String(v.purpose ?? ""), date: String(v.date ?? "") })));
          }

          // Find the selected student from the students_data array
          let selectedStudentData = null;
          if (Array.isArray(res.students_data)) {
            selectedStudentData = res.students_data.find((stu: any) => stu.student?.id === studentId);
            if (!selectedStudentData) {
              selectedStudentData = res.students_data[0];
            }
          }
          
          if (selectedStudentData) {
            const first = selectedStudentData;
            const st = first.student ?? {};
            setStudentName(prev => prev ?? String(st.name ?? "Student"));
            setAttendancePct(Number(first.attendance_percentage ?? 0));
            setPhotoUrl(prev => prev ?? (st.photo_url ? String(st.photo_url) : null));
            setQrCodeUrl(prev => prev ?? (st.qr_code_url ? String(st.qr_code_url) : null));
            setBarCodeUrl(prev => prev ?? (st.bar_code_url ? String(st.bar_code_url) : null));

            if (Array.isArray(first.subject_progress)) {
              setSubjects(first.subject_progress.map((s: any) => ({ name: String(s.subject ?? ""), progress: Number(s.progress_percent ?? 0) })));
            }

            if (Array.isArray(first.upcoming_classes)) {
              setNextClasses(
                first.upcoming_classes.map((c: any) => ({
                  teacher: String(c.teacher_name ?? ""),
                  subject: String(c.subject ?? ""),
                  room: `Room No.:${String(c.room_no ?? "-")}`,
                  time: `${String(c.time_from ?? "")} - ${String(c.time_to ?? "")}`
                }))
              );
            }

            if (Array.isArray(first.teacher_list)) {
              setTeachers(first.teacher_list.map((t: any) => ({ name: String(t.name ?? ""), id: String(t.staff_id ?? ""), role: "Class Teacher" })));
            }

            if (Array.isArray(first.library_book_issues)) {
              setBooks(
                first.library_book_issues.map((b: any) => ({
                  no: String(b.book_no ?? b.no ?? ""),
                  title: String(b.book_title ?? b.title ?? ""),
                  issue: String(b.issue_date ?? b.issue ?? ""),
                  due: String(b.due_date ?? b.due ?? "")
                }))
              );
            }

            if (Array.isArray(first.homework)) {
              setTasks(
                first.homework.map((h: any) => ({
                  subject: String(h.subject ?? ""),
                  assign: String(h.homework_date ?? h.assign ?? ""),
                  due: String(h.submission_date ?? h.due ?? ""),
                  status: String(h.status ?? "Pending")
                }))
              );
            }
          }
        } else {
          const payload = {
            method: "model.school.dashboard.student.get_overview",
            params: [effectiveStudentId, null, tenantId, {}]
          };
          const res = await trytonApiCall(payload);
          if (!isMounted || !res) return;

          if (Array.isArray(res.notice_board)) {
            setNotices(res.notice_board.map((n: any) => ({ title: String(n.title ?? "-"), date: String(n.date ?? "") })));
          }

          if (Array.isArray(res.visitor_list)) {
            setVisitors(res.visitor_list.map((v: any) => ({ name: String(v.name ?? "-"), purpose: String(v.purpose ?? ""), date: String(v.date ?? "") })));
          }

          const first = Array.isArray(res.students_data) ? res.students_data[0] : null;
          if (first) {
            const st = first.student ?? {};
            setStudentName(String(st.name ?? "Student"));
            setWelcomeName(String(st.name ?? "Student"));
            setAttendancePct(Number(first.attendance_percentage ?? 0));
            setPhotoUrl(prev => prev ?? (st.photo_url ? String(st.photo_url) : null));
            setQrCodeUrl(prev => prev ?? (st.qr_code_url ? String(st.qr_code_url) : null));
            setBarCodeUrl(prev => prev ?? (st.bar_code_url ? String(st.bar_code_url) : null));

            if (Array.isArray(first.subject_progress)) {
              setSubjects(first.subject_progress.map((s: any) => ({ name: String(s.subject ?? ""), progress: Number(s.progress_percent ?? 0) })));
            }

            if (Array.isArray(first.upcoming_classes)) {
              setNextClasses(
                first.upcoming_classes.map((c: any) => ({
                  teacher: String(c.teacher_name ?? ""),
                  subject: String(c.subject ?? ""),
                  room: `Room No.:${String(c.room_no ?? "-")}`,
                  time: `${String(c.time_from ?? "")} - ${String(c.time_to ?? "")}`
                }))
              );
            }

            if (Array.isArray(first.teacher_list)) {
              setTeachers(first.teacher_list.map((t: any) => ({ name: String(t.name ?? ""), id: String(t.staff_id ?? ""), role: "Class Teacher" })));
            }

            if (Array.isArray(first.library_book_issues)) {
              setBooks(
                first.library_book_issues.map((b: any) => ({
                  no: String(b.book_no ?? b.no ?? ""),
                  title: String(b.book_title ?? b.title ?? ""),
                  issue: String(b.issue_date ?? b.issue ?? ""),
                  due: String(b.due_date ?? b.due ?? "")
                }))
              );
            }

            if (Array.isArray(first.homework)) {
              setTasks(
                first.homework.map((h: any) => ({
                  subject: String(h.subject ?? ""),
                  assign: String(h.homework_date ?? h.assign ?? ""),
                  due: String(h.submission_date ?? h.due ?? ""),
                  status: String(h.status ?? "Pending")
                }))
              );
            }
          }
        }
      } catch {
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [studentId]);

  return {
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
  } as const;
}


