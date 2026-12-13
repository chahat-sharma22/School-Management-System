"use client";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { fetchSubjects, fetchSubjectsOriginal } from "@/lib/api/academics/subjects";
import {
  fetchSubjectGroups,
  fetchSubjectGroupsOriginal,
  createSubjectGroup,
  updateSubjectGroup,
  deleteSubjectGroup
} from "@/lib/api/academics/subject-group";
import { fetchSections } from "@/lib/api/academics/sections";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useSchoolDataStore } from "@/lib/store/schoolDataStore";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { FaBook } from "react-icons/fa";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useSubjectGroupForm } from "./subjectGroupValidations";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

type Class = { id: number; name: string; sections?: number[] };
type Subject = {
  id: number;
  name: string;
  code?: string;
  displayName?: string;
};
type SubjectGroup = {
  id: number;
  name: string;
  class_: number | { id: number; name: string };
  subjects: (number | { id: number; name: string })[];
  sections: (number | { id: number; name: string })[];
  tenant: number;
  description?: string;
};

const SubjectGroupPage = () => {
  const { t } = useTranslation();
  const { classes, subjectGroups, fetchAll } = useSchoolDataStore();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>([]);
  const [subjectGroupName, setSubjectGroupName] = useState("");
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [selectedSectionIds, setSelectedSectionIds] = useState<number[]>([]);
  const [description, setDescription] = useState("");
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingGroup, setEditingGroup] = useState<SubjectGroup | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteGroupId, setDeleteGroupId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<any>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [originalSubjectIds, setOriginalSubjectIds] = useState<number[]>([]);
  const [originalSectionIds, setOriginalSectionIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [error, setErrorState] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Academics", "Subject Group");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [allSubjectGroups, setAllSubjectGroups] = useState<SubjectGroup[]>([]);

  const existingGroups = subjectGroups
    .filter((group) => !isEditing || group.id !== editingGroup?.id)
    .map((group) => ({
      id: group.id,
      classId: typeof group.class_ === "object" ? group.class_.id : group.class_,
      sectionIds: group.sections.map((s: any) => (typeof s === "object" ? s.id : s))
    }));

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
    setError: setFormError,
    clearErrors
  } = useSubjectGroupForm(existingGroups);

  const fetchSubjectGroupsData = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setErrorState(null);
    try {
      const res = await fetchSubjectGroupsOriginal();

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

      setAllSubjectGroups(records.sort((a: SubjectGroup, b: SubjectGroup) => b.id - a.id));
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setErrorState(e instanceof Error ? e.message : "Failed to fetch subject groups");
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    try {
      await fetchAll();
      await fetchSubjectGroupsData(currentPage, pageSize);
      setRefreshKey((prev) => prev + 1);
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error("Failed to refresh data:", error);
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
          [
            "OR",
            ["name", "ilike", `%${search}%`],
            ["class_.name", "ilike", `%${search}%`],
            ["sections.name", "ilike", `%${search}%`],
            ["subjects.name", "ilike", `%${search}%`],
            ["subjects.code", "ilike", `%${search}%`]
          ]
        ]
      ]);
    }
    return filters;
  };

  useEffect(() => {
    async function fetchTenantAndGroups() {
      try {
        await fetchAll();
        await fetchSubjectGroupsData(currentPage, pageSize);
        const allSubj = await fetchSubjectsOriginal();
        setAllSubjects(
          allSubj.map((subject: Subject) => ({
            id: subject.id,
            name: subject.name,
            code: subject.code,
            displayName: subject.code ? `${subject.name}(${subject.code})` : subject.name
          }))
        );
        const secRes = await fetchSections();
        let secData: any[] = [];
        if (secRes && typeof secRes === "object" && "sections" in secRes) {
          secData = (secRes as { sections: any[] }).sections || [];
        } else if (secRes && typeof secRes === "object" && "result" in secRes) {
          const result = (secRes as { result: unknown }).result;
          secData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(secRes)) {
          secData = secRes as any[];
        }
        setSections(secData);
      } catch (error) {
        console.error("Failed to fetch classes, sections, or subject groups", error);
      }
    }
    fetchTenantAndGroups();
  }, [fetchAll]);

  useEffect(() => {
    async function getSubjects() {
      if (selectedClass) {
        try {
          const data = await fetchSubjectsOriginal();
          setSubjects(
            data.map((subject: Subject) => ({
              ...subject,
              displayName: subject.code ? `${subject.name}(${subject.code})` : subject.name
            }))
          );
        } catch (error) {
          console.error("Failed to fetch subjects", error);
          setSubjects([]);
        }
      } else {
        setSubjects([]);
      }
      if (!isEditing && !editingGroup) {
        setSelectedSubjectIds([]);
      }
    }
    getSubjects();
  }, [selectedClass, isEditing, editingGroup]);

  useEffect(() => {
    setValue("name", subjectGroupName);
  }, [subjectGroupName, setValue]);

  useEffect(() => {
    setValue("classId", selectedClass?.id || 0);
  }, [selectedClass, setValue]);

  useEffect(() => {
    setValue("sectionIds", selectedSectionIds);
  }, [selectedSectionIds, setValue]);

  useEffect(() => {
    setValue("subjectIds", selectedSubjectIds);
  }, [selectedSubjectIds, setValue]);

  useEffect(() => {
    setValue("description", description);
  }, [description, setValue]);

  const handleSubjectCheck = (id: number) => {
    setSelectedSubjectIds((prev) => {
      const updated = prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id];
      return updated;
    });
  };

  const handleSectionCheck = (id: number) => {
    setSelectedSectionIds((prev) => (prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]));
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      await createSubjectGroup({
        name: data.name,
        classId: data.classId,
        subjectIds: data.subjectIds,
        description: data.description,
        sectionIds: data.sectionIds
      });

      await refreshData();

      setSelectedClass(null);
      setSubjects([]);
      setSelectedSubjectIds([]);
      setSubjectGroupName("");
      setDescription("");
      setSelectedSectionIds([]);
      reset();

      toast.custom((tItems) => (
        <Toast type="info" message={t("subjectGroup.toast.created")} onClose={() => toast.dismiss(tItems.id)} />
      ));
    } catch (error) {
      console.error("Failed to create subject group:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddGroup = handleSubmit(
    async (data) => {
      await onSubmit(data);
    },
    (formErrors) => {
      if (formErrors && formErrors.sectionIds?.message && formErrors.sectionIds.message.includes("already exists")) {
        toast.custom((tItems) => (
          <Toast
            type="error"
            message={t("subjectGroup.toast.alreadyExists")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      } else if (formErrors && formErrors.sectionIds?.message) {
        toast.custom((tItems) => (
          <Toast type="error" message={t("subjectGroup.toast.cannotCreate")} onClose={() => toast.dismiss(tItems.id)} />
        ));
      } else if (formErrors && formErrors.classId?.message) {
        toast.custom((tItems) => (
          <Toast type="error" message={t("subjectGroup.toast.cannotCreate")} onClose={() => toast.dismiss(tItems.id)} />
        ));
      } else if (formErrors && formErrors.name?.message) {
        toast.custom((tItems) => (
          <Toast
            type="error"
            message={t("subjectGroup.toast.cannotCreate")}
            subText={formErrors.name?.message}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      } else if (formErrors && formErrors.subjectIds?.message) {
        toast.custom((tItems) => (
          <Toast
            type="error"
            message={t("subjectGroup.toast.cannotCreate")}
            subText={formErrors.subjectIds?.message}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      } else {
        toast.custom((tItems) => (
          <Toast type="error" message={t("subjectGroup.toast.uniqueError")} onClose={() => toast.dismiss(tItems.id)} />
        ));
      }
    }
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const getClassName = (id: number) => classes.find((c) => c.id === id)?.name || String(id);

  const getSubjectName = (id: number) => {
    const subject = allSubjects.find((s) => s.id === id);
    if (subject) {
      return subject.code ? `${subject.name}(${subject.code})` : subject.name;
    }
    return String(id);
  };

  const getSectionName = (id: number) => sections.find((s) => s.id === id)?.name || String(id);

  const filteredSubjectGroups = useMemo(() => {
    return allSubjectGroups.filter((group) => {
      const searchTerm = search.toLowerCase();
      const groupName = group.name.toLowerCase();
      if (groupName.includes(searchTerm)) return true;

      const className =
        typeof group.class_ === "object"
          ? group.class_.name.toLowerCase()
          : String(getClassName(group.class_)).toLowerCase();
      if (className.includes(searchTerm)) return true;

      const sectionNames = group.sections.map((s: any) =>
        typeof s === "object" ? s.name.toLowerCase() : String(getSectionName(s)).toLowerCase()
      );
      if (sectionNames.some((name) => name.includes(searchTerm))) return true;

      return false;
    });
  }, [search, allSubjectGroups, classes, sections, allSubjects]);

  const paginatedSubjectGroups = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredSubjectGroups.slice(startIndex, endIndex);
  }, [filteredSubjectGroups, currentPage, pageSize]);

  const classSectionIds =
    selectedClass && typeof selectedClass === "object" && "sections" in selectedClass
      ? selectedClass.sections || []
      : [];
  const filteredSections = selectedClass ? sections.filter((s) => classSectionIds.includes(s.id)) : sections;

  const openEditMode = (group: SubjectGroup) => {
    setIsEditing(true);
    setEditingGroup(group);
    setSubjectGroupName(group.name);
    setDescription(group.description ?? "");

    const classData =
      typeof group.class_ === "object" ? group.class_ : classes.find((c) => c.id === group.class_) || null;
    setSelectedClass(classData);

    const sectionIds = group.sections?.map((s) => (typeof s === "object" ? s.id : s)) ?? [];
    const subjectIds = group.subjects?.map((s) => (typeof s === "object" ? s.id : s)) ?? [];

    setSelectedSectionIds(sectionIds);
    setSelectedSubjectIds(subjectIds);
    setOriginalSubjectIds(subjectIds);
    setOriginalSectionIds(sectionIds);
  };

  const handleEditSave = async (data: any) => {
    if (!editingGroup) return;
    setLoading(true);
    try {
      const updateResult = await updateSubjectGroup(editingGroup.id, {
        name: data.name,
        classId: data.classId,
        subjectIds: data.subjectIds,
        sectionIds: data.sectionIds,
        description: data.description,
        originalSubjectIds: originalSubjectIds,
        originalSectionIds: originalSectionIds
      });

      await refreshData();

      setIsEditing(false);
      setEditingGroup(null);
      setSelectedClass(null);
      setSubjects([]);
      setSelectedSubjectIds([]);
      setOriginalSubjectIds([]);
      setOriginalSectionIds([]);
      setSubjectGroupName("");
      setDescription("");
      setSelectedSectionIds([]);
      reset();

      toast.custom((tItems) => (
        <Toast type="success" message={t("subjectGroup.toast.updated")} onClose={() => toast.dismiss(tItems.id)} />
      ));
    } catch (error) {
      console.error("Error updating subject group:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSaveWrapper = handleSubmit(
    async (data) => {
      setPendingEditData(data);
      setSaveModalOpen(true);
    },
    (formErrors) => {
      if (formErrors && formErrors.sectionIds?.message) {
        toast.custom((tItems) => (
          <Toast
            type="error"
            message={t("subjectGroup.toast.sectionError")}
            subText={formErrors.sectionIds?.message}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      }
    }
  );

  const confirmSave = async () => {
    if (pendingEditData) {
      await handleEditSave(pendingEditData);
    }
    setSaveModalOpen(false);
    setPendingEditData(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingGroup(null);
    setSelectedClass(null);
    setSubjects([]);
    setSelectedSubjectIds([]);
    setSubjectGroupName("");
    setDescription("");
    setSelectedSectionIds([]);
    reset();
  };

  const openDeleteModal = (id: number) => {
    setDeleteGroupId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteGroupId) return;
    setLoading(true);
    try {
      await deleteSubjectGroup(deleteGroupId);

      await refreshData();

      setDeleteModalOpen(false);
      setDeleteGroupId(null);
      toast.custom((tItems) => (
        <Toast type="error" message={t("subjectGroup.toast.deleted")} onClose={() => toast.dismiss(tItems.id)} />
      ));
    } catch (error) {
      console.error("Failed to delete subject group:", error);
      const msg = typeof error === "object" && error && "message" in error ? (error as any).message : String(error);

      if (
        msg.toLowerCase().includes("foreign key") ||
        msg.toLowerCase().includes("reference") ||
        msg.toLowerCase().includes("constraint")
      ) {
        toast.custom((tItems) => (
          <Toast
            type="warning"
            message={t("subjectGroup.toast.cannotDelete")}
            subText={t("subjectGroup.toast.deleteReference")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      }
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<SubjectGroup>[] = [
    { header: t("subjectGroup.table.groupName"), accessor: "name", cell: (v) => String(v ?? "") },
    {
      header: t("subjectGroup.table.class"),
      accessor: "class_",
      cell: (v) =>
        typeof v === "object" && v && "name" in v ? (v as any).name : typeof v === "number" ? getClassName(v) : ""
    },
    {
      header: t("subjectGroup.table.subjects"),
      accessor: "subjects",
      cell: (v) =>
        Array.isArray(v)
          ? v
              .map((s: any) =>
                typeof s === "object" && s && "name" in s ? s.name : typeof s === "number" ? getSubjectName(s) : ""
              )
              .join(", ")
          : ""
    },
    {
      header: t("subjectGroup.table.sections"),
      accessor: "sections",
      cell: (v) =>
        Array.isArray(v)
          ? v
              .map((s: any) =>
                typeof s === "object" && s && "name" in s ? s.name : typeof s === "number" ? getSectionName(s) : ""
              )
              .join(", ")
          : ""
    },
    {
      header: t("subjectGroup.table.description"),
      accessor: "description",
      cell: (v) => String(v ?? "")
    },
    {
      header: t("subjectGroup.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: SubjectGroup) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && (
            <button type="button" title="Edit" className="cursor-pointer" onClick={() => openEditMode(row)}>
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button type="button" title="Delete" className="cursor-pointer" onClick={() => openDeleteModal(row.id)}>
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          )}
        </div>
      )
    }
  ];

  const displaySubjects = isEditing ? allSubjects : subjects;

  return (
    <>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center ">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <FaBook size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditing ? t("subjectGroup.add.editTitle") : t("subjectGroup.add.title")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {isEditing && editingGroup ? (
                <>
                  {t("subjectGroup.add.editing")}:{" "}
                  <span className="font-normal underline underline-offset-4 text-xs text-[#4E99AD]">
                    {editingGroup.name}
                  </span>
                </>
              ) : (
                t("subjectGroup.add.addSubjects")
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label={t("subjectGroup.add.groupName")} required>
            <Input
              type="text"
              value={subjectGroupName}
              onChange={(e) => setSubjectGroupName(e.target.value)}
              placeholder={t("subjectGroup.add.groupNamePlaceholder")}
              className="mb-2"
            />
            {errors.name && <div className="text-red-500 text-xs mt-1">{errors.name.message}</div>}
          </FormField>
          <FormField label={t("subjectGroup.add.selectClass")} required>
            <select
              className="border border-gray-300 shadow rounded-md px-3 py-2 w-full"
              value={selectedClass?.id || ""}
              onChange={(e) => {
                const cls = classes.find((c) => c.id === Number(e.target.value));
                setSelectedClass(cls || null);
              }}
            >
              <option value="">{t("subjectGroup.add.selectPlaceholder")}</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
            {errors.classId && <div className="text-red-500 text-xs mt-1">{errors.classId.message}</div>}
          </FormField>
          <FormField label={t("subjectGroup.add.description")}>
            <Input
              type="text"
              className="mb-2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("subjectGroup.add.descriptionPlaceholder")}
            />
            {errors.description && <div className="text-red-500 text-xs mt-1">{errors.description.message}</div>}
          </FormField>
        </div>
        {selectedClass && (
          <div className="mb-4">
            <FormField label={t("subjectGroup.add.selectSections")} required />

            <div className="flex flex-row flex-wrap gap-4">
              {filteredSections.map((section) => (
                <label key={section.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSectionIds.includes(section.id)}
                    onChange={() => handleSectionCheck(section.id)}
                  />
                  {section.name}
                </label>
              ))}
            </div>
            {errors.sectionIds && <div className="text-red-500 text-xs mt-1">{errors.sectionIds.message}</div>}
          </div>
        )}
        {displaySubjects.length > 0 && (
          <div className="mb-4">
            <FormField label={t("subjectGroup.add.selectSubjects")} required />
            <div className="flex flex-row flex-wrap gap-4">
              {displaySubjects.map((subject) => (
                <label key={subject.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedSubjectIds.includes(Number(subject.id))}
                    onChange={() => handleSubjectCheck(subject.id)}
                  />
                  <span className="text-sm">{subject.displayName}</span>
                </label>
              ))}
            </div>
            {errors.subjectIds && <div className="text-red-500 text-xs mt-1">{errors.subjectIds.message}</div>}
          </div>
        )}
        <div className="flex items-center justify-start">
          {actions?.includes("EDIT") && (
            <button
              className={`bg-[#4E99AD] flex justify-end text-white px-4 py-1.5 rounded ${loading ? "opacity-60" : ""}`}
              onClick={isEditing ? handleEditSaveWrapper : handleAddGroup}
              disabled={loading}
              type="button"
            >
              {loading
                ? t("subjectGroup.add.processing")
                : isEditing
                  ? t("subjectGroup.add.saveButton")
                  : t("subjectGroup.add.addButton")}
            </button>
          )}
          {isEditing && (
            <button
              className="ml-4 bg-gray-200 text-gray-700 px-4 py-1.5 rounded"
              onClick={handleCancelEdit}
              disabled={loading}
              type="button"
            >
              {t("subjectGroup.add.cancelButton")}
            </button>
          )}
        </div>
      </section>

      <section className="mt-4 max-w-screen-2xl w-full" key={refreshKey}>
        {allSubjectGroups.length === 0 ? (
          <div className="text-gray-500">{t("subjectGroup.list.noGroups")}</div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                  <FaBook size={24} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{t("subjectGroup.list.title")}</h2>
                  <p className="text-[12.5px] text-gray-400">{t("subjectGroup.list.subtitle")}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-3 md:mt-0">
                <Input
                  placeholder={t("subjectGroup.list.searchPlaceholder")}
                  value={search}
                  onChange={handleSearchChange}
                  className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
                />
                <ExportMenu
                  model="school.subject_group"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={["name", "class_.name", "subjects.name", "sections.name", "description"]}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(search)}
                  disabled={loading || filteredSubjectGroups.length === 0}
                />
              </div>
            </div>

            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={paginatedSubjectGroups}
                pageSize={pageSize}
                totalItems={filteredSubjectGroups.length}
                currentPage={currentPage}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                loading={loading}
                key={`table-${refreshKey}`}
              />
            </div>
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("subjectGroup.modal.delete.title")}
        message={t("subjectGroup.modal.delete.message")}
        confirmLabel={t("subjectGroup.modal.delete.confirm")}
        cancelLabel={t("subjectGroup.modal.delete.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("subjectGroup.modal.save.title")}
        message={`${t("subjectGroup.modal.save.message")} "${pendingEditData?.name || editingGroup?.name}"?`}
        confirmLabel={t("subjectGroup.modal.save.confirm")}
        cancelLabel={t("subjectGroup.modal.save.cancel")}
      />
    </>
  );
};

export default SubjectGroupPage;
