"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import CommonTable from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import {
  createClass,
  fetchClasses,
  deleteClass,
  updateClass,
  fetchClassesPaginated
} from "@/lib/api/academics/classes";
import { fetchSectionsOriginal } from "@/lib/api/academics/sections";
import { MdClass, MdOutlineClass } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useSchoolDataStore } from "@/lib/store/schoolDataStore";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

interface Section {
  id: number;
  name: string;
}

interface Class {
  id: number;
  name: string;
  code: string;
  description: string;
  sections: number[];
}

// Helper function to normalize class names for comparison
const normalizeClassName = (name: string): string => {
  return name.trim().toLowerCase().replace(/\s+/g, " ").trim();
};

// Validation schemas
const createClassSchema = (existingClasses: Class[], t:any) =>
  yup.object({
    name: yup
      .string()
      .required(t("classes.classNameRequired"))
      .min(1, t("classes.classNameMin"))
      .test("valid-class-name", t("classes.classNameInvalid"), function (value) {
        if (!value) return true;
        const normalizedValue = normalizeClassName(value);
        return normalizedValue.length > 0;
      })
      .test("unique-class", t("classes.classNameUnique"), function (value) {
        if (!value) return true;
        const normalizedValue = normalizeClassName(value);
        return !existingClasses.some((cls: Class) => normalizeClassName(cls.name) === normalizedValue);
      }),
    sections: yup
      .array()
      .of(yup.number().required())
      .min(1, t("classes.sectionsRequired"))
      .required(t("classes.sectionsRequired"))
  });

const editClassSchema = (existingClasses: Class[],t: any, currentClassId?: number) =>
  yup.object({
    name: yup
      .string()
      .required(t("classes.classNameRequired"))
      .min(1, t("classes.classNameMin"))
      .test("valid-class-name", t("classes.classNameInvalid"), function (value) {
        if (!value) return true;
        const normalizedValue = normalizeClassName(value);
        return normalizedValue.length > 0;
      })
      .test("unique-class", t("classes.classNameUnique"), function (value) {
        if (!value) return true;
        const normalizedValue = normalizeClassName(value);
        return !existingClasses.some(
          (cls: Class) => cls.id !== currentClassId && normalizeClassName(cls.name) === normalizedValue
        );
      }),
    sections: yup
      .array()
      .of(yup.number().required())
      .min(1, t("classes.sectionsRequired"))
      .required(t("classes.sectionsRequired"))
  });

type ClassFormData = {
  name: string;
  sections: number[];
};

export default function ClassesPage() {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [editClassData, setEditClassData] = useState<Class | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [classToDelete, setClassToDelete] = useState<any>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<ClassFormData | null>(null);
  const [search, setSearch] = useState("");
  const [allClasses, setAllClasses] = useState<Class[]>([]);
  const [originalSectionIds, setOriginalSectionIds] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [originalFormData, setOriginalFormData] = useState<ClassFormData | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Academics", "Class");

  const {
    classes: tableData,
    sections,
    setClasses,
    setSections,
    updateClass: updateClassInStore,
    deleteClass: deleteClassInStore,
    addClass: addClassInStore
  } = useSchoolDataStore() as {
    classes: Class[];
    sections: Section[];
    setClasses: (classes: Class[]) => void;
    setSections: (sections: Section[]) => void;
    updateClass: (updatedClass: Class) => void;
    deleteClass: (classId: number) => void;
    addClass: (newClass: Class) => void;
  };

  // Fetch classes data function
  const fetchClassesData = async (page = 1, size = 10, searchTerm?: string) => {
    setLoading(true);
    try {
      const result = await fetchClassesPaginated(page, size, searchTerm);
      console.log(`[DEBUG] API Response - data length: ${result?.data?.length}`);

      const filteredData = result?.data || [];
      const total = result?.total || 0;

      setAllClasses(filteredData);
      setClasses(filteredData);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);

      console.log(`[DEBUG] State updated - filtered data length: ${filteredData.length}, total: ${total}`);
    } catch (error) {
      console.error("[DEBUG] Error in fetchClassesData:", error);
      setAllClasses([]);
      setClasses([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  // React Hook Form setup for add
  const addClassForm = useForm<ClassFormData>({
    resolver: yupResolver(createClassSchema(tableData, t)),
    defaultValues: {
      name: "",
      sections: []
    },
    mode: "onSubmit"
  });

  // --- EDIT ---
  const editClassForm = useForm<ClassFormData>({
    resolver: yupResolver(editClassSchema(tableData, t, editClassData?.id)),
    defaultValues: {
      name: "",
      sections: []
    },
    mode: "onSubmit"
  });

  // Update the form when editClassData changes
  useEffect(() => {
    if (editClassData) {
      const formData = {
        name: editClassData.name || "",
        sections: Array.isArray(editClassData.sections)
          ? editClassData.sections.map((s: any) => (typeof s === "object" ? s.id : s))
          : []
      };

      console.log("[DEBUG] Setting edit form data:", formData);
      editClassForm.reset(formData);
      editClassForm.clearErrors();
    }
  }, [editClassData]);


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
          ["OR", ["name", "ilike", `%${search}%`], ["sections.name", "ilike", `%${search}%`]]
        ]
      ]);
    }
    return filters;
  };

  // Update resolver when tableData changes
  useEffect(() => {
    addClassForm.clearErrors();
    editClassForm.clearErrors();
  }, [tableData, addClassForm, editClassForm]);

  // Fetch sections and initial classes
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const secRes = await fetchSectionsOriginal();
        let sectionsData: any[] = [];

        console.log("[DEBUG] Sections API response:", secRes);

        if (secRes && typeof secRes === "object" && "sections" in secRes) {
          sectionsData = (secRes as { sections: any[] }).sections || [];
        } else if (secRes && typeof secRes === "object" && "result" in secRes) {
          const result = (secRes as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(secRes)) {
          sectionsData = secRes as any[];
        }

        console.log("[DEBUG] Processed sections data:", sectionsData);
        // Sort alphabetically before setting
        const sortedSections = sectionsData
          .slice() // copy, just in case
          .sort((a, b) => a.name.localeCompare(b.name));

        setSections(sortedSections);
        // setSections(sectionsData);

        await fetchClassesData(1, 10);
      } catch (error) {
        console.error("[DEBUG] Error fetching data:", error);
        setSections([]);
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [setClasses, setSections]);

  // Section name resolver
  const getSectionNames = (sectionIds: number[]) => {
    console.log("[DEBUG] getSectionNames called with:", sectionIds);
    console.log("[DEBUG] Available sections:", sections);

    const sectionNames = sections.filter((s: Section) => sectionIds?.includes(s.id)).map((s: Section) => s.name);

    console.log("[DEBUG] Found section names:", sectionNames);
    return sectionNames;
  };

  // Check if form has been modified
  const hasFormChanged = (): boolean => {
    if (!originalFormData || !editClassData) return false;

    const currentFormData = editClassForm.getValues();
    const normalizedCurrentName = normalizeClassName(currentFormData.name);
    const normalizedOriginalName = normalizeClassName(originalFormData.name);

    const nameChanged = normalizedCurrentName !== normalizedOriginalName;

    const currentSections = [...(currentFormData.sections || [])].sort();
    const originalSections = [...(originalFormData.sections || [])].sort();
    const sectionsChanged = JSON.stringify(currentSections) !== JSON.stringify(originalSections);

    console.log("[DEBUG] Form change detection:", {
      currentFormData,
      originalFormData,
      nameChanged,
      sectionsChanged,
      currentSections,
      originalSections
    });

    return nameChanged || sectionsChanged;
  };

  const watchedFormValues = editClassForm.watch();
  const [formChanged, setFormChanged] = useState(false);

  useEffect(() => {
    if (isEditing && editClassData) {
      const subscription = editClassForm.watch(() => {
        setFormChanged(hasFormChanged());
      });
      return () => subscription.unsubscribe();
    }
  }, [isEditing, editClassData, editClassForm, originalFormData]);

  // --- CREATE ---
  const handleAddClass = async (data: ClassFormData) => {
    try {
      const normalizedName = data.name.trim();

      await createClass({
        name: normalizedName,
        code: `CLS${normalizedName}`,
        description: "",
        sectionIds: data.sections
      });

      await fetchClassesData(currentPage, pageSize, search);
      addClassForm.reset();

      toast.custom((toastInstance) => (
        <Toast
          type="info"
          message={t("classes.toastAddSuccess")}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } catch (err) {
      toast.custom((toastInstance) => (
        <Toast type="error" message={t("classes.toastAddError")} onClose={() => toast.dismiss(toastInstance.id)} />
      ));
    }
  };

  // --- EDIT ---
  const openEditForm = (row: any) => {
    console.log("[DEBUG] Opening edit form with row:", row);
    console.log("[DEBUG] Available sections:", sections);

    setEditClassData(row);
    setIsEditing(true);

    const originalSections = Array.isArray(row.sections)
      ? row.sections.map((s: any) => (typeof s === "object" ? s.id : s))
      : [];
    setOriginalSectionIds(originalSections);

    const originalData: ClassFormData = {
      name: row.name || "",
      sections: originalSections
    };
    setOriginalFormData(originalData);
    setFormChanged(false);
    console.log("[DEBUG] Original section IDs:", originalSections);
    console.log("[DEBUG] Original form data:", originalData);
  };

  const handleEditClass = async (data: ClassFormData) => {
    if (!editClassData) return;

    console.log("[DEBUG] Form data being processed:", data);
    console.log("[DEBUG] Original class data:", editClassData);
    console.log("[DEBUG] Original section IDs:", originalSectionIds);
    console.log("[DEBUG] Available sections:", sections);

    try {
      const normalizedName = data.name.trim();

      const updatePayload = {
        id: editClassData.id,
        name: normalizedName,
        code: `CLS${normalizedName}`,
        description: "",
        sectionIds: data.sections,
        originalSectionIds: originalSectionIds
      };

      console.log("[DEBUG] Sending to updateClass:", updatePayload);
      await updateClass(updatePayload);

      await fetchClassesData(currentPage, pageSize, search);

      setIsEditing(false);
      setEditClassData(null);
      setOriginalSectionIds([]);
      setOriginalFormData(null);
      setFormChanged(false);
      editClassForm.reset({
        name: "",
        sections: []
      });

      toast.custom((toastInstance) => (
        <Toast
          type="success"
          message={t("classes.toastEditSuccess")}
          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } catch (err) {
      console.error("[DEBUG] Error in handleEditClass:", err);
      toast.custom((toastInstance) => (
        <Toast type="error" message={t("classes.toastEditError")} onClose={() => toast.dismiss(toastInstance.id)} />
      ));
    }
  };

  // --- DELETE ---
  const openDeleteModal = (rowToDelete: Record<string, unknown>) => {
    setClassToDelete(rowToDelete);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!classToDelete?.id) return;
    try {
      await deleteClass(classToDelete.id as number);
      deleteClassInStore(classToDelete.id as number);
      setDeleteModalOpen(false);
      setClassToDelete(null);

      await fetchClassesData(currentPage, pageSize, search);

      toast.custom((toastInstance) => (
        <Toast
          type="error"
          message={t("classes.toastDeleteSuccess")}

          onClose={() => toast.dismiss(toastInstance.id)}
        />
      ));
    } catch {
      toast.custom((toastInstance) => (
        <Toast type="error" message={t("classes.toastDeleteError")} onClose={() => toast.dismiss(toastInstance.id)} />
      ));
    }
  };

  // Intercept save to show confirmation modal
  const onEditFormSubmit = (data: ClassFormData) => {
    console.log("[DEBUG] Form submitted with data:", data);
    console.log("[DEBUG] Form errors:", editClassForm.formState.errors);
    setPendingEditData(data);
    setShowSaveModal(true);
  };

  const handleConfirmSave = async () => {
    if (pendingEditData && editClassData) {
      await handleEditClass(pendingEditData);
    }
    setShowSaveModal(false);
    setPendingEditData(null);
    setOriginalFormData(null);
    setFormChanged(false);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchClassesData(currentPage, pageSize, search);
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [search]);

  const displayData = allClasses;

  const columns = [
    {
      header: t("classes.classLabel"),
      accessor: "name",
      cell: (value: unknown) => <span className="w-full block">{String(value)}</span>
    },
    {
      header: t("classes.sectionsLabel"),
      accessor: "sections",
      cell: (value: unknown, row: any) => {
        const sectionNames = getSectionNames(row.sections || []);
        console.log("[DEBUG] Rendering sections for row:", row, "Section names:", sectionNames);
        return (
          <span className="w-full block">
            {sectionNames.length > 0 ? sectionNames.join(", ") : t("classes.noSectionsAssigned")}
          </span>
        );
      }
    },
    {
      header: t("classes.actions"),
      accessor: "actions",
      cell: (_: unknown, row: Record<string, unknown>) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && <button
            type="button"
            title={t("classes.editTooltip")}
            className="cursor-pointer"
            onClick={() => openEditForm(row)}
          >
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button
            type="button"
            title={t("classes.deleteTooltip")}
            className="cursor-pointer"
            onClick={() => openDeleteModal(row)}
          >
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>}
        </div>
      )
    }
  ];

  return (
    <Stack gap={6}>
      {actions?.includes("ADD") && (
              <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
              <div className="flex items-center">
                <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
                  <MdOutlineClass size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                    {isEditing ? t("classes.editClass") : t("classes.addClass")}
                  </h2>
                  <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1">
                    {isEditing
                      ? `${t("classes.editingClass")}: ${editClassForm.watch("name") || editClassData?.name || ""}`
                      : t("classes.addUnderInstitution")}
                  </div>
                </div>
              </div>
      
              {isEditing ? (
                <form
                  key={editClassData?.id || "new"}
                  onSubmit={editClassForm.handleSubmit(onEditFormSubmit)}
                  className="max-w-screen-2xl w-full p-4 flex gap-4 items-center"
                >
                  <Flex direction="col" gap={2}>
                    <FormField label={t("classes.classLabel")} required error={editClassForm.formState.errors.name?.message}>
                      <Controller
                        name="name"
                        control={editClassForm.control}
                        render={({ field }) => (
                          <Input
                            className="flex-1 w-full min-w-[200px]"
                            placeholder={t("classes.classNamePlaceholder")}
                            value={field.value || ""}
                            onChange={(e) => {
                              console.log("[DEBUG] Name field changed:", e.target.value);
                              field.onChange(e.target.value);
                            }}
                            onBlur={field.onBlur}
                          />
                        )}
                      />
                    </FormField>
                    <FormField label={t("classes.sectionsLabel")} error={editClassForm.formState.errors.sections?.message}>
                      <Controller
                        name="sections"
                        control={editClassForm.control}
                        render={({ field }) => {
                          console.log("[DEBUG] Sections field current value:", field.value);
                          return (
                            <Flex direction="row" gap={4} wrap="wrap">
                             {sections?.length > 0 ? (
        [...sections]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((section: Section) => {
      
                                  const isChecked = (field.value || []).includes(section.id);
                                  console.log(`[DEBUG] Section ${section.name} (${section.id}) checked:`, isChecked);
                                  return (
                                    <label key={section.id} className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={(e) => {
                                          const currentSections = field.value || [];
                                          let newSections;
                                          if (e.target.checked) {
                                            newSections = [...currentSections, section.id];
                                            console.log(`[DEBUG] Adding section ${section.id}:`, newSections);
                                          } else {
                                            newSections = currentSections.filter((id: number) => id !== section.id);
                                            console.log(`[DEBUG] Removing section ${section.id}:`, newSections);
                                          }
                                          field.onChange(newSections);
                                        }}
                                      />
                                      <span className="capitalize">{section.name}</span>
                                    </label>
                                  );
                                })
                              ) : (
                                <p>{t("classes.noSections")}</p>
                              )}
                            </Flex>
                          );
                        }}
                      />
                    </FormField>
                    <Flex justify="end" gap={2}>
                      <Button
                        type="button"
                        variant="outlined"
                        onClick={() => {
                          setIsEditing(false);
                          setEditClassData(null);
                          setOriginalFormData(null);
                          setFormChanged(false);
                          editClassForm.reset({
                            name: "",
                            sections: []
                          });
                        }}
                      >
                        {t("classes.cancel")}
                      </Button>
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={editClassForm.formState.isSubmitting || !formChanged}
                      >
                        {editClassForm.formState.isSubmitting ? t("classes.saving") : t("classes.save")}
                      </Button>
                    </Flex>
                  </Flex>
                </form>
              ) : (
                <form
                  onSubmit={addClassForm.handleSubmit(handleAddClass)}
                  className="max-w-screen-2xl w-full p-4 flex gap-4 items-center"
                >
                  <Flex direction="col" gap={4}>
                    <FormField label={t("classes.classLabel")} required error={addClassForm.formState.errors.name?.message}>
                      <Controller
                        name="name"
                        control={addClassForm.control}
                        render={({ field }) => (
                          <Input
                            placeholder={t("classes.classNamePlaceholder")}
                            className="flex-1 min-w-[500px] w-full"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value)}
                            onBlur={field.onBlur}
                          />
                        )}
                      />
                    </FormField>
                    <FormField
                      required
                      label={t("classes.sectionsLabel")}
                      error={addClassForm.formState.errors.sections?.message}
                    >
                      <Controller
                        name="sections"
                        control={addClassForm.control}
                        render={({ field }) => (
                          <Flex direction="row" gap={4} wrap="wrap">
                            {sections?.length > 0 ? (
                              sections.map((section: Section) => (
                                <label key={section.id} className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={(field.value || []).includes(section.id)}
                                    onChange={(e) => {
                                      const currentSections = field.value || [];
                                      if (e.target.checked) {
                                        field.onChange([...currentSections, section.id]);
                                      } else {
                                        field.onChange(currentSections.filter((id: number) => id !== section.id));
                                      }
                                    }}
                                  />
                                  <span className="capitalize">{section.name}</span>
                                </label>
                              ))
                            ) : (
                              <p>{t("classes.noSections")}</p>
                            )}
                          </Flex>
                        )}
                      />
                    </FormField>
                    <Flex justify="end">
                      {<button
                        type="submit"
                        className="bg-[#4E99AD] text-white px-7 py-1.5 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={addClassForm.formState.isSubmitting}
                      >
                        {addClassForm.formState.isSubmitting ? t("classes.adding") : t("classes.add")}
                      </button>}
                    </Flex>
                  </Flex>
                </form>
              )}
            </section>
      )}

{/* Table Section with translations */}
<section>
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-3">
    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
          <MdClass size={24} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t("classes.tableTitle")}
          </h2>
          <p className="text-[12.5px] text-gray-400">
            {t("classes.tableSubtitle")}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-3 md:mt-0">
        <Input
          placeholder={t("classes.searchPlaceholder")}
          value={search}
          onChange={handleSearchChange}
          className="w-64 h-10 placeholder:text-gray-400/60 placeholder:font-normal"
        />
        <ExportMenu
          model="school.class"
          userId={Number(localStorage.getItem("userId")) || 1}
          fields={["name", "sections.name"]}
          options={["csv", "excel", "pdf", "print"]}
          tableRef={tableRef}
          filters={buildExportFilters(search)}
          disabled={loading || totalItems === 0}
        />
      </div>
    </div>

    <div ref={tableRef} className="table-print-container">
      {loading ? (
                  <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
                    <Spinner size={40} color="#4E99AD" />
                  </div>
      ) : (
        <CommonTable
          columns={columns}
          data={displayData.map((cls) => ({ ...cls })) as Record<string, unknown>[]}
          loading={loading}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={(page) => fetchClassesData(page, pageSize, search)}
          onPageSizeChange={(size) => fetchClassesData(1, size, search)}
        />
      )}
    </div>
  </div>
</section>


      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setClassToDelete(null);
        }}
        onConfirm={handleDelete}
        title={t("classes.deleteModalTitle")}
        message={t("classes.deleteModalMessage", { name: classToDelete?.name })}
        confirmLabel={t("classes.deleteConfirm")}
        cancelLabel={t("classes.deleteCancel")}
        type="delete"
      />
      <ConfirmModal
        isOpen={showSaveModal}
        onClose={() => {
          setShowSaveModal(false);
          setPendingEditData(null);
        }}
        onConfirm={handleConfirmSave}
        title={t("classes.saveModalTitle")}
        message={t("classes.saveModalMessage", { name: pendingEditData?.name })}
        confirmLabel={t("classes.saveConfirm")}
        cancelLabel={t("classes.saveCancel")}
        type="save"
      />
    </Stack>
  );
}
