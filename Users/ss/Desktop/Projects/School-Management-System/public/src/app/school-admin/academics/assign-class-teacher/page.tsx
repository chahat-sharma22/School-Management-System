"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import Card from "@/components/ui/Card";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { fetchClasses, fetchClassSections } from "@/lib/api/academics/classes";
import { listStaff } from "@/lib/api/academics/class-teacher";
import { listRoles } from "@/lib/api/system-settings/staff-roles";
import { fetchSections } from "@/lib/api/academics/sections";
import { createClassTeacherAssignment } from "@/lib/api/academics/class-teacher";
import { fetchClassTeacherAssignments, fetchClassTeacherAssignmentsOriginal } from "@/lib/api/academics/class-teacher";
import { deleteClassTeacherAssignment } from "@/lib/api/academics/class-teacher";
import { updateClassTeacherAssignment } from "@/lib/api/academics/class-teacher";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { Modal } from "@/components/ui/Modal";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { PiChalkboardTeacherDuotone, PiChalkboardTeacherFill } from "react-icons/pi";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

const AssignClassTeacherPage: React.FC = () => {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [filteredSections, setFilteredSections] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [allAssignments, setAllAssignments] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedTeachers, setSelectedTeachers] = useState<number[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showTeacherError, setShowTeacherError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEdited, setIsEdited] = useState(false);
  const actions = getModuleActions("Academics", "Assign Class Teacher");
  const [editAssignment, setEditAssignment] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteAssignmentId, setDeleteAssignmentId] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [originalTeacherIds, setOriginalTeacherIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const fetchAssignmentsData = async (page = 1, size = 10): Promise<void> => {
    setIsUpdating(true);
    setError(null);
    try {
      const res = await fetchClassTeacherAssignmentsOriginal();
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
      setAllAssignments(records.sort((a: any, b: any) => b.id - a.id));
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch assignments");
    } finally {
      setIsUpdating(false);
    }
  };

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId();
    if (tenantId) {
      filters.push(["tenant", "=", tenantId]);
    }
    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["class_.name", "ilike", `%${search}%`],
            ["sections.name", "ilike", `%${search}%`],
            ["teachers.first_name", "ilike", `%${search}%`],
            ["teachers.last_name", "ilike", `%${search}%`]
          ]
        ]
      ]);
    }
    return filters;
  };

  useEffect(() => {
    if (!editMode || !editAssignment) {
      setIsEdited(false);
      return;
    }
    const currentData = {
      classId: Number(selectedClass),
      sectionId: Number(selectedSection),
      teacherIds: [...selectedTeachers].sort()
    };
    const originalData = {
      classId: Number(editAssignment.class_),
      sectionId: Number(editAssignment.section),
      teacherIds: [...originalTeacherIds].sort()
    };
    const hasChanged =
      currentData.classId !== originalData.classId ||
      currentData.sectionId !== originalData.sectionId ||
      JSON.stringify(currentData.teacherIds) !== JSON.stringify(originalData.teacherIds);
    setIsEdited(hasChanged);
  }, [selectedClass, selectedSection, selectedTeachers, editMode, editAssignment, originalTeacherIds]);

  useEffect(() => {
    fetchClasses().then((data) => {
      setClasses(Array.isArray(data?.result) ? data.result : data);
    });
    fetchSections().then((data) => {
      let sectionsData: any[] = [];
      if (data && typeof data === "object" && "sections" in data) {
        sectionsData = (data as { sections: any[] }).sections || [];
      } else if (data && typeof data === "object" && "result" in data) {
        const result = (data as { result: unknown }).result;
        sectionsData = Array.isArray(result) ? result : [];
      } else if (Array.isArray(data)) {
        sectionsData = data as any[];
      }
      const sortedSections = sectionsData.slice().sort((a, b) => a.name.localeCompare(b.name));
      setSections(sortedSections);
    });
    listStaff().then((data) => {
      setTeachers(Array.isArray(data?.result) ? data.result : data);
    });
    listRoles().then((data) => {
      setRoles(Array.isArray(data?.result) ? data.result : data);
    });
    fetchAssignmentsData(currentPage, pageSize);
  }, []);

  const teacherRole = roles.find((r: any) => r.name?.toLowerCase() === "teacher");
  const teacherRoleId = teacherRole?.id;
  const teacherStaff = teachers.filter((t: any) => t.role === teacherRoleId);
  const filteredTeacherStaff = teacherStaff;

  useEffect(() => {
    if (!selectedClass) {
      setFilteredSections([]);
      return;
    }
    const cls = classes.find((c) => c.id.toString() === selectedClass);
    if (!cls || !Array.isArray(cls.sections)) {
      setFilteredSections([]);
      return;
    }
    const filtered = sections.filter((s: any) => cls.sections.includes(s.id));
    setFilteredSections(filtered);
  }, [selectedClass, classes, sections]);

  const handleTeacherCheck = (teacherId: number) => {
    setSelectedTeachers((prev) => {
      const updated = prev.includes(teacherId) ? prev.filter((id) => id !== teacherId) : [...prev, teacherId];
      return updated;
    });
    if (selectedTeachers.length === 0 || selectedTeachers.includes(teacherId)) {
      setShowTeacherError(false);
    }
  };

  // Moved BELOW t() declaration
  const getClassName = (id: number) => classes.find((c) => c.id === id)?.name || id;
  const getSectionName = (id: number) => sections.find((s) => s.id === id)?.name || id;
  const getTeacherName = (id: number) => {
    const teacher = teachers.find((t) => t.id === id);
    return teacher ? `${teacher.first_name} ${teacher.last_name}` : id;
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const displayAssignments = useMemo(() => {
    return allAssignments
      .filter((a: any) => {
        if (isUpdating) {
          return Array.isArray(a.teachers) && a.teachers.length > 0;
        }
        return true;
      })
      .map((a: any) => ({
        ...a,
        className: getClassName(a.class_),
        sectionName: getSectionName(a.section),
        teacherNames: Array.isArray(a.teachers) ? a.teachers.map(getTeacherName).join(", ") : ""
      }));
  }, [allAssignments, isUpdating, classes, sections, teachers]);

  const filteredAssignments = useMemo(() => {
    if (!search.trim()) return displayAssignments;
    return displayAssignments.filter(
      (assignment) =>
        assignment.className.toLowerCase().includes(search.toLowerCase()) ||
        assignment.sectionName.toLowerCase().includes(search.toLowerCase()) ||
        assignment.teacherNames.toLowerCase().includes(search.toLowerCase())
    );
  }, [displayAssignments, search]);

  const paginatedAssignments = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredAssignments.slice(startIndex, endIndex);
  }, [filteredAssignments, currentPage, pageSize]);

  const columns = [
    {
      header: t("classTeacher.columns.class"),
      accessor: "className",
      cell: (value: unknown) => <span>{String(value)}</span>
    },
    {
      header: t("classTeacher.columns.section"),
      accessor: "sectionName",
      cell: (value: unknown) => <span>{String(value)}</span>
    },
    {
      header: t("classTeacher.columns.teachers"),
      accessor: "teacherNames",
      cell: (value: unknown) => <span>{String(value)}</span>
    },
    {
      header: t("classTeacher.columns.actions"),
      accessor: "actions",
      cell: (_: unknown, row: Record<string, unknown>) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && (
            <button
              type="button"
              title={t("classTeacher.common.edit") || "Edit"}
              className="cursor-pointer"
              onClick={() => handleEdit(row)}
              disabled={isUpdating}
            >
              <RiEdit2Fill
                size={22}
                className={`${isUpdating ? "text-gray-300" : "text-gray-400 hover:text-lime-600"}`}
              />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button
              type="button"
              title={t("classTeacher.common.delete") || "Delete"}
              className="cursor-pointer"
              onClick={() => openDeleteModal(row.id as number)}
              disabled={isUpdating}
            >
              <RiDeleteBin5Fill
                size={22}
                className={`${isUpdating ? "text-gray-300" : "text-gray-400 hover:text-red-700"}`}
              />
            </button>
          )}
        </div>
      )
    }
  ];

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !selectedSection || selectedTeachers.length === 0) {
      setShowTeacherError(true);
      return;
    }
    const recordExists = allAssignments.some(
      (a: any) => a.class_ === Number(selectedClass) && a.section === Number(selectedSection)
    );
    if (recordExists) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("classTeacher.assignmentExists") || "Assignment already exists!"}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }
    try {
      const result = await createClassTeacherAssignment({
        classId: Number(selectedClass),
        sectionId: Number(selectedSection),
        teacherIds: selectedTeachers
      });
      const newAssignment = {
        id: result?.[0] || Date.now(),
        class_: Number(selectedClass),
        section: Number(selectedSection),
        teachers: selectedTeachers,
        className: getClassName(Number(selectedClass)),
        sectionName: getSectionName(Number(selectedSection)),
        teacherNames: selectedTeachers.map(getTeacherName).join(", ")
      };
      setAllAssignments((prev) => [newAssignment, ...prev]);
      setTotalItems((prev) => prev + 1);
      if (currentPage !== 1) {
        setCurrentPage(1);
      }
      setSelectedClass("");
      setSelectedSection("");
      setSelectedTeachers([]);
      setShowTeacherError(false);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("classTeacher.assignSuccess") || "Successfully assigned teachers."}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error) {
      console.error("Failed to assign class teachers", error);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("classTeacher.assignError") || "Failed to assign teachers."}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleDelete = async (id: number) => {
    setIsUpdating(true);
    try {
      await deleteClassTeacherAssignment(id);
      setAllAssignments((prev) => prev.filter((assignment) => assignment.id !== id));
      setTotalItems((prev) => prev - 1);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("classTeacher.deleteSuccess") || "Assignment deleted successfully."}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("classTeacher.deleteError") || "Failed to delete assignment."}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      console.error("Failed to delete assignment", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEdit = (assignment: any) => {
    setEditAssignment(assignment);
    setEditMode(true);
    setSelectedClass(String(assignment.class_));
    setSelectedSection(String(assignment.section));
    const teacherIds = Array.isArray(assignment.teachers) ? assignment.teachers : [];
    setSelectedTeachers(teacherIds);
    setOriginalTeacherIds(teacherIds);
  };

  const handleCancelEdit = () => {
    setEditAssignment(null);
    setEditMode(false);
    setSelectedClass("");
    setSelectedSection("");
    setSelectedTeachers([]);
    setOriginalTeacherIds([]);
    setShowTeacherError(false);
  };

  const handleEditSave = async () => {
    if (!editAssignment) return;
    try {
      await updateClassTeacherAssignment(
        editAssignment.id,
        {
          class_: Number(selectedClass),
          section: Number(selectedSection),
          teachers: selectedTeachers
        },
        originalTeacherIds
      );
      setAllAssignments((prev) =>
        prev.map((assignment) =>
          assignment.id === editAssignment.id
            ? {
                ...assignment,
                class_: Number(selectedClass),
                section: Number(selectedSection),
                teachers: selectedTeachers,
                className: getClassName(Number(selectedClass)),
                sectionName: getSectionName(Number(selectedSection)),
                teacherNames: selectedTeachers.map(getTeacherName).join(", ")
              }
            : assignment
        )
      );
      handleCancelEdit();
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("classTeacher.updateSuccess") || "Successfully updated the class teachers."}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("classTeacher.updateError") || "Failed to update assignment."}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      console.error("Failed to update assignment", error);
    }
  };

  const handleConfirmSave = () => {
    setSaveModalOpen(true);
  };

  const openDeleteModal = (id: number) => {
    if (isUpdating) return;
    setDeleteAssignmentId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteAssignmentId !== null) {
      await handleDelete(deleteAssignmentId);
      setDeleteModalOpen(false);
      setDeleteAssignmentId(null);
    }
  };

  return (
    <div>
      <Stack gap={6}>
        {
            actions.includes("ADD") && (
              <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
              <div className="flex items-center p-4">
                <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
                  <PiChalkboardTeacherDuotone size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-normal font-heading font-sans leading-none tracking-wide text-gray-800">
                    {editMode ? t("classTeacher.editTitle") : t("classTeacher.addTitle")}
                  </h2>
                  <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-400 mt-1">
                    {editMode && editAssignment
                      ? t("classTeacher.editSubtitle", {
                          class: getClassName(editAssignment.class_),
                          section: getSectionName(editAssignment.section)
                        })
                      : t("classTeacher.addSubtitle")}
                  </div>
                </div>
              </div>
              <form
                onSubmit={
                  editMode
                    ? (e) => {
                        e.preventDefault();
                        handleConfirmSave();
                      }
                    : handleAssign
                }
                className="p-4 flex flex-col gap-6"
              >
                <div className="flex justify-between items-end gap-4">
                  <div className="flex-1">
                    <FormField label={t("classTeacher.selectClass")} required>
                      <select
                        className="flex-1 h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                        value={selectedClass}
                        onChange={(e) => setSelectedClass(e.target.value)}
                        required
                      >
                        <option value="">{t("classTeacher.selectClassPlaceholder")}</option>
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                  <div className="flex-1">
                    <FormField label={t("classTeacher.selectSection")} required>
                      <select
                        className="flex-1 h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                        value={selectedSection}
                        onChange={(e) => setSelectedSection(e.target.value)}
                        required
                      >
                        <option value="">{t("classTeacher.selectSectionPlaceholder")}</option>
                        {filteredSections.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                </div>
                {filteredTeacherStaff.length > 0 && (
                  <div>
                    <FormField label={t("classTeacher.selectTeachers")} required>
                      <div className="flex flex-wrap gap-6 mt-2">
                        {filteredTeacherStaff.map((teacher) => (
                          <label key={teacher.id} className="flex items-center gap-1 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedTeachers.includes(teacher.id)}
                              onChange={() => handleTeacherCheck(teacher.id)}
                              className="rounded text-[#4E99AD]"
                            />
                            <span className="text-sm font-medium">
                              {teacher.first_name} {teacher.last_name}
                            </span>
                          </label>
                        ))}
                      </div>
                      {showTeacherError && selectedTeachers.length === 0 && (
                        <p className="text-sm text-red-500 mt-1">{t("classTeacher.selectTeacherError")}</p>
                      )}
                    </FormField>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {editMode ? (
                    <>
                      <button
                        type="submit"
                        className={`px-6 py-1.5 rounded text-white ${
                          isEdited ? "bg-[#4E99AD] cursor-pointer hover:bg-[#4E99AD] hover:opacity-90" : "bg-[#4E99AD]/50 cursor-not-allowed"
                        }`}
                        disabled={!isEdited}
                      >
                        {t("common.save")}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-6 py-1.5 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                      >
                        {t("common.cancel")}
                      </button>
                    </>
                  ) : (
                    <button
                      type="submit"
                      title={t("classTeacher.assignTitle")}
                      className="px-6 py-1.5 bg-[#4E99AD] cursor-pointer text-white rounded hover:bg-[#4E99AD] hover:opacity-90"
                      disabled={selectedTeachers.length === 0}
                    >
                      {t("classTeacher.assignButton")}
                    </button>
                  )}
                </div>
              </form>
            </section>
            )
        }
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                <PiChalkboardTeacherFill size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{t("classTeacher.viewTitle")}</h2>
                <p className="text-[12.5px] text-gray-400">{t("classTeacher.viewSubtitle")}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                placeholder={t("classTeacher.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.assign.class.teacher"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["class_.name", "sections.name", "teachers.first_name", "teachers.last_name"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={isUpdating || filteredAssignments.length === 0}
              />
            </div>
          </div>
          <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={paginatedAssignments as unknown as Record<string, unknown>[]}
              loading={isUpdating}
              loadingText={t("table.loadingAssignments") || "Loading assignments..."}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredAssignments.length}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <ConfirmModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={confirmDelete}
          title={t("classTeacher.deleteTitle")}
          message={t("classTeacher.deleteMessage")}
          confirmLabel={t("classTeacher.confirmDelete")}
          cancelLabel={t("common.cancel")}
        />

        <ConfirmModal
          isOpen={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          onConfirm={() => {
            setSaveModalOpen(false);
            handleEditSave();
          }}
          type="save"
          title={t("classTeacher.saveTitle")}
          message={t("classTeacher.saveMessage")}
          confirmLabel={t("classTeacher.confirmSave")}
          cancelLabel={t("common.cancel")}
        />
      </Stack>
    </div>
  );
};

export default AssignClassTeacherPage;