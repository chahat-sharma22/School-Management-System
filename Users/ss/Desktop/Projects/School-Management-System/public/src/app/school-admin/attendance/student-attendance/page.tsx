"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { fetchClasses, fetchSectionIdsForClass, readClassSectionsByIds } from "@/lib/api/academics/classes";
import { fetchStudentAttendance ,saveStudentAttendanceBulk} from "@/lib/api/attendance";
import toast from 'react-hot-toast';
import CommonTable from "@/components/ui/CommonTable";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next"; 
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { FiUser } from "react-icons/fi";

interface Class {
  id: number;
  name: string;
}

interface Section {
  id: number;
  name: string;
}

interface Student {
  id: number;
  attendanceId?: number | null;
  admissionNo: string;
  rollNumber: string;
  name: string;
  attendance: string;
  source: string;
  entryTime: string;
  exitTime: string;
  note: string;
}

export default function StudentAttendancePage() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showStudentList, setShowStudentList] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [initialStudents, setInitialStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setAllAttendance, setSetAllAttendance] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<{ class?: string; section?: string; date?: string }>({});
  const actions = getModuleActions("Attendance", "Student Attendance");
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const cls = await fetchClasses();
        setClasses(Array.isArray(cls) ? cls : cls?.result || []);
      } catch {
        setError("Failed to load classes");
        toast.custom((tItem) => (
          <Toast type="error" message={t("Attendance.studentAttendance.Failed to load classes")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);
  useEffect(() => {
    async function fetchSectionsForClass() {
      if (typeof selectedClass !== 'number') {
        setSections([]);
        setSelectedSection(null);
        return;
      }
      setSectionLoading(true);
      try {
        const idsRes = await fetchSectionIdsForClass(selectedClass);
        const ids = Array.isArray(idsRes)
          ? idsRes
          : idsRes && Array.isArray(idsRes.result)
          ? idsRes.result
          : [];
        if (!Array.isArray(ids) || ids.length === 0) {
          setSections([]);
          setSelectedSection(null);
          return;
        }
        const detailsRes = await readClassSectionsByIds(ids);
        const details = Array.isArray(detailsRes)
          ? detailsRes
          : detailsRes && Array.isArray(detailsRes.result)
          ? detailsRes.result
          : [];
        const uniqueSections = Array.from(
          new Map(
            details.map((cs: any) => [
              cs.section,
              { id: cs.section, name: cs["section."]?.name || "" }
            ])
          ).values()
        ) as Section[];
        setSections(uniqueSections);
        setSelectedSection(uniqueSections.length > 0 ? uniqueSections[0].id : null)
      } catch {
        setError("Failed to load sections");
        toast.custom((tItem) => (
          <Toast type="error" message={t("Attendance.studentAttendance.Failed to load sections")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setSectionLoading(false);
      }
    }
    fetchSectionsForClass();
  }, [selectedClass]);
  const handleSetAllAttendance = (value: string) => {
    setSetAllAttendance(value);
    const isDisabled = value === 'absent' || value === 'holiday';
    setStudents(students.map(s => ({
      ...s,
      attendance: value,
      entryTime: isDisabled ? '' : s.entryTime,
      exitTime: isDisabled ? '' : s.exitTime
    })));
  };
  const handleAttendanceChange = (studentId: number, value: string) => {
    setStudents(students.map(s => {
      if (s.id === studentId) {
        const isDisabled = value === 'absent' || value === 'holiday';
        return {
          ...s,
          attendance: value,
          entryTime: isDisabled ? '' : s.entryTime,
          exitTime: isDisabled ? '' : s.exitTime
        };
      }
      return s;
    }));
  };
  const handleStudentInputChange = (studentId: number, field: string, value: string) => {
    setStudents(students.map(s => s.id === studentId ? { ...s, [field]: value } : s));
  };

  const handleSearch = async () => {
    const errors: { class?: string; section?: string; date?: string } = {};
    if (!selectedClass) errors.class = t("Attendance.studentAttendance.Class is required.");
    if (!selectedSection) errors.section = t("Attendance.studentAttendance.Section is required.");
    if (!attendanceDate) errors.date = t("Attendance.studentAttendance.Attendance Date is required.");
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setFieldErrors({});
    setError(null);
    setLoading(true);
    try {
      const res = await fetchStudentAttendance({
        classId: selectedClass as number,
        sectionId: selectedSection as number,
        date: attendanceDate,
      });
      const studentData = Array.isArray(res) ? res : res?.result || [];
      const mappedStudents = studentData
        .map((item: any) => {
          if (!item.student_id || !item.admission_no) {
            console.warn("Invalid student data:", item);
            return null;
          }

          return {
            id: item.student_id,
            attendanceId: item.attendance?.id ?? null,
            admissionNo: item.admission_no || "",
            rollNumber: item.roll_number || "",
            name: `${item.first_name || ""} ${item.last_name || ""}`.trim(),
            attendance: item.attendance?.status?.toLowerCase() ||"",
            source: item.attendance?.source || "manual",
            entryTime: formatTime(item.attendance?.entry_time),
            exitTime: formatTime(item.attendance?.exit_time),
            note: item.attendance?.note || "",
          };
        })
        .filter((item: Student | null): item is Student => item !== null);
      setStudents(mappedStudents);
      setInitialStudents(JSON.parse(JSON.stringify(mappedStudents)));
      setShowStudentList(true);
    } catch (err: any) {
      setError("Failed to fetch student attendance: " + (err.message || "Unknown error"));
      toast.custom((tItem) => (
        <Toast type="error" message={t("Attendance.studentAttendance.Failed to fetch student attendance")} onClose={() => toast.dismiss(tItem.id)} />
      ));
      setStudents([]);
      setInitialStudents([]);
      setShowStudentList(true);
    } finally {
      setLoading(false);
    }
  };
  const handleSaveAttendance = async () => {
  setLoading(true);
  setError(null);
  try {
    const updates: {
      attendanceId?: number | null;
      student: number;
      date: string;
      status: string;
      source: string;
      entryTime: string;
      exitTime: string;
      note: string;
    }[] = [];

    const creations: {
      student: number;
      date: string;
      status: string;
      source: string;
      entryTime: string;
      exitTime: string;
      note: string;
    }[] = [];
    students.forEach((s) => {
      const initial = initialStudents.find((i) => i.id === s.id);
      if (!initial) {
        console.warn(`No initial state for student ${s.id}`);
        return;
      }
      const status = s.attendance?.toLowerCase().replace(/_/g, " ") || "";
      const isDefault =
        s.attendance === "present" &&
        s.entryTime === "00:00" &&
        s.exitTime === "00:00" &&
        s.note === "";

      const isChanged =
        s.attendance !== initial.attendance ||
        s.entryTime !== initial.entryTime ||
        s.exitTime !== initial.exitTime ||
        s.note !== initial.note;

      const initialIsDefault =
        initial.attendance === "present" &&
        initial.entryTime === "00:00" &&
        initial.exitTime === "00:00" &&
        initial.note === "";
      if (initialIsDefault && !isDefault) {
        creations.push({
          student: s.id,
          date: attendanceDate,
          status,
          source: s.source || "manual",
          entryTime: s.entryTime || "00:00:00",
          exitTime: s.exitTime || "00:00:00",
          note: s.note || "",
        });
      }
      else if (isChanged && !initialIsDefault) {
        updates.push({
          student: s.id,
          attendanceId: s.attendanceId ?? null,
          date: attendanceDate,
          status,
          source: s.source || "manual",
          entryTime: s.entryTime,
          exitTime: s.exitTime,
          note: s.note || "",
        });
      }
    });

    const combinedRecords = [...updates, ...creations];
    if (combinedRecords.length > 0) {
      await saveStudentAttendanceBulk(combinedRecords);
    }

    if (updates.length === 0 && creations.length === 0) {
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("Attendance.studentAttendance.No changes to save")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } else {
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Attendance.studentAttendance.Attendance saved successfully")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setStudents([]);
      setInitialStudents([]);
      setSetAllAttendance("");
      setSelectedClass(null);
      setSelectedSection(null);
      setAttendanceDate(new Date().toISOString().split("T")[0]);
      setShowStudentList(false);
    }
  } catch (err: any) {
    const errorMessage = err.message || "Unknown error";
    setError(`Failed to save attendance: ${errorMessage}`);
    toast.custom((tItem) => (
      <Toast
        type="error"
        message={t("Attendance.studentAttendance.Failed to save attendance", { error: errorMessage })}
        onClose={() => toast.dismiss(tItem.id)}
      />
    ));
  } finally {
    setLoading(false);
  }
};

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <FiUser size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("Attendance.studentAttendance.Search Student")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("Attendance.studentAttendance.Mark down student attendance")}
              </div>
            </div>
          </div>
        </Flex>
        <div className="p-4">
        <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
          <div className="text-lg font-semibold mb-2">
            {t("Attendance.studentAttendance.Select Criteria")}
          </div>

          <div className="flex flex-wrap gap-4 items-end">
            {/* Class */}
            <div className="flex-1 min-w-[180px]">
              <label className="block font-medium mb-1">
                {t("Attendance.studentAttendance.Class")} <span className="text-red-600">*</span>
              </label>
              <select
                name="class"
                value={selectedClass ?? ""}
                onChange={e => setSelectedClass(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm 
                          focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              >
                <option value="">{t("Attendance.studentAttendance.Select")}</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Section */}
            <div className="flex-1 min-w-[180px]">
              <label className="block font-medium mb-1">
                {t("Attendance.studentAttendance.Section")} <span className="text-red-600">*</span>
              </label>
              <select
                name="section"
                value={selectedSection ?? ""}
                onChange={e => setSelectedSection(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm 
                          focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                disabled={!selectedClass || sectionLoading}
              >
                <option value="">{t("Attendance.studentAttendance.Select")}</option>
                {sections.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div className="flex-1 min-w-[180px]">
              <label className="block font-medium mb-1">
                {t("Attendance.studentAttendance.Date")} <span className="text-red-600">*</span>
              </label>
              <Input
                type="date"
                value={attendanceDate}
                onChange={e => setAttendanceDate(e.target.value)}
                max={new Date().toISOString().split("T")[0]}
                className="w-full h-[40px] px-3 py-2 border border-gray-300 rounded-md shadow-sm 
                          focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
              />
            </div>

            {/* Search Button */}
            <button
              className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-4 py-2 rounded flex items-center gap-2 cursor-pointer"
              onClick={handleSearch}
              disabled={loading || sectionLoading}
            >
              {loading
                ? t("Attendance.studentAttendance.Searching...")
                : t("Attendance.studentAttendance.Search")}
            </button>
          </div>
        </div>

          {showStudentList && (
            <div className="bg-white rounded-lg shadow-none p-0 w-full">
              {error && <div className="text-red-600 mb-4">{error}</div>}
              <div className="flex items-center justify-between mb-4">
                <div className="text-lg font-semibold">{t("Attendance.studentAttendance.Student List")}</div>
                {actions?.includes("EDIT") && <button
                  type="button"
                  className="bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white px-6 py-2 rounded flex items-center gap-2"
                  onClick={handleSaveAttendance}
                  disabled={loading || sectionLoading}
                >
                  <svg className="mr-2" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M10.854 6.146a.5.5 0 0 0-.708.708L11.293 8l-1.147 1.146a.5.5 0 0 0 .708.708l1.5-1.5a.5.5 0 0 0 0-.708l-1.5-1.5z"/><path d="M4.5 8a.5.5 0 0 1 .5-.5h6a.5.5 0 0 1 0 1h-6A.5.5 0 0 1 4.5 8z"/></svg>
                  {t("Attendance.studentAttendance.Save Attendance")}
                </button>}
              </div>
              <div className="flex items-center gap-4 mb-4">
                <span className="font-medium">{t("Attendance.studentAttendance.Set attendance for all students as")}</span>
                {[{ key: t("Attendance.studentAttendance.Present"), value: "present" },
                  { key: t("Attendance.studentAttendance.Late"), value: "late" },
                  { key: t("Attendance.studentAttendance.Absent"), value: "absent" },
                  { key: t("Attendance.studentAttendance.Holiday"), value: "holiday" },
                  { key: t("Attendance.studentAttendance.Half Day"), value: "half day" },].map(opt => (
                  <label key={opt.value} className="inline-flex items-center mr-2">
                    <input
                      type="radio"
                      name="setAllAttendance"
                      value={opt.value}
                      checked={setAllAttendance === opt.value}
                      onChange={() => handleSetAllAttendance(opt.value)}
                      className="mr-1 accent-[#4E99AD]"
                    />
                    <span className="text-sm">{opt.key}</span>
                  </label>
                ))}
              </div>
              <div className="w-full overflow-x-auto">
                <CommonTable
                  columns={[
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Sno.")}</span>,
                      accessor: 'index',
                      className: 'text-center w-8 font-semibold',
                      cell: (_: unknown, row: any) => students.indexOf(row) + 1,
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Admission No")}</span>,
                      accessor: 'admissionNo',
                      className: 'text-center font-semibold min-w-[90px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Roll Number")}</span>,
                      accessor: 'rollNumber',
                      className: 'text-center font-semibold min-w-[90px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Name")}</span>,
                      accessor: 'name',
                      className: 'font-semibold min-w-[120px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Attendance")}</span>,
                      accessor: 'attendance',
                      cell: (_: unknown, student: any) => (
                        <div className="flex flex-row gap-2 justify-center flex-wrap">
                          {[
                            { value: 'present', label: t("Attendance.studentAttendance.Present") },
                            { value: 'late', label: t("Attendance.studentAttendance.Late") },
                            { value: 'absent', label: t("Attendance.studentAttendance.Absent") },
                            { value: 'holiday', label: t("Attendance.studentAttendance.Holiday") },
                           { value: "half day", label: t("Attendance.studentAttendance.Half Day")},

                          ].map(opt => (
                            <label key={opt.value} className="inline-flex items-center mr-2">
                              <input
                                type="radio"
                                name={`attendance-${student.id}`}
                                value={opt.value}
                                checked={student.attendance === opt.value}
                                onChange={() => handleAttendanceChange(student.id, opt.value)}
                                className="mr-1 accent-[#4E99AD]"
                              />
                              <span className="text-xs">{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      ),
                      className: 'min-w-[180px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Source")}</span>,
                      accessor: 'source',
                      className: 'text-center font-semibold min-w-[80px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Entry Time")}</span>,
                      accessor: 'entryTime',
                      cell: (_: unknown, student: any) => (
                        <Input
                          type="time"
                          value={student.entryTime}
                          onChange={e => handleStudentInputChange(student.id, 'entryTime', e.target.value)}
                          className="w-20 rounded border-gray-300 focus:border-[#4E99AD] focus:ring-[#4E99AD] px-2 py-1 text-xs"
                          disabled={student.attendance === 'absent' || student.attendance === 'holiday'}
                        />
                      ),
                      className: 'text-center min-w-[80px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Exit Time")}</span>,
                      accessor: 'exitTime',
                      cell: (value: unknown, student: any) => (
                        <Input
                          type="time"
                          value={student.exitTime}
                          onChange={e => handleStudentInputChange(student.id, 'exitTime', e.target.value)}
                          className="w-20 rounded border-gray-300 focus:border-[#4E99AD] focus:ring-[#4E99AD] px-2 py-1 text-xs"
                          disabled={student.attendance === 'absent' || student.attendance === 'holiday'}
                        />
                      ),
                      className: 'text-center min-w-[80px]',
                    },
                    {
                      header: <span className="text-xs whitespace-nowrap">{t("Attendance.studentAttendance.Note")}</span>,
                      accessor: 'note',
                      cell: (value: unknown, student: any) => (
                        <Input
                          type="text"
                          value={student.note}
                          onChange={e => handleStudentInputChange(student.id, 'note', e.target.value)}
                          className="w-28 rounded border-gray-300 focus:border-[#4E99AD] focus:ring-[#4E99AD] px-2 py-1 text-xs"
                        />
                      ),
                      className: 'min-w-[120px]',
                    },
                  ]}
                  data={students}
                  loading={loading}
                  pageSize={100}
                  className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </Stack>
  );
}

function formatTime(timeObj: any) {
  if (!timeObj) return '';
  if (typeof timeObj === 'string') {
    if (timeObj === '00:00:00' || timeObj === '00:00') return '';
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(timeObj)) {
      return timeObj.split(':').slice(0, 2).join(':');
    }
  }
  if (typeof timeObj === 'object' && timeObj.hour != null && timeObj.minute != null) {
    const h = String(timeObj.hour ?? '').padStart(2, '0');
    const m = String(timeObj.minute ?? '').padStart(2, '0');
    if (h === '00' && m === '00') return '';
    return h && m ? `${h}:${m}` : '';
  }
  return '';
}