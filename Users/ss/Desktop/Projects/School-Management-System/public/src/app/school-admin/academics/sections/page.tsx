"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import CommonTable from "@/components/ui/CommonTable";
import {
  fetchSections,
  fetchSectionsOriginal,
  addSection,
  deleteSection,
  updateSection
} from "@/lib/api/academics/sections";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { TbSectionFilled, TbSection } from "react-icons/tb";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import Spinner from "@/components/ui/Spinner";
interface Section {
  id: number;
  name: string;
}
import { getCurrentTenantId } from "@/lib/utils";

// Define a local Column type for Section
interface Column<T = Record<string, unknown>> {
  header: string | React.ReactNode;
  accessor: string;
  cell?: ((value: unknown, row: T) => React.ReactNode) | React.ReactNode;
  className?: string;
}

export default function SectionsPage() {
  const { t } = useTranslation();
  const [sectionName, setSectionName] = useState("");
  const [allSections, setAllSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [originalSectionName, setOriginalSectionName] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [sectionToDelete, setSectionToDelete] = useState<Section | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingSectionName, setPendingSectionName] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Academics", "Sections");
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const fetchSectionsData = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      // For now, use the original function to get all data
      const res = await fetchSectionsOriginal();

      // Handle different response formats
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

      setAllSections(records.sort((a: Section, b: Section) => b.id - a.id));
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch sections");
    } finally {
      setLoading(false);
    }
  };

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", tenantId]);
    }
    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", tenantId],
          ["OR", ["name", "ilike", `%${search}%`]]
        ]
      ]);
    }
    return filters;
  };

  useEffect(() => {
    fetchSectionsData(currentPage, pageSize);
  }, []);

  // Handle search functionality
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Filter sections based on search term
  const filteredSections = useMemo(() => {
    if (!search.trim()) return allSections;
    return allSections.filter((section) => section.name.toLowerCase().includes(search.toLowerCase()));
  }, [search, allSections]);

  // Calculate paginated data
  const paginatedSections = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredSections.slice(startIndex, endIndex);
  }, [filteredSections, currentPage, pageSize]);

  // Handle form submission for both add and edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSectionName = sectionName.trim();
    if (!trimmedSectionName) {
      toast.custom((t) => (
        <Toast type="error" message="Section name cannot be empty." onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }
    // Check for duplicate section name (case-insensitive)
    const duplicate = allSections.some(
      (section) =>
        section.name.toLowerCase() === trimmedSectionName.toLowerCase() &&
        (!isEditing || section.id !== editingSection?.id)
    );
    if (duplicate) {
      toast.custom((t) => <Toast type="error" message="Section already exist" onClose={() => toast.dismiss(t.id)} />);
      return;
    }

    if (isEditing) {
      // Show save confirmation modal for editing
      setPendingSectionName(trimmedSectionName);
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new section
      await performSave(trimmedSectionName);
    }
  };

  const performSave = async (sectionNameToSave: string) => {
    setLoading(true);
    try {
      if (isEditing && editingSection) {
        const updateRes = await updateSection(editingSection.id, sectionNameToSave);
        console.log("updateSection response:", updateRes);
        toast.custom((t) => (
          <Toast type="success" message="Section updated successfully!" onClose={() => toast.dismiss(t.id)} />
        ));
      } else {
        const addRes = await addSection(sectionNameToSave);
        console.log("addSection response:", addRes);
        toast.custom((t) => (
          <Toast type="info" message="Section added successfully!" onClose={() => toast.dismiss(t.id)} />
        ));
      }

      // Refresh the data
      await fetchSectionsData(currentPage, pageSize);
      handleCancelEdit();
    } catch (err) {
      console.error("Section update/add error:", err);
      toast.custom((t) => (
        <Toast
          type="error"
          message={isEditing ? "Failed to update section." : "Failed to add section."}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const confirmSave = async () => {
    await performSave(pendingSectionName);
    setSaveModalOpen(false);
    setPendingSectionName("");
  };

  const openDeleteModal = (section: Section) => {
    setSectionToDelete(section);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!sectionToDelete) return;
    setLoading(true);
    try {
      await deleteSection(sectionToDelete.id);

      // Refresh the data
      await fetchSectionsData(currentPage, pageSize);

      toast.custom((t) => (
        <Toast type="error" message="Section deleted successfully!" onClose={() => toast.dismiss(t.id)} />
      ));
    } catch (err) {
      toast.custom((t) => (
        <Toast type="error" message="Failed to delete section." onClose={() => toast.dismiss(t.id)} />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setSectionToDelete(null);
    }
  };

  const handleEdit = (section: Section) => {
    setIsEditing(true);
    setEditingSection(section);
    setSectionName(section.name);
    setOriginalSectionName(section.name);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingSection(null);
    setSectionName("");
    setOriginalSectionName("");
  };

  // Check if there are changes in the section name
  const hasChanges = sectionName.trim() !== originalSectionName;

  const columns: Column<Section>[] = [
    {
      header: t("section.columnSection"),
      accessor: "name",
      cell: (value: unknown) => <span className="w-full block">{String(value)}</span>
    },
    {
      header: t("section.columnActions"),
      accessor: "actions",
      cell: (_: unknown, row: Section) => null // Placeholder, will inject below
    }
  ];

  // Convert Section[] to Record<string, unknown>[] for CommonTable
  const tableData = Array.isArray(paginatedSections) ? paginatedSections.map((s) => ({ ...s })) : [];

  console.log("Sections state:", allSections);
  console.log("Sections state length:", allSections?.length);
  console.log("TableData:", tableData);
  console.log("TableData length:", tableData?.length);

  return (
    <>
    {
      actions?.includes("ADD") && (
          <section className="gap-4 mx-auto rounded-lg mb-4 bg-white shadow p-4 max-w-screen-2xl w-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
                <TbSection size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-normal font-heading leading-none tracking-wide text-gray-800">
                  {isEditing ? t("section.editTitle") : t("section.addTitle")}
                </h2>
                <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                  {isEditing ? t("section.editSubtitle") : t("section.addSubtitle")}
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex max-w-screen-2xl w-full p-4 gap-4 items-center">
            <FormField label={isEditing ? t("section.editLabel") : t("section.addLabel")} className="flex-1" required>
              <Input
                placeholder={t("section.placeholder")}
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
              />
            </FormField>
            <div className="pt-5 flex gap-2">
              {isEditing ? (
                <>
                  <button
                    type="submit"
                    disabled={!hasChanges || loading}
                    className={`px-6 py-1.5 rounded ${
                      hasChanges && !loading
                        ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90"
                        : "bg-gray-300 text-gray-500 cursor-not-allowed"
                    }`}
                  >
                    {t("common.save")}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={loading}
                    className="px-6 py-1.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    {t("common.cancel")}
                  </button>
                </>
              ) : (
                (
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-[#4E99AD] text-white px-6 py-1.5 rounded hover:bg-[#4E99AD] hover:opacity-90"
                  >
                    {t("common.add")}
                  </button>
                )
              )}
            </div>
          </form>
          </section>
      )
    }

      {/* Sections Table with translations */}
      <section>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                <TbSectionFilled size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{t("section.tableTitle")}</h2>
                <p className="text-[12.5px] text-gray-400">{t("section.tableSubtitle")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-3 md:mt-0">
              <Input
                placeholder={t("section.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.section"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || filteredSections.length === 0}
              />
            </div>
          </div>

          <div ref={tableRef} className="table-print-container">
            {loading ? (
              <p>{t("section.loading")}</p>
            ) : (
              <CommonTable
                columns={columns.map((col) =>
                  col.accessor === "actions"
                    ? {
                        ...col,
                        cell: (_: unknown, row: Section) => (
                          <div className="flex items-center gap-4">
                            {actions?.includes("EDIT") && (
                              <button
                                type="button"
                                title={t("common.edit")}
                                onClick={() => handleEdit(row)}
                                disabled={loading}
                              >
                                <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
                              </button>
                            )}
                            {actions?.includes("DELETE") && (
                              <button
                                type="button"
                                title={t("common.delete")}
                                onClick={() => openDeleteModal(row)}
                                disabled={loading}
                              >
                                <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
                              </button>
                            )}
                          </div>
                        )
                      }
                    : col
                )}
                data={tableData}
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={filteredSections.length}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            )}
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("section.deleteConfirmTitle")}
        message={t("section.deleteConfirmMessage")}
        confirmLabel={t("section.deleteConfirmYes")}
        cancelLabel={t("common.cancel")}
      />
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("section.saveConfirmTitle")}
        message={t("section.saveConfirmMessage", { name: pendingSectionName })}
        confirmLabel={t("section.saveConfirmYes")}
        cancelLabel={t("common.cancel")}
      />
    </>
  );
}
