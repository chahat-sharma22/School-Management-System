"use client";

import React, { useState, useEffect, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import { RiEyeFill } from 'react-icons/ri';
import type { Column } from "@/components/ui/CommonTable";
import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSections } from '@/lib/api/academics/sections';
import { fetchInactiveStudents, deleteStudent, updateStudent } from '@/lib/api/student-info/student-details';
import Toast from '@/components/ui/Toast';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Modal } from '@/components/ui/Modal';
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

function formatTrytonDate(date: any): string {
  if (typeof date === "string") {
    const d = new Date(date);
    if (!isNaN(d.getTime())) return d.toLocaleDateString("en-GB");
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
  const [classes, setClasses] = useState<{ id: number; name: string; sections: number[] }[]>([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [allSections, setAllSections] = useState<{ id: number; name: string }[]>([]);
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
  const [editStatus, setEditStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [studentToToggle, setStudentToToggle] = useState<any>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Student Information", "Disabled Students");

  // Fetch initial classes and sections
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

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["status", "=", "inactive"]);
    }
    if (selectedClass) {
      filters.push(["class_", "=", selectedClass], ["section", "=", selectedSection]);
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

  useEffect(() => {
    if (selectedClass) {
      const selected = classes.find(c => c.id === selectedClass);
      const sectionIds = selected?.sections || [];
      const filtered = allSections.filter(s => sectionIds.includes(s.id));
      setSections(filtered);
      setSelectedSection(filtered.length > 0 ? filtered[0].id : null);
    } else {
      setSections([]);
      setSelectedSection(null);
    }
  }, [selectedClass, classes, allSections]);

  const handleSearch = async (page = 1, size = 10) => {
    setLoading(true);
    try {
      const res = await fetchInactiveStudents({
        classId: selectedClass || undefined,
        sectionId: selectedSection || undefined,
        keyword: keyword || undefined,
        page,
        size,
      });
      setStudents(res?.result?.records || res?.result || res || []);
      setTotalItems(res?.count || 0);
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

  const handleViewProfile = (student: any) => {
    window.location.href = `/school-admin/profile?role=student&class=${selectedClass}&section=${selectedSection}&id=${student.id}&status=inactive`;
  };

  const handleToggleStatus = async (student: any) => {
    try {
      const newStatus = student.status === "active" ? "inactive" : "active";
      await updateStudent(student.id, { status: newStatus });
      toast.custom((toastInstance) => (
        <Toast
          type="success"
          message={`${t("studentInformation.disableStudent.Student status updated to")} ${newStatus}`}
          subText={student.first_name || `ID: ${student.id}`}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
      await handleSearch(currentPage, pageSize);
    } catch (err: any) {
      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message={t("studentInformation.disableStudent.Failed to update student status")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } finally {
      setToggleModalOpen(false);
      setStudentToToggle(null);
    }
  };

  const handleDeleteClick = (student: any) => {
    setStudentToDelete(student);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setDeleteModalOpen(false);
    setLoading(true);
    try {
      await deleteStudent(studentToDelete.id);
      toast.custom((toastInstance) => (
        <Toast
          type="success"
          message={t("studentInformation.disableStudent.Student deleted")}
          subText={`ID: ${studentToDelete.id}`}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
      await handleSearch();
    } catch (e: any) {
      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message={t("studentInformation.disableStudent.Failed to delete student")}
          subText={e?.message || ''}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } finally {
      setLoading(false);
      setStudentToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setStudentToDelete(null);
  };

  const handleEdit = (student: any) => {
    setStudentToEdit(student);
    setEditStatus(student.status || 'inactive');
    setEditModalOpen(true);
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
      toast.custom((toastInstance) => (
        <Toast
          type="success"
          message={t("studentInformation.disableStudent.Student status updated")}
          subText={`Status: ${editStatus}`}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
      setStudentToEdit(null);
      await handleSearch();
    } catch (e: any) {
      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message={t("studentInformation.disableStudent.Failed to update status")}
          subText={e?.message || ''}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleToggleClick = (student: any) => {
    setStudentToToggle(student);
    setToggleModalOpen(true);
  };

  const handleToggleCancel = () => {
    setToggleModalOpen(false);
    setStudentToToggle(null);
  };

  const columns: Column<any>[] = [
    { header: t("studentInformation.disableStudent.Admission No."), accessor: "admission_no" },
    { header: t("studentInformation.disableStudent.Student"), accessor: "first_name", cell: (_v, row) => `${row.first_name || ''} ${row.last_name || ''}` },
    { header: t("studentInformation.disableStudent.Roll No."), accessor: "roll_number" },
    { header: t("studentInformation.disableStudent.Class"), accessor: "class_" },
    { header: t("studentInformation.disableStudent.Parents"), accessor: "father_name", cell: (_v, row) => `${row.father_name || ''} / ${row.mother_name || ''}` },
    { header: t("studentInformation.disableStudent.DOB"), accessor: "date_of_birth", cell: (v) => formatTrytonDate(v) },
    { header: t("studentInformation.disableStudent.Gender"), accessor: "gender" },
    { header: t("studentInformation.disableStudent.Category"), accessor: "category" },
    { header: t("studentInformation.disableStudent.Contact No."), accessor: "mobile_number" },
    {
      header: t("studentInformation.disableStudent.Action"),
      accessor: "action",
      cell: (_: unknown, row: any) => {
        return (
          <div className="flex items-center gap-4">
            <button
              type="button"
              title={t("studentInformation.disableStudent.View Profile")}
              className="cursor-pointer mr-1"
              onClick={() => handleViewProfile(row)}
            >
              <RiEyeFill size={17} className="text-gray-400 hover:text-[#4E99AD]" />
            </button>
            {actions?.includes("EDIT") && (
              <label style={{
                fontSize: "14px",
                position: "relative",
                display: "inline-block",
                width: "2.8em",
                height: "1.6em",
              }}>
                <input
                  type="checkbox"
                  checked={row.status === "active"}
                  onChange={() => handleToggleClick(row)}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span style={{
                  position: "absolute",
                  cursor: "pointer",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: row.status === "active" ? "#4E99AD" : "#fff",
                  border: `1px solid ${row.status === "active" ? "#4E99AD" : "#adb5bd"}`,
                  borderRadius: "30px",
                  transition: "0.4s",
                }}>
                  <span style={{
                    position: "absolute",
                    height: "1.2em",
                    width: "1.2em",
                    borderRadius: "20px",
                    left: row.status === "active" ? "1.3em" : "0.2em",
                    bottom: "0.2em",
                    backgroundColor: row.status === "active" ? "#fff" : "#adb5bd",
                    transition: "0.4s",
                  }} />
                </span>
              </label>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Stack gap={6}>
      {/* Search Form Section */}
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium leading-none tracking-wide text-gray-800">
              {t("studentInformation.disableStudent.Search Disabled Students")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("studentInformation.disableStudent.Search disabled students by class, section or by keyword")}
            </div>
          </div>
        </div>

        <form className="max-w-screen-2xl w-full flex flex-col gap-4">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("studentInformation.disableStudent.Class")} required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={selectedClass ?? ''}
                onChange={(e) => setSelectedClass(Number(e.target.value) || null)}
              >
                <option value="">{t("studentInformation.disableStudent.Select")}</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </FormField>

            <FormField label={t("studentInformation.disableStudent.Section")} className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={selectedSection ?? ''}
                onChange={(e) => setSelectedSection(Number(e.target.value) || null)}
                disabled={!selectedClass}
              >
                <option value="">{t("studentInformation.disableStudent.Select")}</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </FormField>

            <FormField label={t("studentInformation.disableStudent.Search By Keyword")} className="flex-1">
              <Input
                className="flex-1"
                placeholder={t("studentInformation.disableStudent.Search By Student Name, Roll Number, Enroll Number, National Id, Local Id Etc.")}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </FormField>
          </Flex>

          <Flex gap={4} className="w-full justify-end">
            <Button type="button" text={t("studentInformation.disableStudent.Search")} onClick={() => handleSearch(1, pageSize)} />
          </Flex>
        </form>
      </section>

      {/* Table Section */}
      {showTable && (
        <div ref={tableRef} className="table-print-container">
          {actions?.includes("VIEW") && (
            <CommonTable
              icon={<PiStudentFill size={28} />}
              subTitle={t("studentInformation.disableStudent.List of Disabled Students of Classes")}
              title={t("studentInformation.disableStudent.Disabled Student List")}
              columns={columns}
              data={students}
              loading={loading}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              titleRight={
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
                    "first_name",
                    "gender",
                    "category.name"
                  ]}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(keyword)}
                />
              }
              onPageChange={(page) => handleSearch(page, pageSize)}
              onPageSizeChange={(size) => handleSearch(1, size)}
            />
          )}
        </div>
      )}

      {/* Modals */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={t("studentInformation.disableStudent.Are you sure?")}
        message={t("studentInformation.disableStudent.This action will delete the student", {
          studentId: studentToDelete ? `(ID: ${studentToDelete.id})` : ""
        })}
        confirmLabel={t("studentInformation.disableStudent.Yes, delete it")}
        cancelLabel={t("studentInformation.disableStudent.Cancel")}
        type="delete"
      />

      <Modal
        isOpen={editModalOpen}
        onClose={handleEditCancel}
        title={t("studentInformation.disableStudent.Edit Student Status")}
        size="sm"
      >
        {studentToEdit && (
          <form onSubmit={handleEditSave} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 rounded-md p-3 border border-gray-100">
                <FormField label={t("studentInformation.disableStudent.Admission No.")}>
                  <Input value={studentToEdit.admission_no} readOnly className="bg-gray-100 cursor-not-allowed" />
                </FormField>
                <FormField label={t("studentInformation.disableStudent.Roll No.")}>
                  <Input value={studentToEdit.roll_number} readOnly className="bg-gray-100 cursor-not-allowed" />
                </FormField>
                <FormField label={t("studentInformation.disableStudent.Name")}>
                  <Input value={`${studentToEdit.first_name} ${studentToEdit.last_name}`} readOnly className="bg-gray-100 cursor-not-allowed" />
                </FormField>
                <FormField label={t("studentInformation.disableStudent.Class")}>
                  <Input value={studentToEdit.class_} readOnly className="bg-gray-100 cursor-not-allowed" />
                </FormField>
              </div>
            </div>

            <FormField label={t("studentInformation.disableStudent.Status")} required>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={editStatus}
                onChange={e => setEditStatus(e.target.value)}
              >
                <option value="active">{t("studentInformation.disableStudent.Active")}</option>
                <option value="inactive">{t("studentInformation.disableStudent.Inactive")}</option>
                <option value="transferred">{t("studentInformation.disableStudent.Transferred")}</option>
                <option value="left">{t("studentInformation.disableStudent.Left")}</option>
                <option value="suspended">{t("studentInformation.disableStudent.Suspended")}</option>
              </select>
            </FormField>

            <div className="flex gap-2 justify-end mt-2">
              <Button text={t("studentInformation.disableStudent.Cancel")} type="button" onClick={handleEditCancel} variant="outlined" />
              <Button text={t("studentInformation.disableStudent.Save")} type="submit" loading={loading} />
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("studentInformation.disableStudent.Are you sure?")}
        message={t("studentInformation.disableStudent.This action will update the student status. Do you want to proceed?")}
        confirmLabel={t("studentInformation.disableStudent.Yes, update it")}
        cancelLabel={t("studentInformation.disableStudent.Cancel")}
        type="save"
      />

      <ConfirmModal
        isOpen={toggleModalOpen}
        onClose={handleToggleCancel}
        onConfirm={() => studentToToggle && handleToggleStatus(studentToToggle)}
        title={t("studentInformation.disableStudent.Are you sure?")}
        message={t("studentInformation.disableStudent.This action will toggle the student", {
          statusAction: studentToToggle?.status === "active"
            ? t("studentInformation.disableStudent.disable")
            : t("studentInformation.disableStudent.enable"),
          studentName: studentToToggle
            ? `(${studentToToggle.first_name || 'ID: ' + studentToToggle.id})`
            : ''
        })}
        confirmLabel={
          studentToToggle?.status === "active"
            ? t("studentInformation.disableStudent.Yes, Disable It")
            : t("studentInformation.disableStudent.Yes, Enable It")
        }
        cancelLabel={t("studentInformation.disableStudent.Cancel")}
        type="delete"
      />
    </Stack>
  );
}
