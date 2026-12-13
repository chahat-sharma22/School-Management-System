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
import { fetchClassSectionWiseRanksReports } from "@/lib/api/behaviourModule/reports";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { SignalZero } from "lucide-react";
import AssignIncident from "@/components/ui/ModalAllIncidents";
import ViewAssignedIncidents from "@/components/ui/ModalStudentIncidents";
import ViewBehaviourReports from "./ModalStudentIncidentReport";
import ViewClassWiseRankReports from "./ModalClassWiseRankReport";
import { GiHamburgerMenu } from "react-icons/gi";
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
  id: any;
  rank: unknown;
  student_count: number;
  class_section_name: string;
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
  const [sessionType, setSessionType] = useState<string>("current"); // default to current
  const [pointerType, setPointerType] = useState<string>("lesser_equal"); // default to current

  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<any>(null);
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

  const handleSearch = async (page = 1, size = 10) => {
    setLoading(true);

    try {
      const res = await fetchClassSectionWiseRanksReports({
        classId: selectedClass || undefined,
        sectionId: selectedSection || undefined,
        session_type: sessionType || undefined, // Use sessionType instead of keyword
        point_filter_type: pointerType || undefined,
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
        records.sort((a: StudentIncidents, b: StudentIncidents) => b.id - a.id)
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

  // Fields you want to export
const exportFields = [
  "rank",
  "class_section_name",
  "student_count",
  "total_points"
];

// Filters for export (map your UI selections)
const exportFilters = [
  ["tenant", "=", getCurrentTenantId()],
  ...(selectedClass ? [["class_id", "=", selectedClass]] : []),
  ...(selectedSection ? [["section_id", "=", selectedSection]] : []),
  ["session_type", "=", sessionType],
  ...(pointerType ? [[pointerType, "=", ""]] : []), // Optional points filter
  ...(search ? [["search_term", "=", search]] : [])
];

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
      const rank = student.rank ? String(student.rank).toLowerCase() : "";
      const classOfStudent = student.class_section_name
        ? String(student.class_section_name).toLowerCase()
        : "";
      const totalPoints = student.total_points
        ? String(student.total_points).toLowerCase()
        : "";
      const studentCount = student.student_count
        ? String(student.student_count).toLowerCase()
        : "";

      return (
        rank.includes(searchLower) ||
        classOfStudent.includes(searchLower) || // ✅ Fixed: class filter works now
        totalPoints.includes(searchLower) ||
        studentCount.includes(searchLower)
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

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setStudentToDelete(null);
  };

  const handleEdit = async (student: any) => {
    // const response = await setStudentToEdit(student);
    setStudentId(student.id); // setEditStatus(student.status || "inactive");
    setEditModalOpen(true);
    handleSearch();
  };

  const handleDelete = async (student: any) => {
    // const response = await setStudentToEdit(student);
    setStudentToDelete(student.class_id); // setEditStatus(student.status || "inactive");
    setDeleteModalOpen(true);
  };
  const handleIncidentSaved = () => {
    // Refresh your table data here
    handleSearch(); // Your existing function to reload table data
    setEditModalOpen(false); // Close the modal
  };
  const handleDeleteSaved = () => {
    handleSearch(); // Your existing function to reload table data
    setDeleteModalOpen(false);
  };
  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentToEdit) return;
    setEditModalOpen(false);
    setUpdateModalOpen(true);
  };

  const handleEditCancel = () => {
    setEditModalOpen(false);

    setStudentToEdit(null);
  };

  const confirmUpdate = async () => {
    if (!studentToEdit) return;

    setUpdateModalOpen(false);

    setLoading(true);

    try {
      await updateStudent(studentToEdit.id, { status: editStatus });
      toast.custom((t) => (
        <Toast
          type="success"
          message="Student status updated!"
          subText={`Status: ${editStatus}`}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      setStudentToEdit(null);
      await handleSearch();
    } catch (e: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to update status"
          subText={e?.message || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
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
      header: "Class",
      accessor: "class_section_name",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: "Student",
      accessor: "student_count",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    // { header: "Roll No.", accessor: "roll_number" },
    {
      header: "Total Points",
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
      {showTable && (
        <div ref={tableRef}>
        <CommonTable
          data={paginatedIncidents} // Changed from 'students' to 'filteredStudentsIncidents'
          title="Class Section Wise Rank Report"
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
                          onClick={() => handleDelete(row)}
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
                userId={Number(localStorage.getItem("userId"))}
                fields={exportFields}
                filters={exportFilters}
                options={["csv", "excel", "pdf", "print"]}
                fileName="class_section_rank_report"
                customMethod="generate_class_section_wise_rank_report"
                tableRef={tableRef}
              />
            </FormField>
          }
        />
        </div>
      )}

      <Modal
        isOpen={deleteModalOpen}
        onClose={handleDeleteCancel}
        title="View Assigned Incidents"
        size="xl"
      >
        <ViewClassWiseRankReports
          classId={studentToDelete}
          onSave={handleDeleteSaved}
        />
      </Modal>
    </Stack>
  );
}
