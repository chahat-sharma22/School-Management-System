"use client";
import React, { useState, useEffect, useCallback } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import type { Column } from "@/components/ui/CommonTable";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import {
  listStudents,
  updateStudent,
} from "@/lib/api/student-info/student-details";
import Link from "next/link";
import { useTranslation } from "react-i18next";


import {  deleteStudents, 
  deleteAllStudents} from "@/shared/services/bulk-delete/bulk";

import { listStudentCategories } from "@/lib/api/student-info/student-category";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useRef } from "react";
import { getCurrentTenantId } from "@/lib/utils";

interface ClassSection {
  id: number;
  class_: number;
  "class_.name"?: string;
  section: number;
  "section.name"?: string;
  "tenant.name"?: string;
}

type StudentTableRow = {
  id: number;
  admissionNumber: string;
  studentName: string;
  rollNumber: string;
  classSection: string;
  dob: string;
  gender: string;
  category: string;
  parentNumber: string;
  email: string;
  status: string;
};

export default function StudentsDetailsPage() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [searchClass, setSearchClass] = useState<number | null>(null);
  const [searchSection, setSearchSection] = useState<number | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [tableSearchKeyword, setTableSearchKeyword] = useState("");
  const [students, setStudents] = useState<StudentTableRow[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [disableModalOpen, setDisableModalOpen] = useState(false);
  const [deleteAllModalOpen, setDeleteAllModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<StudentTableRow | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<StudentTableRow[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [showTable, setShowTable] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
  const tableRef = useRef<HTMLDivElement | null>(null);

  // fetch classes and categories
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const cls = await fetchClasses();
        setClasses(cls || []);
        const catRes = await listStudentCategories();
        let cats: { id: number; name: string }[] = [];
        if (Array.isArray(catRes)) cats = catRes;
        else if (catRes && Array.isArray(catRes.result)) cats = catRes.result;
        setCategories(cats || []);
      } catch {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.bulkDelete.Failed to load initial data!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    };
    fetchInitialData();
  }, []);

  // fetch sections dynamically when class selected
  useEffect(() => {
    const fetchSectionsForClass = async () => {
      if (searchClass) {
        setLoadingSections(true);
        try {
          const classSections = await fetchSections([searchClass]);
          if (Array.isArray(classSections) && classSections.length > 0) {
            const sectionList = classSections.flatMap((cs) =>
              Array.isArray(cs["sections."])
                ? cs["sections."].map((section) => ({
                    id: section.id,
                    name: section.name || "Unknown",
                  }))
                : []
            );
            const uniqueSections = Array.from(
              new Map(sectionList.map((s) => [s.id, s])).values()
            );
            setSections(uniqueSections);
          } else setSections([]);
          setSearchSection(null);
        } catch {
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("studentInformation.bulkDelete.Failed to fetch sections!")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        } finally {
          setLoadingSections(false);
        }
      } else {
        setSections([]);
        setSearchSection(null);
      }
    };
    fetchSectionsForClass();
  }, [searchClass]);

  // fetch students
  const fetchStudents = useCallback(
    async (page = 1, size = 10) => {
      if (!searchClass || !searchSection) return;
      const domain: any[] = [["status", "=", "active"]];
      domain.push(["class_sections.class_", "=", searchClass]);
      domain.push(["class_sections.section", "=", searchSection]);
      if (searchKeyword && searchKeyword.trim() !== "") {
        domain.push([
          "OR",
          ["first_name", "ilike", searchKeyword],
          ["last_name", "ilike", searchKeyword],
          ["admission_no", "ilike", searchKeyword],
          ["roll_number", "ilike", searchKeyword],
          ["national_id_number", "ilike", searchKeyword],
          ["local_id_number", "ilike", searchKeyword],
        ]);
      }
      try {
        const res = await listStudents({ domain, page, size });
        const data = Array.isArray(res?.result) ? res.result : [];
        setStudents(
          data.map((s: Record<string, unknown>) => {
            const className =
              classes.find((c) => c.id === s.class_)?.name || String(s.class_);
            const categoryName =
              categories.find((cat) => cat.id === s.category)?.name ||
              String(s.category);
            return {
              id: s.id as number,
              admissionNumber: (s.admission_no as string) || "",
              studentName:
                `${(s.first_name as string) ?? ""} ${
                  (s.last_name as string) ?? ""
                }`.trim() || "Unknown",
              rollNumber: (s.roll_number as string) || "",
              classSection: className,
              dob:
                (s.date_of_birth ? formatTrytonDate(s.date_of_birth) : "") || "",
              gender: (s.gender as string) || "",
              category: categoryName,
              parentNumber: (s.mobile_number as string) || "",
              email: (s.email as string) || "",
              status: (s.status as string) || "inactive",
            };
          })
        );
        setTotalItems(res?.count || 0);
        setCurrentPage(page);
        setPageSize(size);
        setShowTable(true);
        setSelectedStudents([]); // clear selection on refresh
      } catch {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.bulkDelete.Failed to fetch students!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    },
    [classes, categories, searchClass, searchSection, searchKeyword]
  );

  const handleSearch = () => {
    if (!searchClass || !searchSection) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.bulkDelete.Please select both class and section!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }
    setTableSearchKeyword(""); // Clear table search when performing new API search
    fetchStudents(1, pageSize);
  };

  const formatDate = (d: string) => {
    const date = new Date(d);
    return isNaN(date.getTime()) ? d : date.toLocaleDateString("en-GB");
  };

  const formatTrytonDate = (date: any): string => {
    if (typeof date === "string") return formatDate(date);
    if (
      typeof date === "object" &&
      date?.__class__ === "date" &&
      date.year &&
      date.month &&
      date.day
    ) {
      const dd = String(date.day).padStart(2, "0");
      const mm = String(date.month).padStart(2, "0");
      return `${dd}/${mm}/${date.year}`;
    }
    return "";
  };

  const handleToggleStatus = async (student: StudentTableRow) => {
    try {
      const newStatus = student.status === "active" ? "inactive" : "active";
      await updateStudent(student.id, { status: newStatus });
      setDisableModalOpen(false);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={`Student status updated to ${newStatus}!`}
          subText={student.studentName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      fetchStudents(currentPage, pageSize);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.bulkDelete.Failed to update student status")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleBulkDeleteConfirm = async () => {
  setBulkDeleteModalOpen(false);
  try {
    if (selectedStudents.length === 0) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Please select at least one student!"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }

    const studentIds = selectedStudents.map((s) => s.id);
    await deleteStudents(studentIds);

    toast.custom((t) => (
      <Toast
        type="success"
        message="Selected students deleted successfully!"
        onClose={() => toast.dismiss(t.id)}
      />
    ));

    await fetchStudents(currentPage, pageSize);
  } catch {
    toast.custom((t) => (
      <Toast
        type="error"
        message="Failed to delete selected students!"
        onClose={() => toast.dismiss(t.id)}
      />
    ));
  }
};


  // ✅ Dynamic multi delete
  const handleDeleteSelected = async () => {
    try {
      if (selectedStudents.length === 0) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.bulkDelete.Please select at least one student!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        return;
      }
      const studentIds = selectedStudents.map((s) => s.id);
      await deleteStudents(studentIds);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.bulkDelete.Selected students deleted successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await fetchStudents(currentPage, pageSize);
    } catch {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.bulkDelete.Failed to delete selected students!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleDeleteAllConfirm = async () => {
    setDeleteAllModalOpen(false);
    try {
      await deleteAllStudents();
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.bulkDelete.All students deleted successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setStudents([]);
      setShowTable(false);
    } catch {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.bulkDelete.Failed to delete all students!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  // Table Columns
  const columns: Column<StudentTableRow>[] = [
    {
      header: (
        <input
          type="checkbox"
          checked={
            selectedStudents.length > 0 &&
            selectedStudents.length === students.length
          }
          onChange={(e) =>
            setSelectedStudents(e.target.checked ? [...students] : [])
          }
        />
      ),
      accessor: "select",
      cell: (_: unknown, row: StudentTableRow) => (
        <input
          type="checkbox"
          checked={selectedStudents.some((s) => s.id === row.id)}
          onChange={(e) =>
            setSelectedStudents((prev) =>
              e.target.checked
                ? [...prev, row]
                : prev.filter((s) => s.id !== row.id)
            )
          }
        />
      ),
    },
    { header: t("studentInformation.bulkDelete.Adm No."), accessor: "admissionNumber" },
    {
  header: t("studentInformation.bulkDelete.Student"),
  accessor: "studentName",
  cell: (_: unknown, row: StudentTableRow) => (
    <Link
      href={`/school-admin/profile?id=${row.id}&role=student`}
      className="text-[#4E99AD] hover:underline cursor-pointer"
    >
      {row.studentName}
    </Link>
  ),
},
    // { header: t("studentInformation.bulkDelete.Roll No."), accessor: "rollNumber" },
    { header: t("studentInformation.bulkDelete.Class"), accessor: "classSection" },
    { header: t("studentInformation.bulkDelete.DOB"), accessor: "dob" },
    { header: t("studentInformation.bulkDelete.Gender"), accessor: "gender" },
    { header: t("studentInformation.bulkDelete.Category"), accessor: "category" },
    { header: t("studentInformation.bulkDelete.Contact No."), accessor: "parentNumber" },
    // {
    //   header: t("studentInformation.bulkDelete.Status"),
    //   accessor: "status",
    //   cell: (_: unknown, row: StudentTableRow) => (
    //     <div className="flex items-center justify-center">
    //       <label className="relative inline-block w-11 h-6 cursor-pointer">
    //         <input
    //           type="checkbox"
    //           checked={row.status === "active"}
    //           onChange={() => {
    //             setStudentToDelete(row);
    //             setDisableModalOpen(true);
    //           }}
    //           className="opacity-0 w-0 h-0"
    //         />
    //         <span
    //           className={`absolute inset-0 transition-colors duration-300 rounded-full border ${
    //             row.status === "active"
    //               ? "bg-[#4E99AD] bordr-[#4E99AD]"
    //               : "bg-gray-200 border-gray-300"
    //           }`}
    //         />
    //         <span
    //           className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform duration-300 ${
    //             row.status === "active" ? "translate-x-5" : "translate-x-0"
    //           }`}
    //         />
    //       </label>
    //     </div>
    //   ),
    // },
  ];

  const buildExportFilters = (search = ""): any[] => {
  const filters: any[] = [];
  const tenantId = getCurrentTenantId() ?? null;
  if (tenantId) {
    filters.push(["tenant", "=", Number(tenantId)], ["status", "=", "active"]);
  }
  if (searchClass) {
    filters.push(["class_", "=", searchClass], ["section", "=", searchSection]);
  }
  if (search && search.trim() !== "") {
    filters.push(
      [
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["class_.name", "ilike", `%${search}%`],
            ["section.name", "ilike", `%${search}%`],
            ["first_name", "ilike", `%${search}%`],
            ["last_name", "ilike", `%${search}%`],
            ["category.name", "ilike", `%${search}%`],
            ["gender", "ilike", `%${search}%`],
            // ["roll_number", "ilike", `%${search}%`],
            ["admission_no", "ilike", `%${search}%`],
          ],
        ],
      ]
    );
  }
  return filters;
};

  return (
  <Stack gap={6}>
    {/* Search Section */}
    <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      <div className="flex items-center p-4">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-4 mr-4">
          <PiStudentFill size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
            {t("studentInformation.bulkDelete.Search Students")}
          </h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
            {t("studentInformation.bulkDelete.Search students by class, section or keyword")}
          </div>
        </div>
      </div>

      <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
        <Flex gap={4} className="w-full items-end">
          <FormField label={t("studentInformation.bulkDelete.Class")} required className="flex-1">
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              value={searchClass ?? ""}
              onChange={(e) => setSearchClass(Number(e.target.value) || null)}
            >
              <option value="">{t("studentInformation.bulkDelete.All Classes")}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t("studentInformation.bulkDelete.Section")} required className="flex-1">
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              value={searchSection ?? ""}
              onChange={(e) => setSearchSection(Number(e.target.value) || null)}
              disabled={!searchClass || loadingSections}
            >
              <option value="">{t("studentInformation.bulkDelete.All Sections")}</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t("studentInformation.bulkDelete.Search By Keyword")} className="flex-1">
            <Input
              placeholder={t("studentInformation.bulkDelete.Search by name, roll no, etc.")}
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
            />
          </FormField>
        </Flex>
        <Flex gap={4} className="w-full justify-end">
          <Button
            type="button"
            text={t("studentInformation.bulkDelete.Search")}
            onClick={handleSearch}
            disabled={!searchClass || !searchSection || loadingSections}
          />
        </Flex>
      </form>
    </section>
{/* Table Section */}
{showTable && (
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    {/* Header Section */}
    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
      {/* Left: Title & Subtitle with translations */}
      <div className="flex items-center gap-3">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
          <PiStudentFill size={24} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t("studentInformation.bulkDelete.Student List")}
          </h2>
          <p className="text-[12.5px] text-gray-400">
            {t("studentInformation.bulkDelete.List of Students of Classes")}
          </p>
        </div>
      </div>

      {/* Right: Search + Actions */}
      <div className="flex items-center gap-3 mt-3 md:mt-0">
        <Input
          placeholder={t("studentInformation.bulkDelete.Search")}
          value={tableSearchKeyword}
          onChange={(e) => setTableSearchKeyword(e.target.value)}
          className="w-64 h-10 placeholder:text-gray-400/60 placeholder:font-normal"
        /> 
        
        <ExportMenu
          model="school.student"
          userId={Number(localStorage.getItem("userId")) || 1}
          fields={[
            "admission_no",
            "date_of_birth",
            "class_.name",
            "section.name",
            "roll_number",
            "mobile_number",
            "status",
            "email",
            "first_name",
            "gender",
            "category.name",
          ]}
          options={["csv", "excel", "pdf", "print"]}
          tableRef={tableRef}
          filters={buildExportFilters(tableSearchKeyword || searchKeyword)}
        />

        <Button
          type="button"
          text={t("studentInformation.bulkDelete.Delete")}
          // onClick={handleDeleteSelected}
          onClick={() => setBulkDeleteModalOpen(true)}
          disabled={selectedStudents.length === 0}
        />
      </div>
    </div>

    {/* Table */}
    <div ref={tableRef} className="table-print-container">
      <CommonTable
        // icon={<PiStudentFill size={28} />}
        // subTitle={t("studentInformation.bulkDelete.List of Students of Classes")}
        columns={columns}
        data={(() => {
          if (!tableSearchKeyword.trim()) return students;
          const keyword = tableSearchKeyword.toLowerCase();
          return students.filter((student) =>
            student.admissionNumber.toLowerCase().includes(keyword) ||
            student.studentName.toLowerCase().includes(keyword) ||
            // student.rollNumber.toLowerCase().includes(keyword) ||
            student.classSection.toLowerCase().includes(keyword) ||
            student.dob.toLowerCase().includes(keyword) ||
            student.gender.toLowerCase().includes(keyword) ||
            student.category.toLowerCase().includes(keyword) ||
            student.parentNumber.toLowerCase().includes(keyword) ||
            student.email.toLowerCase().includes(keyword)
          );
        })()}
        // title={
        //   <span className="text-lg font-semibold">
        //     {t("studentInformation.bulkDelete.Student List")}
        //   </span>
        // }
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={(page) => fetchStudents(page, pageSize)}
        onPageSizeChange={(size) => fetchStudents(1, size)}
      />
    </div>
  </div>
)}

  {/* Confirm Modals */}
<ConfirmModal
  isOpen={disableModalOpen}
  onClose={() => setDisableModalOpen(false)}
  onConfirm={() => studentToDelete && handleToggleStatus(studentToDelete)}
  title={t("studentInformation.bulkDelete.Are you sure?")}
  message={t(
    "studentInformation.bulkDelete.This action will change the student status",
    {
      action: studentToDelete?.status === "active" ? t("studentInformation.bulkDelete.deactivate") : t("studentInformation.bulkDelete.active"),
      student: studentToDelete
        ? `(${studentToDelete.studentName || `ID: ${studentToDelete.id}`})`
        : "",
    }
  )}
  confirmLabel={
    studentToDelete?.status === "active"
      ? t("studentInformation.bulkDelete.Yes, Disable It")
      : t("studentInformation.bulkDelete.Yes, Enable It")
  }
  cancelLabel={t("studentInformation.bulkDelete.Cancel")}
  type="delete"
/>

<ConfirmModal
  isOpen={deleteAllModalOpen}
  onClose={() => setDeleteAllModalOpen(false)}
  onConfirm={handleDeleteAllConfirm}
  title={t("studentInformation.bulkDelete.Delete All Students?")}
  message={t(
    "studentInformation.bulkDelete.This will permanently delete all students. You won't be able to revert this action!"
  )}
  confirmLabel={t("studentInformation.bulkDelete.Yes, Delete All")}
  cancelLabel={t("studentInformation.bulkDelete.Cancel")}
  type="delete"
/>

<ConfirmModal
  isOpen={bulkDeleteModalOpen}
  onClose={() => setBulkDeleteModalOpen(false)}
  onConfirm={handleBulkDeleteConfirm}
  title={t("studentInformation.bulkDelete.Delete Selected Students?")}
  message={t(
    "studentInformation.bulkDelete.This will permanently delete the selected students. You cannot undo this action!"
  )}
  confirmLabel={t("studentInformation.bulkDelete.Yes, Delete Selected")}
  cancelLabel={t("studentInformation.bulkDelete.Cancel")}
  type="delete"
/>

</Stack>

);
}