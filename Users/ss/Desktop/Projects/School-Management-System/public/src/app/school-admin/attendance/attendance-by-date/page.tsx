"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";
import { fetchClasses, fetchSectionIdsForClass, readClassSectionsByIds } from "@/lib/api/academics/classes";
import { fetchStudentAttendance } from "@/lib/api/attendance";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next"; 
import { getCurrentTenantId } from "@/lib/utils";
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
  admissionNo: string;
  rollNumber: string;
  name: string;
  attendance: string;
  note?: string;
}

const getAttendanceBadge = (status: string) => {
  switch (status) {
    case "present":
      return <span className="inline-block px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">Present</span>;
    case "half_day":
      return <span className="inline-block px-2 py-1 rounded-full bg-[#4E99AD]/10 text-[#4E99AD] text-xs">Half Day</span>;
    case "holiday":
      return <span className="inline-block px-2 py-1 rounded-full bg-gray-200 text-gray-700 text-xs">Holiday</span>;
    case "absent":
      return <span className="inline-block px-2 py-1 rounded-full bg-red-100 text-red-800 text-xs">Absent</span>;
    case "late":
      return <span className="inline-block px-2 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs">Late</span>;
    default:
      return <span className="inline-block px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">Present</span>;
  }
};

export default function AttendanceByDatePage() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [attendanceDate, setAttendanceDate] = useState<string>("");
  const [showList, setShowList] = useState(false);
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ class?: string; section?: string; date?: string }>({});
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchClasses().then((cls) => setClasses(Array.isArray(cls) ? cls : cls?.result || []));
  }, []);



  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", tenantId]);
    }
    if (selectedClass) {
      filters.push(["student.class_", "=", Number(selectedClass)]);
    }
    if (selectedSection) {
      filters.push(["student.section", "=", Number(selectedSection)]);
    }
    if(attendanceDate) {
      filters.push(["date", "=", attendanceDate]);
    }
    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", tenantId],
            [
              "OR",
              ["student.first_name", "ilike", `%${search}%`],
              ["student.admission_no", "ilike", `%${search}%`],
              ["student.roll_number", "ilike", `%${search}%`],
              ["status", "ilike", `%${search}%`],
              ["note", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  useEffect(() => {
    async function fetchSectionsForClass() {
      if (typeof selectedClass !== 'number' || selectedClass === null) {
        setSections([]);
        setSelectedSection(null);
        return;
      }
      setLoading(true);
      try {
        const idsRes = await fetchSectionIdsForClass(Number(selectedClass));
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
            (details as any[]).map((cs: any) => [
              cs.section,
              { id: cs.section, name: cs["section."]?.name || "" }
            ])
          ).values()
        ) as Section[];
        setSections(uniqueSections);
        setSelectedSection(uniqueSections.length > 0 ? uniqueSections[0].id : null);
      } catch {
        setError("Failed to load sections");
      } finally {
        setLoading(false);
      }
    }
    fetchSectionsForClass();
  }, [selectedClass]);

  const handleSearch = async () => {
    const errors: { class?: string; section?: string; date?: string } = {};
    if (!selectedClass) errors.class = t("Attendance.attendanceByDate.Class is required.");
    if (!selectedSection) errors.section = t("Attendance.attendanceByDate.Section is required.");
    if (!attendanceDate) errors.date = t("Attendance.attendanceByDate.Attendance Date is required.");
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setFieldErrors({});
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentAttendance({
        classId: Number(selectedClass),
        sectionId: Number(selectedSection),
        date: attendanceDate,
      });
      const data = Array.isArray(res) ? res : res?.result || [];
      if (!data.length) {
        setStudents([]);
        setShowList(true);
        setLoading(false);
        return;
      }
      setStudents(
        data.map((item: any) => ({
          id: item.student_id,
          admissionNo: item.admission_no || "",
          rollNumber: item.roll_number || "", // Assuming roll_no is provided; defaults to empty string if not
          name: item.first_name || "",
          attendance: (item.attendance?.status || '').toLowerCase(),
          note: item.attendance?.note || "",
        }))
      );
      setShowList(true);
    } catch (err: any) {
      setError("Failed to fetch attendance data");
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.admissionNo.includes(search) ||
      s.rollNumber.includes(search)
  );

  const columns = [
    {
      header: <span className="text-xs whitespace-nowrap">{t("Attendance.attendanceByDate.Admission No")}</span>,
      accessor: "admissionNo",
      className: "text-xs font-medium text-gray-800 min-w-[120px]",
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("Attendance.attendanceByDate.Roll Number")}</span>,
      accessor: "rollNumber",
      className: "text-xs font-medium text-gray-800 min-w-[120px]",
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("Attendance.attendanceByDate.First Name")}</span>,
      accessor: "name",
      className: "text-xs font-medium text-gray-800 min-w-[180px]",
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("Attendance.attendanceByDate.Attendance")}</span>,
      accessor: "attendance",
      cell: (value: unknown) => getAttendanceBadge(value as string),
      className: "text-xs min-w-[100px]",
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("Attendance.attendanceByDate.Note")}</span>,
      accessor: "note",
      className: "text-xs text-gray-700 min-w-[150px]",
    },
  ];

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
                {t("Attendance.attendanceByDate.Search Student Attendance")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("Attendance.attendanceByDate.View attendance by date")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <Flex gap={4} className="items-end">
              <Input
                placeholder={t("Attendance.attendanceByDate.Search..")}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full h-10"
              />
            </Flex>
          </div>
        </Flex>
        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-2">{t("Attendance.attendanceByDate.Select Criteria")}</div>
            <form onSubmit={e => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("Attendance.attendanceByDate.Class")} <span className="text-red-600">*</span></label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={selectedClass !== null ? String(selectedClass) : ''}
                    onChange={e => {
                      const val = e.target.value;
                      setSelectedClass(val ? Number(val) : null);
                    }}
                  >
                    <option value="">{t("Attendance.attendanceByDate.Select Class")}</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  {fieldErrors.class && <div className="text-red-600 text-xs mt-1">{fieldErrors.class}</div>}
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("Attendance.attendanceByDate.Section")} <span className="text-red-600">*</span></label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={selectedSection !== null ? String(selectedSection) : ''}
                    onChange={e => {
                      const val = e.target.value;
                      setSelectedSection(val ? Number(val) : null);
                    }}
                    disabled={!selectedClass}
                  >
                    <option value="">{t("Attendance.attendanceByDate.Select Section")}</option>
                    {sections.map((s: Section) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  {fieldErrors.section && <div className="text-red-600 text-xs mt-1">{fieldErrors.section}</div>}
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("Attendance.attendanceByDate.Date")} <span className="text-red-600">*</span></label>
                  <Input
                    type="date"
                    value={attendanceDate}
                    onChange={e => setAttendanceDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    className="w-full h-[40px] px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                  />
                  {fieldErrors.date && <div className="text-red-600 text-xs mt-1">{fieldErrors.date}</div>}
                </div>
                <button
                  className="bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white px-6 py-2 rounded flex items-center gap-2"
                  onClick={handleSearch}
                  disabled={loading}
                >
                  {loading ? t("Attendance.attendanceByDate.Searching...") : t("Attendance.attendanceByDate.Search")}
                </button>
                <ExportMenu
                model="school.student.attendance"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "student.first_name",
                  "student.admission_no",
                  "student.roll_number",
                  "status",
                  "note",
                  "date"
              ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || filteredStudents.length === 0}
              />
              </div>
            </form>
          </div>
          {showList && (
            <div className="bg-white rounded-lg shadow-none p-0 w-full">
              {error && <div className="text-red-600 mb-4">{error}</div>}
              <div className="text-lg font-semibold mb-2">{t("Attendance.attendanceByDate.Attendance List")}</div>
              <div className="w-full overflow-x-auto">
              <div ref={tableRef} className="table-print-container">
                <CommonTable
                  columns={columns}
                  data={filteredStudents.map(s => ({ ...s }))}
                  pageSize={10}
                  totalItems={filteredStudents.length}
                  className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
                />
                </div>
                {/* {filteredStudents.length > 0 && (
                  <div className="text-xs text-gray-500 mt-4">Records: 1 to {filteredStudents.length} of {filteredStudents.length}</div>
                )} */}
                {/* {showList && filteredStudents.length === 0 && !loading && (
                  <div className="text-center py-8 text-gray-400">
                    <div>No data available in table</div>
                    <div className="mt-4">
                      <span className="text-green-700">&larr; Search with different criteria.</span>
                    </div>
                  </div>
                )} */}
              </div>
            </div>
          )}
        </div>
      </section>
    </Stack>
  );
}