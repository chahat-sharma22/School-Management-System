"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import { RiEdit2Fill, RiDeleteBin5Fill, RiEyeFill, RiPrinterFill, RiMoneyDollarCircleFill } from "react-icons/ri";
import type { Column } from "@/components/ui/CommonTable";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { listStudents } from "@/lib/api/student-info/student-details";
import { listStudentCategories } from "@/lib/api/student-info/student-category";
import {
  createStudent,
  updateStudent,
  deleteStudent,
} from "@/lib/api/student-info/student-details";
import { downloadStudentProfilePDF } from "@/shared/services/student/downloadprofilepdf/page"; // Adjust the import path as needed
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
interface ClassSection {
  id: number;
  class_: number;
  "class_.name"?: string; // Made optional to handle potential missing fields
  section: number;
  "section.name"?: string; // Made optional to handle potential missing fields
  "tenant.name"?: string; // Made optional to handle potential missing fields
}
type StudentTableRow = {
  id: number;
  admissionNumber: string;
  studentName: string;
  fatherName: string;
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
  const [students, setStudents] = useState<StudentTableRow[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>(
    []
  );
  const actions = getModuleActions("Student Information", "Student Details");
  const tableRef = useRef<HTMLDivElement>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [disableModalOpen, setDisableModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] =
    useState<StudentTableRow | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [showTable, setShowTable] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false); // Add loading state for sections
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const cls = await fetchClasses();
        setClasses(cls || []); // Ensure classes is always an array
        const catRes = await listStudentCategories();
        let cats: { id: number; name: string }[] = [];
        if (Array.isArray(catRes)) {
          cats = catRes;
        } else if (catRes && Array.isArray(catRes.result)) {
          cats = catRes.result;
        }
        setCategories(cats || []);
      } catch (err) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentDetails.Failed to load initial data!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    };
    fetchInitialData();
  }, []);

  // Debounce search input
  useEffect(() => {
    if (!searchClass || !searchSection) return;

    const delayDebounce = setTimeout(() => {
      fetchStudents(1, pageSize);   // hit API automatically
    }, 300); // 300ms debounce

    return () => clearTimeout(delayDebounce);
  }, [searchKeyword]);   // runs when keyword changes


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["status", "=", "active"]);
    }
    if (searchClass) {
      filters.push(["class_", "=", searchClass], ["section", "=", searchSection]);
    }
    if (search) {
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
              ["roll_number", "ilike", `%${search}%`],
              ["admission_no", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };


  // Fetch sections dynamically when a class is selected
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
            // Optional: remove duplicates by ID
            const uniqueSections = Array.from(
              new Map(
                sectionList.map((section) => [section.id, section])
              ).values()
            );
            setSections(uniqueSections);
          } else {
            setSections([]);
          }
          setSearchSection(null); // Reset section selection
        } catch (err) {
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("studentInformation.studentDetails.Failed to fetch sections!")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
          setSections([]);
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
  const fetchStudents = useCallback(
    async (page = 1, size = 10) => {
      if (!searchClass || !searchSection) return;
      const domain: any[] = [["status", "=", "active"]];
      domain.push(["class_sections.class_", "=", searchClass]);
      domain.push(["class_sections.section", "=", searchSection]);
      if (searchKeyword && searchKeyword.trim() !== "") {
        domain.push([
          "OR",
          ["first_name", "ilike", `%${searchKeyword}%`],
          ["last_name", "ilike", `%${searchKeyword}%`],
          ["admission_no", "ilike", `%${searchKeyword}%`],
          ["roll_number", "ilike", `%${searchKeyword}%`],
          ["national_id_number", "ilike", `%${searchKeyword}%`],
          ["local_id_number", "ilike", `%${searchKeyword}%`],
        ]);
      }
      try {
        const res = await listStudents({ domain, page, size });
        const data = Array.isArray(res?.result) ? res.result : [];
        setStudents(
          data.map((s: Record<string, unknown>) => {
            let className = "";
            if (s.class_) {
              const found = classes.find((c) => c.id === s.class_);
              className = found ? found.name : String(s.class_);
            }
            let categoryName = "";
            if (s.category) {
              const found = categories.find((cat) => cat.id === s.category);
              categoryName = found ? found.name : String(s.category);
            }

            // Get father name from parents. array
            let fatherName = "";
            if (Array.isArray(s["parents."]) && s["parents."].length > 0) {
              fatherName = s["parents."][0]?.father_name || ""; // take the first father's name
            }

            return {
              id: s.id as number,
              admissionNumber: (s.admission_no as string) || "",
              fatherName,
              studentName:
                `${(s.first_name as string) ?? ""} ${(s.last_name as string) ?? ""
                  }`.trim() || "Unknown",
              rollNumber: (s.roll_number as string) || "",
              classSection: className,
              dob:
                (s.date_of_birth ? formatTrytonDate(s.date_of_birth) : "") ||
                "",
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
      } catch (err) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentDetails.Failed to fetch students!")}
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
          message={t("studentInformation.studentDetails.Please select both class and section!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }
    fetchStudents(1, pageSize);
  };
  function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString("en-GB");
  }
  function formatTrytonDate(date: any): string {
    if (typeof date === "string") {
      return formatDate(date);
    }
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
  }
  const handleDeleteClick = (student: StudentTableRow) => {
    setStudentToDelete(student);
    setDeleteModalOpen(true);
  };
  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setDeleteModalOpen(false);
    try {
      await deleteStudent(studentToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.studentDetails.Student deleted!")}
          subText={studentToDelete.studentName || `ID: ${studentToDelete.id}`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      fetchStudents(currentPage, pageSize);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Failed to delete student")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setStudentToDelete(null);
    }
  };
  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setStudentToDelete(null);
  };
  const handleToggleStatus = async (student: StudentTableRow) => {
    try {
      const newStatus = student.status === "active" ? "inactive" : "active";
      await updateStudent(student.id, { status: newStatus });
      setDisableModalOpen(false);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.studentDetails.statusUpdated", { status: newStatus })}
          subText={student.studentName || `ID: ${student.id}`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      fetchStudents(currentPage, pageSize);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Failed to update student status")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };
  const handleViewProfile = (student: StudentTableRow) => {
    const classId = classes.find((c) => c.name === student.classSection)?.id || "";
    window.location.href = `/school-admin/profile?role=student&class=${classId}&section=${searchSection}&id=${student.id}&status=active`;
  };
  const handlePrintProfile = async (studentId: number) => {
    try {
      await downloadStudentProfilePDF(studentId);
    } catch (err) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Failed to generate student profile PDF!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };
  const columns: Column<StudentTableRow>[] = [
    { header: t("studentInformation.studentDetails.Adm No."), accessor: "admissionNumber" },
    { header: t("studentInformation.studentDetails.Student"), accessor: "studentName" },
    { header: t("studentInformation.studentDetails.Roll No."), accessor: "rollNumber" },
    { header: t("studentInformation.studentDetails.Class"), accessor: "classSection" },
    { header: t("studentInformation.studentDetails.Father Name"), accessor: "fatherName" },
    { header: t("studentInformation.studentDetails.DOB"), accessor: "dob" },
    { header: t("studentInformation.studentDetails.Gender"), accessor: "gender" },
    { header: t("studentInformation.studentDetails.Category"), accessor: "category" },
    { header: t("studentInformation.studentDetails.Contact No."), accessor: "parentNumber" },
    {
      header: t("studentInformation.studentDetails.Action"),
      accessor: "action",
      cell: (_: unknown, row: StudentTableRow) => (
        <div className="flex items-center justify-start" style={{ width: "150px" }}>
          <button
            type="button"
            title={t("studentInformation.studentDetails.View Profile")}
            className="cursor-pointer mr-1"
            onClick={() => handleViewProfile(row)}
          >
            <RiEyeFill
              size={21}
              className="text-gray-400 hover:text-[#4E99AD]"
            />
          </button>
          {actions?.includes("EDIT") && (
            <button
              type="button"
              title={t("studentInformation.studentDetails.Edit")}
              className="cursor-pointer mr-1"
              onClick={() =>
                (window.location.href = `/school-admin/student-information/student-details/edit/${row.id}`)
              }
            >
              <RiEdit2Fill
                size={21}
                className="text-gray-400 hover:text-lime-600"
              />
            </button>
          )}
          <button
            type="button"
            title={t("studentInformation.studentDetails.Print")}
            className="cursor-pointer mr-1"
            onClick={() => handlePrintProfile(row.id)}
          >
            <RiPrinterFill
              size={21}
              className="text-gray-400 hover:text-green-600"
            />
          </button>
          <button
            type="button"
            title={t("studentInformation.studentDetails.Collect Fees")}
            className="cursor-pointer mr-1"
            onClick={() =>
              (window.location.href = `/school-admin/fees-details/collect-fees/${row.id}`)
            }
          >
            <RiMoneyDollarCircleFill
              size={21}
              className="text-gray-400 hover:text-green-600"
            />
          </button>
          {actions?.includes("EDIT") && (
            <label
              style={{
                fontSize: "12px",
                position: "relative",
                display: "inline-block",
                width: "2.8em",
                height: "1.6em",
              }}
            >
              <input
                type="checkbox"
                checked={row.status === "active"}
                onChange={() => {
                  setStudentToDelete(row);
                  setDisableModalOpen(true);
                }}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span
                style={{
                  position: "absolute",
                  cursor: "pointer",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: row.status === "active" ? "#4E99AD" : "#fff",
                  border: `1px solid ${row.status === "active" ? "#4E99AD" : "#adb5bd"
                    }`,
                  borderRadius: "30px",
                  transition: "0.4s",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    height: "1.2em",
                    width: "1.2em",
                    borderRadius: "20px",
                    left: row.status === "active" ? "1.3em" : "0.2em",
                    bottom: "0.2em",
                    backgroundColor: row.status === "active" ? "#fff" : "#adb5bd",
                    transition: "0.4s",
                  }}
                />
              </span>
            </label>
          )}
        </div>
      ),
    },
  ];
  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-4 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("studentInformation.studentDetails.searchStudent")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("studentInformation.studentDetails.Search students by class, section or by keyword")}
            </div>
          </div>
        </div>
        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("studentInformation.studentDetails.Class")} required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={searchClass ?? ""}
                onChange={(e) => setSearchClass(Number(e.target.value) || null)}
              >
                <option value="">{t("studentInformation.studentDetails.All Classes")}</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t("studentInformation.studentDetails.Section")} required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={searchSection ?? ""}
                onChange={(e) =>
                  setSearchSection(Number(e.target.value) || null)
                }
                disabled={!searchClass || loadingSections}
              >
                <option value="">{t("studentInformation.studentDetails.Select")}</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </FormField>
          </Flex>
          <Flex gap={4} className="w-full justify-end">
            <Button
              type="button"
              text={t("studentInformation.studentDetails.Search")}
              onClick={handleSearch}
              disabled={!searchClass || !searchSection || loadingSections}
            />
          </Flex>
        </form>
      </section>

      {showTable && (
        <section className="mt-4 max-w-screen-2xl w-full">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
              {/* Left: Icon + Title + Subtitle */}
              <div className="flex items-center gap-3">
                <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                  <PiStudentFill size={24} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {t("studentInformation.studentDetails.Student List")}
                  </h2>
                  <p className="text-[12.5px] text-gray-400">
                    {t("studentInformation.studentDetails.List of Students of Classes")}
                  </p>
                </div>
              </div>

              {/* Right: Search + Export */}
              <div className="flex items-center gap-3 mt-3 md:mt-0">
                {/* Search Input */}
                <Input
                  placeholder={t("studentInformation.studentDetails.Search...")}
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-64 h-10 placeholder:text-gray-400/60 placeholder:font-normal"
                />


                {/* Export Menu */}
                <ExportMenu
                  model="school.student"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "admission_no",
                    "date_of_birth",
                    "class_.name",
                    "father_name",
                    // "section.name",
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
                  filters={buildExportFilters(searchKeyword)}
                />
              </div>
            </div>

            {/* Table */}
            <div ref={tableRef} className="table-print-container">
              {actions?.includes("VIEW") && (
                <CommonTable
                  columns={columns}
                  data={students}
                  loading={false}
                  currentPage={currentPage}
                  pageSize={pageSize}
                  totalItems={totalItems}
                  onPageChange={(page) => fetchStudents(page, pageSize)}
                  onPageSizeChange={(size) => fetchStudents(1, size)}
                />
              )}
            </div>
          </div>
        </section>
      )}

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={t("studentInformation.studentDetails.Are you sure?")}
        // message={`This action will delete the student${studentToDelete
        //     ? ` (${studentToDelete.studentName || `ID: ${studentToDelete.id}`})`
        //     : ""
        //   }. You won't be able to revert this!`}
        message={t(
          "studentInformation.studentDetails.deleteMessage",
          {
            studentName: studentToDelete
              ? `(${studentToDelete.studentName || `ID: ${studentToDelete.id}`})`
              : ""
          }
        )}
        confirmLabel={t("studentInformation.studentDetails.Yes,delete it")}
        cancelLabel={t("studentInformation.studentDetails.Cancel")}
        type="delete"
      />
      <ConfirmModal
        isOpen={disableModalOpen}
        onClose={() => setDisableModalOpen(false)}
        onConfirm={() => studentToDelete && handleToggleStatus(studentToDelete)}
        title={t("studentInformation.studentDetails.Are you sure?")}
        // message={`This action will ${studentToDelete?.status === "active" ? "disable" : "enable"
        //   } the student${studentToDelete
        //     ? ` (${studentToDelete.studentName || `ID: ${studentToDelete.id}`})`
        //     : ""
        //   }!`}
        message={t(
          "studentInformation.studentDetails.diasableEnableMessage",
          {
            action: studentToDelete?.status === "active" ? t("studentInformation.studentDetails.Disable") : t("studentInformation.studentDetails.Enable"),
            studentName: studentToDelete
              ? `(${studentToDelete.studentName || `ID: ${studentToDelete.id}`})`
              : ""
          }
        )}
        confirmLabel={
          studentToDelete?.status === "active"
            ? t("studentInformation.studentDetails.Yes, Disable It")
            : t("studentInformation.studentDetails.Yes, Enable It")
        }
        cancelLabel={t("studentInformation.studentDetails.Cancel")}
        type="delete"
      />
    </Stack>
  );
}