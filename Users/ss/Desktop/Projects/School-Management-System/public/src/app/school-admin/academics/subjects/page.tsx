"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Card from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";
import {
  fetchSubjects,
  fetchSubjectsOriginal,
  createSubject,
  deleteSubject,
  updateSubject
} from "@/lib/api/academics/subjects";
import Stack from "@/components/ui/Stack";
import { LiaBookSolid } from "react-icons/lia";
import Flex from "@/components/ui/Flex";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import RadioButton from "@/components/ui/RadioButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import Spinner from "@/components/ui/Spinner";

interface SubjectRow {
  [key: string]: unknown;
  id: number;
  name: string;
  code: string;
  type: "theory" | "practical";
}

export default function SubjectsPage() {
  const { t } = useTranslation();

  const [subjectName, setSubjectName] = useState("");
  const [subjectType, setSubjectType] = useState<"theory" | "practical">("theory");
  const [subjectCode, setSubjectCode] = useState("");
  const [allSubjects, setAllSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const actions = getModuleActions("Academics", "Subjects");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectRow | null>(null);
  const [originalSubjectName, setOriginalSubjectName] = useState("");
  const [originalSubjectCode, setOriginalSubjectCode] = useState("");
  const [originalSubjectType, setOriginalSubjectType] = useState<"theory" | "practical">("theory");

  // Delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<SubjectRow | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  // Save confirmation
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingSubjectData, setPendingSubjectData] = useState<{
    name: string;
    code: string;
    type: "theory" | "practical";
  } | null>(null);

  const fetchSubjectsData = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSubjectsOriginal();
      let records = [];
      let total = 0;

      if (Array.isArray(res)) {
        records = res;
        total = res.length;
      } else if (res?.result?.records) {
        records = res.result.records;
        total = res.result.total || res.result.records.length;
      }

      setAllSubjects(records.sort((a: SubjectRow, b: SubjectRow) => b.id - a.id));
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("subjects.toastFetchError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjectsData(currentPage, pageSize);
  }, []);

  const filteredSubjects = useMemo(() => {
    if (!search.trim()) return allSubjects;
    return allSubjects.filter(
      (s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.code.toLowerCase().includes(search.toLowerCase()) ||
        s.type.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, allSubjects]);

  const paginatedSubjects = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredSubjects.slice(startIndex, endIndex);
  }, [filteredSubjects, currentPage, pageSize]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) filters.push(["tenant", "=", tenantId]);
    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", tenantId],
          ["OR", ["name", "ilike", `%${search}%`], ["type", "ilike", `%${search}%`], ["code", "ilike", `%${search}%`]]
        ]
      ]);
    }
    return filters;
  };

  // Handle form submission for both add and edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSubjectName = subjectName.trim();
    const trimmedSubjectCode = subjectCode.trim();

    if (!trimmedSubjectName || !trimmedSubjectCode) {
      toast.custom((t) => (
        <Toast type="error" message="Subject name and code are required." onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    // Check for duplicate subject code only (case-insensitive)
    const duplicateCode = allSubjects.some(
      (subject) =>
        subject.code.toLowerCase() === trimmedSubjectCode.toLowerCase() &&
        (!isEditing || subject.id !== editingSubject?.id)
    );

    if (duplicateCode) {
      toast.custom((t) => (
        <Toast type="error" message="Subject code should be unique." onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    if (isEditing) {
      // Show save confirmation modal for editing
      setPendingSubjectData({
        name: trimmedSubjectName,
        code: trimmedSubjectCode,
        type: subjectType
      });
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new subject
      await performSave(trimmedSubjectName, trimmedSubjectCode, subjectType);
    }
  };

  const performSave = async (name: string, code: string, type: "theory" | "practical") => {
    setSubmitting(true);
    try {
      if (isEditing && editingSubject) {
        await updateSubject([editingSubject.id], {
          name,
          code,
          type
        });
        toast.custom((t) => (
          <Toast
            type="success"
            message="Subject updated successfully!"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else {
        await createSubject({
          name,
          type,
          code
        });
        toast.custom((t) => (
          <Toast type="info" message="Subject added successfully!" onClose={() => toast.dismiss(t.id)} />
        ));
      }

      // Refresh the data
      await fetchSubjectsData(currentPage, pageSize);
      handleCancelEdit();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "message" in err) {
        toast.custom((t) => (
          <Toast
            type="error"
            message={
              (err as { message?: string }).message?.toLowerCase().includes("duplicate")
                ? "Subject code should be unique."
                : `${(err as { message?: string }).message || ""}`
            }
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else {
        toast.custom((t) => (
          <Toast
            type="error"
            message={isEditing ? "Failed to update subject." : "Failed to create subject."}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const confirmSave = async () => {
    if (pendingSubjectData) {
      await performSave(pendingSubjectData.name, pendingSubjectData.code, pendingSubjectData.type);
    }
    setSaveModalOpen(false);
    setPendingSubjectData(null);
  };

  const handleEdit = (subject: SubjectRow) => {
    setIsEditing(true);
    setEditingSubject(subject);
    setSubjectName(subject.name);
    setSubjectCode(subject.code);
    setSubjectType(subject.type);
    setOriginalSubjectName(subject.name);
    setOriginalSubjectCode(subject.code);
    setOriginalSubjectType(subject.type);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingSubject(null);
    setSubjectName("");
    setSubjectCode("");
    setSubjectType("theory");
    setOriginalSubjectName("");
    setOriginalSubjectCode("");
    setOriginalSubjectType("theory");
  };

  const openDeleteModal = (subject: SubjectRow) => {
    setSubjectToDelete(subject);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!subjectToDelete) return;
    setLoading(true);
    try {
      await deleteSubject(subjectToDelete.id);
      // Refresh the data
      await fetchSubjectsData(currentPage, pageSize);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Subject deleted successfully!"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } catch {
      toast.custom((t) => (
        <Toast type="error" message="Failed to delete subject. Please try again." onClose={() => toast.dismiss(t.id)} />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setSubjectToDelete(null);
    }
  };

  const hasChanges =
    subjectName.trim() !== originalSubjectName ||
    subjectCode.trim() !== originalSubjectCode ||
    subjectType !== originalSubjectType;

  const columns: Column<SubjectRow>[] = [
    { header: t("subjects.subjectName"), accessor: "name" },
    { header: t("subjects.subjectCode"), accessor: "code" },
    {
      header: t("subjects.subjectType"),
      accessor: "type",
      cell: (_: unknown, row: SubjectRow) => (row.type ? t(`subjects.${row.type}`) : "N/A")
    },
    {
      header: "actions",
      accessor: "actions",
      cell: (_: unknown, row: SubjectRow) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && <button type="button" onClick={() => handleEdit(row)} disabled={loading}>
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button type="button" onClick={() => openDeleteModal(row)} disabled={loading}>
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>}
        </div>
      )
    }
  ];

  return (
    <Stack gap={6}>

      {actions?.includes("ADD") && (
              <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
              <div className="flex items-center p-4">
                <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
                  <LiaBookSolid size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-medium text-gray-800">
                    {isEditing ? t("subjects.editSubject") : t("subjects.addSubject")}
                  </h2>
                  <div className="text-sm text-gray-400 mt-1.5">
                    {isEditing
                      ? t("subjects.editSubjectDesc", { subject: subjectName || editingSubject?.name })
                      : t("subjects.addSubjectDesc")}
                  </div>
                </div>
              </div>
      
              <form onSubmit={handleSubmit} className="max-w-screen-2xl w-full p-4 flex flex-col gap-4">
                <Flex gap={4} className="w-full items-end">
                  <FormField label={t("subjects.subjectName")} required className="flex-1">
                    <Input
                      placeholder={t("subjects.subjectName")}
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                    />
                  </FormField>
      
                  <FormField label={t("subjects.subjectCode")} required className="flex-1">
                    <Input
                      placeholder={t("subjects.subjectCode")}
                      value={subjectCode}
                      onChange={(e) => setSubjectCode(e.target.value.replace(/[^a-zA-Z0-9]/g, ""))}
                    />
                  </FormField>
      
                  <FormField label={t("subjects.subjectType")} required>
                    <div className="flex gap-6 mt-2 items-center">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <RadioButton
                          checked={subjectType === "theory"}
                          onChange={() => setSubjectType("theory")}
                          name="subjectType"
                          value="theory"
                        />
                        {t("subjects.theory")}
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <RadioButton
                          checked={subjectType === "practical"}
                          onChange={() => setSubjectType("practical")}
                          name="subjectType"
                          value="practical"
                        />
                        {t("subjects.practical")}
                      </label>
                    </div>
                  </FormField>
      
                  <div className="pt-6 flex gap-2">
                    {isEditing ? (
                      <>
                        <button
                          type="submit"
                          disabled={!hasChanges || submitting}
                          className={`px-6 py-1.5 rounded ${
                            hasChanges && !submitting ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90" : "bg-gray-300 text-gray-500"
                          }`}
                        >
                          {submitting ? t("subjects.saving") : t("subjects.save")}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={submitting}
                          className="px-6 py-1.5 rounded border border-gray-300"
                        >
                          {t("subjects.cancel")}
                        </button>
                      </>
                    ) : (
                      <button type="submit" className="bg-[#4E99AD] text-white px-6 py-1.5 rounded" disabled={submitting}>
                        {submitting ? t("subjects.adding") : t("subjects.add")}
                      </button>
                    )}
                  </div>
                </Flex>
              </form>
            </section>
      )}
{/* Subjects Table with translations */}
<section>
  {/* <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"> */}


    <div ref={tableRef} className="table-print-container">
      {loading ? (
        <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
                            <Spinner size={40} color="#4E99AD" />
                          </div>
      ) : (
        <CommonTable<SubjectRow>
          columns={columns}
          data={paginatedSubjects}
          pageSize={pageSize}
          totalItems={filteredSubjects.length}
          currentPage={currentPage}
          onPageChange={(page) => setCurrentPage(page)}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          loading={loading}
          title={t("subjects.subjectList")}
          subTitle={t("subjects.subjectListSub")}
          icon={<LiaBookSolid size={22} />}
          titleRight={
            <div className="flex items-center justify-between w-full max-w-md">
              <Input
                placeholder={t("subjects.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10"
              />
              <ExportMenu
                model="school.subject"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name", "type", "code"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || filteredSubjects.length === 0}
              />
            </div>
          }
        />
      )}
    </div>
  {/* </div> */}
</section>


      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("subjects.deleteSubjectTitle")}
        message={t("subjects.deleteSubjectMsg", { name: subjectToDelete?.name })}
        confirmLabel={t("subjects.confirmDelete")}
        cancelLabel={t("subjects.cancelLabel")}
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("subjects.saveChangesTitle")}
        message={t("subjects.saveChangesMsg", { name: pendingSubjectData?.name })}
        confirmLabel={t("subjects.confirmSave")}
        cancelLabel={t("subjects.cancelLabel")}
      />
    </Stack>
  );
}
