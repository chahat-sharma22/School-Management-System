"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import { RiEdit2Fill, RiDeleteBin5Fill, RiUser3Fill } from "react-icons/ri";
import type { Column } from "@/components/ui/CommonTable";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import {
  deleteStudent,
  updateStudent,
} from "@/lib/api/student-info/student-details";
import Link from "next/link";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

import { fetchStudentsIncidents } from "@/lib/api/behaviourModule/studentIncidentsDetails";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { SignalZero } from "lucide-react";
import AssignIncident from "@/components/ui/ModalAllIncidents";
import ViewAssignedIncidents from "@/components/ui/ModalStudentIncidents";
import { GiHamburgerMenu } from "react-icons/gi";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";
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
  admission_no: string;
  first_name: string;
  "class_.name": string;
  gender: string;
  mobile_number: number;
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
  const { t } = useTranslation();
  const [classes, setClasses] = useState<
    { id: number; name: string; sections: number[] }[]
  >([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [allSections, setAllSections] = useState<
    { id: number; name: string }[]
  >([]);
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
  const actions = getModuleActions("Behaviour Records", "Assign Incidents")
  const [studentId, setStudentId] = useState<any>(null);
  const tableRef = useRef<HTMLDivElement>(null);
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
      const res = await fetchStudentsIncidents({
        classId: selectedClass || undefined,
        sectionId: selectedSection || undefined,
        keyword: keyword || undefined,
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
      setTotalItems(res?.count || res?.count || 0);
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
      const first_name = student.first_name
        ? student.first_name.toLowerCase()
        : "";
      const admission_no = student.admission_no
        ? String(student.admission_no).toLowerCase() // Convert to string and lowercase
        : "";
      const classOfStudent =
        student.class_ != null ? String(student.class_) : "";
      const gender = student.gender ? String(student.gender).toLowerCase() : "";
      const totalPoints = student.total_points
        ? String(student.total_points)
        : "";
      const mobileNumber = student.mobile_number
        ? String(student.mobile_number)
        : "";

      return (
        first_name.includes(searchLower) ||
        admission_no.includes(searchLower) ||
        classOfStudent.includes(searchLower) ||
        gender.includes(searchLower) ||
        totalPoints.includes(searchLower) ||
        mobileNumber.includes(searchLower)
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
    setStudentToDelete(student.id); // setEditStatus(student.status || "inactive");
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
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("behaviourRecords.assignIncidents.toast.studentStatusUpdated")}
          subText={`${t("behaviourRecords.assignIncidents.status")}: ${editStatus}`}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      setStudentToEdit(null);
      await handleSearch();
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.assignIncidents.toast.updateStatusFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<StudentIncidents>[] = [
    {
      header: t("behaviourRecords.assignIncidents.table.admissionNo"),
      accessor: "admission_no",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: t("behaviourRecords.assignIncidents.table.student"),
      accessor: "first_name",
      cell: (value: unknown, row: StudentIncidents) => (
        <Link
          href={`/school-admin/student-information/student-details/edit/${row.id}`}
          className="w-full block text-[#4E99AD] hover:text-[#4E99AD] hover:underline cursor-pointer font-medium transition-colors duration-200"
        >
          {String(value)}
        </Link>
      ),
    },
    {
      header: t("behaviourRecords.assignIncidents.table.class"),
      accessor: "class_",
      cell: (value: any, row: any) => {
        const className =
          classes.find((c) => c.id === row.class_)?.name || t("behaviourRecords.assignIncidents.notAvailable");
        return className;
      },
    },

    {
      header: t("behaviourRecords.assignIncidents.table.gender"),
      accessor: "gender",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    // { header: "Category", accessor: "category" },
    {
      header: t("behaviourRecords.assignIncidents.table.contactNo"),
      accessor: "mobile_number",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: t("behaviourRecords.assignIncidents.table.totalPoints"),
      accessor: "total_points",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },

    {
      header: t("behaviourRecords.assignIncidents.table.actions"),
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
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("behaviourRecords.assignIncidents.header.title")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("behaviourRecords.assignIncidents.header.subtitle")}
            </div>
          </div>
        </div>
        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("behaviourRecords.assignIncidents.form.class")} required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={selectedClass ?? ""}
                onChange={(e) =>
                  setSelectedClass(Number(e.target.value) || null)
                }
              >
                <option value="">{t("behaviourRecords.assignIncidents.form.select")}</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t("behaviourRecords.assignIncidents.form.section")} className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={selectedSection ?? ""}
                onChange={(e) =>
                  setSelectedSection(Number(e.target.value) || null)
                }
                disabled={!selectedClass}
              >
                <option value="">{t("behaviourRecords.assignIncidents.form.select")}</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </FormField>
          </Flex>
          <Flex gap={4} className="w-full ">
            <Button
              type="button"
              text={t("behaviourRecords.assignIncidents.form.search")}
              onClick={() => handleSearch(1, pageSize)}
              label={t("behaviourRecords.assignIncidents.form.search")}
            />
          </Flex>
        </form>
      </section>

      {showTable && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                <RiEdit2Fill size={22} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("behaviourRecords.assignIncidents.table.title")}
                </h2>
                <p className="text-[12.5px] text-gray-400">
                  {t("behaviourRecords.assignIncidents.table.subtitle")}
                </p>
              </div>
            </div>

            {/* Search Field */}
            <div className="flex items-center gap-3 mt-3 md:mt-0">
              <Input
                placeholder={t("behaviourRecords.assignIncidents.form.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-64 h-10 placeholder:text-gray-400/60 placeholder:font-normal"
              />

               <ExportMenu
                  model="school.student"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "admission_no",
                    "first_name",
                    "class_.name",
                    "gender",
                    "mobile_number",
                    "total_points"
                  ]}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  disabled={loading || filteredStudentsIncidents.length === 0}
                />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
          {actions?.includes("VIEW") && (
            <CommonTable
              data={paginatedIncidents}
              title={t("behaviourRecords.assignIncidents.table.title")}
              loading={loading}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredStudentsIncidents.length}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              columns={columns.map((col) =>
                col.accessor === "actions"
                  ? {
                    ...col,
                    cell: (_: unknown, row: StudentIncidents) => (
                      <div className="flex items-center gap-4">
                        {(actions?.includes("EDIT") || actions?.includes("ADD")) && (
                          <button
                            type="button"
                            title={t("behaviourRecords.assignIncidents.actions.assignIncident")}
                            className="cursor-pointer"
                            onClick={() => handleEdit(row)}
                          >
                            <RiEdit2Fill
                              size={22}
                              className="text-gray-400 hover:text-lime-600"
                            />
                          </button>
                        )}
                        {actions?.includes("DELETE") && (
                          <button
                            type="button"
                            title={t("behaviourRecords.assignIncidents.actions.viewIncidents")}
                            className="cursor-pointer"
                            onClick={() => handleDelete(row)}
                            disabled={loading}
                          >
                            <GiHamburgerMenu
                              size={22}
                              className="text-gray-400 hover:text-red-700"
                            />
                          </button>
                        )}
                      </div>
                    ),
                  }
                  : col
              )}
            />
          )}
          </div>
        </div>
      )}


      <Modal
        isOpen={editModalOpen}
        onClose={handleEditCancel}
        title={t("behaviourRecords.assignIncidents.modal.assignIncident")}
        size="xl" // Use lg instead of xl for better proportions
      >
        <AssignIncident
          studentsId={studentId}
          onSave={handleIncidentSaved} // Pass the callback
        />
      </Modal>

      <Modal
        isOpen={deleteModalOpen}
        onClose={handleDeleteCancel}
        title={t("behaviourRecords.assignIncidents.modal.viewAssignedIncidents")}
        size="xl"
      >
        <ViewAssignedIncidents
          studentId={studentToDelete}
          onSave={handleDeleteSaved}
        />
      </Modal>
    </Stack>
  );
}
