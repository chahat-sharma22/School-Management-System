"use client";
import React, { useState, useEffect, useCallback } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import { PiStudentFill } from "react-icons/pi";
import { fetchClasses, fetchSectionsForMultiClass } from "@/lib/api/academics/classes";
import {
  deleteStudentClassSection,
  listStudentsByClassSection,
  createStudentClass,
} from "@/shared/services/multi-class/multi";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import toast from "react-hot-toast";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";

interface ClassSectionPair {
  id: number;
  classId: number | null;
  sectionId: number | null;
  originalClassId?: number;
  originalSectionId?: number;
}

type Student = {
  id: number;
  name: string;
  admissionNumber: string;
  classSections: ClassSectionPair[];
  
};

export default function MultiClassForm() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [sectionsByClass, setSectionsByClass] = useState<Record<number, { id: number; name: string }[]>>({});
  const [students, setStudents] = useState<Student[]>([]);
  const [searchClass, setSearchClass] = useState<number | null>(null);
  const [searchSection, setSearchSection] = useState<number | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [showCards, setShowCards] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'remove' | 'update' | null>(null);
  const [pendingRemove, setPendingRemove] = useState<{ classSectionId: number; studentId: number } | null>(null);
  const [pendingStudent, setPendingStudent] = useState<Student | null>(null);
  const actions = getModuleActions("Student Information", "Multi Class Student")

  const getSectionsForClass = useCallback((classId: number | null) => {
    if (!classId) return [];
    return sectionsByClass[classId] || [];
  }, [sectionsByClass]);

  const getSearchSections = useCallback(() => {
    return getSectionsForClass(searchClass);
  }, [searchClass, getSectionsForClass]);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const cls = await fetchClasses();
        setClasses(cls || []);

        if (cls && cls.length > 0) {
          const classIds = cls.map((c:any) => c.id);
          const classSections = await fetchSectionsForMultiClass(classIds);
          const sectionsMap: Record<number, { id: number; name: string }[]> = {};
          classSections.forEach((cs: any, index: number) => {
            const classId = classIds[index];
            if (Array.isArray(cs["sections."])) {
              sectionsMap[classId] = cs["sections."].map((section: any) => ({
                id: section.id,
                name: section.name || "Unknown",
              }));
            }
          });
          setSectionsByClass(sectionsMap);
        }
      } catch {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.multiClass.Failed to load classes!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    };
    fetchInitialData();
  }, []);

 const fetchStudents = useCallback(async () => {
  if (!searchClass || !searchSection) {
    toast.custom((tItem) => (
      <Toast
        type="error"
        message={t("studentInformation.multiClass.Please select both class and section!")}
        onClose={() => toast.dismiss(tItem.id)}
      />
    ));
    return;
  }

  try {
    const data = await listStudentsByClassSection({
      classId: searchClass,
      sectionId: searchSection,
      page: 1,
      size: 20,
    });


    let formattedStudents = (data || []).map((s: any) => {
      const studentData = s["student."] || {};

      const classSections = Array.isArray(studentData["class_sections."])
        ? studentData["class_sections."].map((cs: any) => ({
            id: cs.id,
            classId: cs["class_."].id,
            sectionId: cs["section."].id,
            originalClassId: cs["class_."].id,
            originalSectionId: cs["section."].id,
          }))
        : [];

      return {
        id: studentData.id,
        name: `${studentData.first_name ?? ""} ${studentData.last_name ?? ""}`.trim(),
        admissionNumber: studentData.id || "",
        classSections,
      };
    });

    if (searchKeyword.trim()) {
      formattedStudents = formattedStudents.filter((s:any) =>
        s.name.toLowerCase().includes(searchKeyword.toLowerCase().trim())
      );
    }

    setStudents(formattedStudents);
    setShowCards(true);
  } catch (err) {
    console.error("Error fetching students:", err);
    toast.custom((tItem) => (
      <Toast
        type="error"
        message={t("studentInformation.multiClass.Failed to fetch students!")}
        onClose={() => toast.dismiss(tItem.id)}
      />
    ));
  }
}, [searchClass, searchSection, searchKeyword]);


  const handleAddPair = (studentId: number) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              classSections: [
                ...s.classSections,
                { id: Date.now(), classId: null, sectionId: null },
              ],
            }
          : s
      )
    );
  };

const handleRemovePair = (classSectionId: number, studentId: number) => {

  if (!Number.isInteger(classSectionId) || classSectionId <= 0) {
    console.error("Invalid classSectionId provided:", classSectionId);
    toast.custom((tItem) => (
      <Toast
        type="error"
        message={t("studentInformation.multiClass.Invalid class-section ID provided!")}
        onClose={() => toast.dismiss(tItem.id)}
      />
    ));
    return;
  }

  if (classSectionId > 1000000000000) {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              classSections: s.classSections.filter((p) => p.id !== classSectionId),
            }
          : s
      )
    );
    toast.custom((tItem) => (
      <Toast
        type="success"
        message={t("studentInformation.multiClass.New class-section removed from list!")}
        onClose={() => toast.dismiss(tItem.id)}
      />
    ));
    return;
  }

  setPendingRemove({ classSectionId, studentId });
  setConfirmMode('remove');
  setConfirmOpen(true);
};

  const handleConfirmRemove = async () => {
    if (!pendingRemove) return;

    const { classSectionId, studentId } = pendingRemove;

    try {
      const idsToDelete = [classSectionId];
      
      await deleteStudentClassSection(idsToDelete);
      
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.multiClass.Class-section deleted successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      await fetchStudents();
    } catch (error) {
      console.error("Delete failed for classSectionId:", classSectionId, "Error:", error);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.multiClass.Failed to delete class-section! Please check the ID and try again.")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setConfirmOpen(false);
      setPendingRemove(null);
      setConfirmMode(null);
    }
  };

  const handleChange = (
    studentId: number,
    pairId: number,
    field: "classId" | "sectionId",
    value: number | null
  ) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              classSections: s.classSections.map((p) =>
                p.id === pairId ? { ...p, [field]: value } : p
              ),
            }
          : s
      )
    );
  };

  const handleUpdate = (student: Student) => {
    setPendingStudent(student);
    setConfirmMode('update');
    setConfirmOpen(true);
  };

  const handleConfirmUpdate = async () => {
    if (!pendingStudent) return;

    const student = pendingStudent;

    try {
      const updatePromises = student.classSections.map(async (pair) => {
        if (pair.id > 1000000000000) {
          if (!pair.classId || !pair.sectionId) {
            return null;
          }
          const newId = await createStudentClass(student.id, pair.classId, pair.sectionId);
          return {
            ...pair,
            id: newId,
            originalClassId: pair.classId,
            originalSectionId: pair.sectionId,
          };
        } else {
          if (!pair.classId || !pair.sectionId) {
            await deleteStudentClassSection([pair.id]);
            return null;
          }
          if (
            pair.classId !== pair.originalClassId ||
            pair.sectionId !== pair.originalSectionId
          ) {
            await deleteStudentClassSection([pair.id]);
            const newId = await createStudentClass(student.id, pair.classId, pair.sectionId);
            return {
              ...pair,
              id: newId,
              originalClassId: pair.classId,
              originalSectionId: pair.sectionId,
            };
          }
          return pair;
        }
      });

      await Promise.all(updatePromises);
      
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.multiClass.Student updated successfully!", { name: student.name })}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      await fetchStudents();
      
    } catch (error) {
      console.error("Error updating student:", error);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.multiClass.Failed to update student!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setConfirmOpen(false);
      setPendingStudent(null);
      setConfirmMode(null);
    }
  };

  const handleConfirm = () => {
    if (confirmMode === 'remove') {
      handleConfirmRemove();
    } else if (confirmMode === 'update') {
      handleConfirmUpdate();
    }
  };

  const getConfirmTitle = () => {
    if (confirmMode === 'remove') return 'Confirm Delete';
    if (confirmMode === 'update' && pendingStudent) return 'Confirm Update';
    return 'Confirm Action';
  };

  const getConfirmMessage = () => {
    if (confirmMode === 'remove') {
      return  t("studentInformation.multiClass.This action will permanently delete the class-section assignment. Are you sure you want to proceed?");
    }
    if (confirmMode === 'update' && pendingStudent) {
      return `This will update the class-section assignments for ${pendingStudent.name}. Any changes, additions, or removals will be applied. Are you sure?`;
    }
    return t("studentInformation.multiClass.Are you sure you want to proceed?");
  };

  const getConfirmLabel = () => {
    if (confirmMode === 'remove') return  t("studentInformation.multiClass.Yes, delete it");
    if (confirmMode === 'update') return  t("studentInformation.multiClass.Yes, update it");
    return  t("studentInformation.multiClass.Confirm");
  };

  const getConfirmType = () => {
    if (confirmMode === 'remove') return 'delete';
    if (confirmMode === 'update') return 'save';
    return 'save';
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-4 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium text-gray-800">{t("studentInformation.multiClass.Search Students")}</h2>
            <p className="text-sm text-gray-400">
              {t("studentInformation.multiClass.Search students by class, section or keyword")}
            </p>
          </div>
        </div>

        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormInput
              label={t("studentInformation.multiClass.Class")}
              type="select"
              required
              value={searchClass ?? ""}
              onChange={(value: any) => setSearchClass(Number(value) || null)}
              options={[
                { label: t("studentInformation.multiClass.Select Class"), value: "default" },
                ...classes.map((c) => ({
                  label: c.name,
                  value: String(c.id ?? `class-${c.name}`),
                })),
              ]}
            />

            <FormInput
              label={t("studentInformation.multiClass.Section")}
              type="select"
              required
              value={searchSection ?? ""}
              onChange={(value: any) => setSearchSection(Number(value) || null)}
              options={[
                { label: t("studentInformation.multiClass.Select Section"), value: "default" },
                ...getSearchSections().map((s) => ({ label: s.name, value: String(s.id) })),
              ]}
            />

            {/* <FormInput
              label={t("studentInformation.multiClass.Keyword")}
              type="text"
              value={searchKeyword}
              onChange={(e: any) => setSearchKeyword(e.target.value)}
              placeholder={t("studentInformation.multiClass.Search by student name")}
            /> */}
          </Flex>

          <Flex gap={4} className="w-full justify-end">
            <Button
              type="button"
              text={t("studentInformation.multiClass.Search")}
              onClick={fetchStudents}
              disabled={!searchClass || !searchSection}
            />
          </Flex>
        </form>
      </section>

      {showCards && (
        <section className="bg-white shadow rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-6 text-gray-800">{t("studentInformation.multiClass.Select Criteria")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {students.map((student) => (
              <div
                key={student.id}
                className="border-2 border-gray-200 rounded-xl shadow-md bg-white flex flex-col h-[450px] hover:shadow-lg transition-shadow duration-200"
              >
                <div className="px-5 py-4 bg-gradient-to-r from-[#4E99AD]/10 to-[#4E99AD]/5 border-b border-gray-200 rounded-t-xl">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-lg text-gray-800 mb-1">
                        {student.name}
                      </h4>
                      <p className="text-sm text-gray-500 mb-1">{t("studentInformation.multiClass.Adm:")} {student.admissionNumber}</p>
                    </div>
                    {actions?.includes('ADD') && (<button
                      className="bg-[#4E99AD] hover:bg-[#4E99AD] hover:opacity-90 text-white rounded-lg px-4 py-2 font-medium transition-colors duration-150 shadow-sm"
                      onClick={() => handleAddPair(student.id)}
                      title={t("studentInformation.multiClass.Add new class-section")}
                    >
                       {t("studentInformation.multiClass.Add")}
                    </button>)}
                  </div>
                </div>

                <div className="p-5 flex-1 overflow-y-auto">
                  <div className="flex flex-col gap-4">
                    {student.classSections.length === 0 ? (
                      <div className="text-center py-8 text-gray-400">
                        <p className="text-sm">{t("studentInformation.multiClass.No class-section assignments yet")}</p>
                        <p className="text-xs mt-1">{t("studentInformation.multiClass.Click Add to create one")}</p>
                      </div>
                    ) : (
                      student.classSections.map((pair, index) => (
                        <div key={pair.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-[#4E99AD] transition-colors">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              {t("studentInformation.multiClass.Assignment")} {index + 1}
                            </span>
                            {actions?.includes('DELETE') && (<button
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150"
                              onClick={() => handleRemovePair(pair.id, student.id)}
                              title={t("studentInformation.multiClass.Remove this assignment")}
                            >
                              {t("studentInformation.multiClass.Remove")}
                            </button>)}
                          </div>
                          <div className="flex items-end gap-3">
                            <div className="flex-1">
                              <FormInput
                                label={t("studentInformation.multiClass.Class")}
                                type="select"
                                value={pair.classId ?? ""}
                                onChange={(value: any) =>
                                  handleChange(student.id, pair.id, "classId", Number(value) || null)
                                }
                                options={[
                                  { label: t("studentInformation.multiClass.Select Class"), value: "default" },
                                  ...classes.map((c) => ({
                                    label: c.name,
                                    value: String(c.id),
                                  })),
                                ]}
                              />
                            </div>
                            <div className="flex-1">
                              <FormInput
                                label={t("studentInformation.multiClass.Section")}
                                type="select"
                                value={pair.sectionId ?? ""}
                                onChange={(value: any) =>
                                  handleChange(student.id, pair.id, "sectionId", Number(value) || null)
                                }
                                options={[
                                  { label: t("studentInformation.multiClass.Select Section"), value: "default" },
                                  ...getSectionsForClass(pair.classId).map((s) => ({
                                    label: s.name,
                                    value: String(s.id),
                                  })),
                                ]}
                              />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Fixed Bottom Button */}
                <div className="px-5 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl flex justify-end">
                  { actions?.includes("EDIT") && (
                  <Button
                    text={t("studentInformation.multiClass.Update")}
                    type="button"
                    onClick={() => handleUpdate(student)}
                    className="bg-[#4E99AD] hover:bg-[#4E99AD] hover:opacity-90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors duration-150 shadow-sm"
                  />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => {
          setConfirmOpen(false);
          setConfirmMode(null);
          setPendingRemove(null);
          setPendingStudent(null);
        }}
        onConfirm={handleConfirm}
        title={getConfirmTitle()}
        message={getConfirmMessage()}
        confirmLabel={getConfirmLabel()}
        cancelLabel={t("studentInformation.multiClass.Cancel")}
        type={getConfirmType()}
      />
    </Stack>
  );
}