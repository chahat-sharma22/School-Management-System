"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import {
  RiEdit2Fill,
  RiDeleteBin5Fill,
  RiAB,
  RiFile2Fill,
  Ri4kLine,
  RiAccountBoxFill,
  RiUser3Fill,
} from "react-icons/ri";
import type { Column } from "@/components/ui/CommonTable";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import {
  deleteStudent,
  updateStudent,
} from "@/lib/api/student-info/student-details";
import { fetchStudentsBehaviourReports } from "@/lib/api/behaviourModule/reports";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { SignalZero } from "lucide-react";
import AssignIncident from "@/components/ui/ModalAllIncidents";
import ViewAssignedIncidents from "@/components/ui/ModalStudentIncidents";
import ViewBehaviourReports from "./ModalStudentIncidentReport";
import { GiHamburgerMenu } from "react-icons/gi";
import Link from "next/link";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils"; 

interface ClassSection {
  id: number;
  class_: string;

  "class_.name": string;
  section: number;
  "section.name": string;
  "tenant.name": string;
}

interface StudentIncidents {
  student_id: number;
  rank: number;
  admission_no: string;
  student_name: string;
  class_section: string;
  gender: string;
  phone: string;
  total_points: number;
}
function formatTrytonDate(date: any): string {
  if (typeof date === "string") {
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB");
    }
    return date;
  }
  if (typeof date === "object" && date.__class__ === "date") {
    const y = date.year;
    const m = date.month;
    const d = date.day;
    if (y && m && d) {
      const dd = String(d).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      return `${dd}/${mm}/${y}`;
    }
  }
  return "";
}
export default function DisabledStudentsPage() {
  const [classes, setClasses] = useState<
    { id: number; name: string; sections: number[] }[]
  >([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [allSections, setAllSections] = useState<
    { id: number; name: string }[]
  >([]);
  const [sessionType, setSessionType] = useState<string>("current");
  const [pointerType, setPointerType] = useState<string>("");
  const [point, setPoint] = useState<number>();

  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModalOpen, setShowModalOpen] = useState(false);
  const [studentToShow, setStudentToShow] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<any>(null);
  const [editStatus, setEditStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [studentToToggle, setStudentToToggle] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [studentId, setStudentId] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);

const buildBehaviourExportFilters = (search = ""): any[] => {
  const filters: any[] = [];

  const tenantId = getCurrentTenantId() ?? null;
  if (tenantId) filters.push(["tenant", "=", Number(tenantId)]);
  if (selectedClass) filters.push(["class_id", "=", selectedClass]);
  if (selectedSection) filters.push(["section_id", "=", selectedSection]);
  if (sessionType) filters.push(["session_type", "=", sessionType]);
  if (pointerType) filters.push(["point_filter_type", "=", pointerType]);
  if (point !== undefined && point !== null) filters.push(["point", "=", point]);

  // Optional: search filter
  if (search.trim()) {
    filters.push([
      "OR",
      ["student_name", "ilike", `%${search.trim()}%`],
      ["admission_no", "ilike", `%${search.trim()}%`],
    ]);
  }

  return filters;
};

  useEffect(() => {
    async function fetchData() {
      const clsRes = await fetchClasses();

      setClasses(clsRes.result || clsRes);
      const secRes = await fetchSections();

      let sectionsData: any[] = [];
      if (secRes && typeof secRes === "object" && "sections" in secRes) {
        sectionsData = (secRes as { sections: any[] }).sections || [];
      } else if (secRes && typeof secRes === "object" && "result" in secRes) {
        const result = (secRes as { result: unknown }).result;
        sectionsData = Array.isArray(result) ? result : [];
      } else if (Array.isArray(secRes)) {
        sectionsData = secRes as any[];
      }
      setAllSections(sectionsData);
    }
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      const selected = classes.find((c) => c.id === selectedClass);
      const sectionIds = selected?.sections || [];
      const filtered = allSections.filter((s) => sectionIds.includes(s.id));

      // Sort sections by ID in ascending order
      const sortedSections = filtered.sort((a, b) => a.id - b.id);

      setSections(sortedSections);
      setSelectedSection(
        sortedSections.length > 0 ? sortedSections[0].id : null
      );
    } else {
      setSections([]);
      setSelectedSection(null);
    }
  }, [selectedClass, classes, allSections]);

  const handleSearch = async (page = 1, size = 10) => {
    setLoading(true);

    try {
      const res = await fetchStudentsBehaviourReports({
        classId: selectedClass || undefined,
        sectionId: selectedSection || undefined,
        session_type: sessionType || undefined, // Use sessionType instead of keyword
        point_filter_type: pointerType || undefined,
        point: point ? Number(point) : undefined,
      });

      let records = [];
      let total = 0;

      if (Array.isArray(res)) {
        records = res;
        total = res.length;
      } else if (res && res.result && Array.isArray(res.result)) {
        records = res.result;
        total = res.result.length;
      } else if (res && res.result && res.result.records) {
        records = res.result.records;
        total = res.result.total || res.result.records.length;
      } else {
        records = [];
        total = 0;
      }

      setStudents(
        records.sort(
          (a: StudentIncidents, b: StudentIncidents) =>
            b.student_id - a.student_id
        )
      );
      setTotalItems(total || 0);
      setShowTable(true);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setStudents([]);
      setShowTable(true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    handleSearch(currentPage, pageSize);
  }, []);

  // Handle search functionality
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Filter sections based on search term
  // Filter sections based on search term
  const filteredStudentsIncidents = useMemo(() => {
    if (!search.trim()) {
      return students;
    }

    const searchLower = search.trim().toLowerCase();

    return students.filter((student) => {
      const first_name = student.student_name
        ? student.student_name.toLowerCase()
        : "";
      const rank = student.rank ? String(student.rank).toLowerCase() : "";
      const admission_no = student.admission_no
        ? String(student.admission_no).toLowerCase() // Convert to string and lowercase
        : "";
      const classOfStudent =
        student.class_section != null ? String(student.class_section) : "";
      const gender = student.gender ? String(student.gender).toLowerCase() : "";
      const totalPoints = student.total_points
        ? String(student.total_points)
        : "";
      const phone = student.phone ? String(student.phone) : "";

      return (
        rank.includes(searchLower) ||
        first_name.includes(searchLower) ||
        admission_no.includes(searchLower) ||
        classOfStudent.includes(searchLower) ||
        gender.includes(searchLower) ||
        totalPoints.includes(searchLower) ||
        phone.includes(searchLower)
      );
    });
  }, [search, students]);

  // Calculate paginated data
  const paginatedIncidents = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredStudentsIncidents.slice(startIndex, endIndex);
  }, [filteredStudentsIncidents, currentPage, pageSize]);

  // Update tableData to use filtered data
  const tableData = Array.isArray(paginatedIncidents)
    ? paginatedIncidents.map((s) => ({ ...s }))
    : [];

  const handleShowCancel = () => {
    setShowModalOpen(false);
    setStudentToShow(null);
  };

  const handleShow = async (student: any) => {
    // const response = await setStudentToEdit(student);
    setStudentToShow(student.student_id); // setEditStatus(student.status || "inactive");
    setShowModalOpen(true);
  };

  const handleShowSaved = () => {
    handleSearch(); // Your existing function to reload table data
    setShowModalOpen(false);
  };

  const columns: Column<StudentIncidents>[] = [
    {
      header: "Rank",
      accessor: "rank",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: "Admission No.",
      accessor: "admission_no",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: "Student Name",
      accessor: "student_name",
      cell: (value: unknown, row: StudentIncidents) => (
        <Link
          href={`/school-admin/student-information/student-details/edit/${row.student_id}`}
          className="w-full block text-[#4E99AD] hover:text-[#4E99AD] hover:underline cursor-pointer font-medium transition-colors duration-200"
        >
          {String(value)}
        </Link>
      ),
    },
    // { header: "Roll No.", accessor: "roll_number" },
    {
      header: "Class(Section)",
      accessor: "class_section",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },

    {
      header: "Gender",
      accessor: "gender",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    // { header: "Category", accessor: "category" },
    {
      header: "Phone",
      accessor: "phone",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },

    {
      header: "Total points",
      accessor: "total_points",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },

    {
      header: "Actions",
      accessor: "actions",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
  ];
  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              Select Criteria
            </h2>
          </div>
        </div>
        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label="Class" className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={selectedClass ?? ""}
                onChange={(e) =>
                  setSelectedClass(Number(e.target.value) || null)
                }
              >
                <option value="">Select</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Section" className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={selectedSection ?? ""}
                onChange={(e) =>
                  setSelectedSection(Number(e.target.value) || null)
                }
                disabled={!selectedClass}
              >
                <option value="">Select</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Session" className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
              >
                <option value="current">Current Session Points</option>
                <option value="all">All Session Points</option>
              </select>
            </FormField>
            <FormField label="Type" className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={pointerType}
                onChange={(e) => setPointerType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="lesser_equal">Less Than or equal</option>
                <option value="greater_equal">Greater Than or equal</option>
              </select>
            </FormField>
            { pointerType && 
              <FormField label="Point" className="flex-1">
            <Input
                type="number"
                placeholder="Enter points"
                value={point}
                onChange={(e) => setPoint(Number(e.target.value))}
                className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
              />
            </FormField>
            }
          </Flex>
          <Flex gap={4} className="w-full justify-end">
            <Button
              type="button"
              text="Search"
              onClick={() => handleSearch(1, pageSize)}
              label="Save"
            />
          </Flex>
        </form>
      </section>

      {showTable && (
        <div ref={tableRef} className="table-print-container">
        <CommonTable
          data={paginatedIncidents} // Changed from 'students' to 'filteredStudentsIncidents'
          title="Student Behaviour Rank List"
          loading={loading}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredStudentsIncidents.length} // Update totalItems to filtered data length
          onPageChange={(page) => setCurrentPage(page)} // Just update page, don't refetch
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }} // Just update pageSize
          columns={columns.map((col, colIdx) =>
            col.accessor === "actions"
              ? {
                  ...col,
                  cell: (_: unknown, row: StudentIncidents) => {
                    return (
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          title="View Incidents"
                          className="cursor-pointer"
                          onClick={() => handleShow(row)}
                          disabled={loading}
                        >
                          <GiHamburgerMenu
                            size={22}
                            className="text-gray-400 hover:text-red-700"
                          />
                        </button>
                      </div>
                    );
                  },
                }
              : col
          )}
          titleRight={
            <FormField className="w-64 flex">
              <Input
                placeholder="Search students..."
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
              />

              <ExportMenu
                model="school.student.incident"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "rank",
                  "admission_no",
                  "student_name",
                  "class_section",
                  "gender",
                  "phone",
                  "total_points",
                ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildBehaviourExportFilters(search)}
                customMethod="generate_student_behaviour_rank_report"
                disabled={loading || filteredStudentsIncidents.length === 0}
              />

            </FormField>
          }
        />
        </div>
      )}

      <Modal
        isOpen={showModalOpen}
        onClose={handleShowCancel}
        title="View Assigned Incidents"
        size="xl"
      >
        <ViewBehaviourReports
          studentId={studentToShow}
          onSave={handleShowSaved}
        />
      </Modal>
    </Stack>
  );
}
