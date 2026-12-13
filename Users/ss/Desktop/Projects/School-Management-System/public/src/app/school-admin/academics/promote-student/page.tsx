"use client";

import React, { useState, useEffect } from "react";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import {
  fetchStudentsForPromotion,
  fetchAcademicYears,
  createPromoteStudentInstance,
  updatePromotionLine,
  promoteStudentsWithInstance
} from "@/lib/api/academics/promote-student";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FaGraduationCap } from "react-icons/fa";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";

interface Student extends Record<string, unknown> {
  id: number;
  admission_no: string;
  name: string;
  roll_number: string;
  class_: number;
  section: number;
  gender: string;
  date_of_birth: string;
  current_result?: string;
  next_session_status?: string;
  parents: {
    father_name: string;
    mother_name: string;
  };
  promotion_line_id: number;
  student_id: number;
  guardian_name?: string;
}

interface Criteria {
  class: string;
  section: string;
}

interface PromoteCriteria {
  promoteInSession: string;
  toClass: string;
  toSection: string;
  fromClass: string;
  fromSection: string;
}

export default function PromoteStudentPage() {
  const { t } = useTranslation();
  const [promoteCriteria, setPromoteCriteria] = useState<PromoteCriteria>({
    promoteInSession: "",
    toClass: "",
    toSection: "",
    fromClass: "",
    fromSection: ""
  });
  const [promotionInstanceId, setPromotionInstanceId] = useState<number | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);
  const [originalStudentData, setOriginalStudentData] = useState<
    Map<number, { current_result: string; next_session_status: string }>
  >(new Map());
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Dropdown options
  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);
  const [promoteClassOptions, setPromoteClassOptions] = useState<any[]>([]);
  const [promoteSectionOptions, setPromoteSectionOptions] = useState<any[]>([]);
  const [sessionOptions, setSessionOptions] = useState<any[]>([]);
  const actions = getModuleActions("Academics", "Promote Students");

  // Fetch classes and sections on mount
  useEffect(() => {
    fetchClasses()
      .then((res) => setClassOptions(Array.isArray(res) ? res : res?.result || []))
      .catch(() => setClassOptions([]));

    fetchSections()
      .then((res) => {
        let sectionsData: any[] = [];
        if (res && typeof res === "object" && "sections" in res) {
          sectionsData = (res as { sections: any[] }).sections || [];
        } else if (res && typeof res === "object" && "result" in res) {
          const result = (res as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(res)) {
          sectionsData = res as any[];
        }
        setSectionOptions(sectionsData);
        setPromoteSectionOptions(sectionsData);
      })
      .catch(() => setSectionOptions([]));

    fetchClasses()
      .then((res) => setPromoteClassOptions(Array.isArray(res) ? res : res?.result || []))
      .catch(() => setPromoteClassOptions([]));

    fetchAcademicYears()
      .then((res) => {
        setSessionOptions(Array.isArray(res) ? res : res?.result || []);
      })
      .catch(() => setSessionOptions([]));
  }, []);

  // Memoized filtered sections to avoid extra renders
  const filteredFromSectionOptions = React.useMemo(() => {
    const fromClass = classOptions.find((c: any) => String(c.id) === String(promoteCriteria.fromClass));
    const fromSectionIds: number[] = Array.isArray(fromClass?.sections) ? fromClass.sections : [];
    return fromSectionIds.length > 0
      ? sectionOptions.filter((s: any) => fromSectionIds.includes(Number(s.id)))
      : sectionOptions;
  }, [promoteCriteria.fromClass, classOptions, sectionOptions]);

  const filteredToSectionOptions = React.useMemo(() => {
    const toClass = promoteClassOptions.find((c: any) => String(c.id) === String(promoteCriteria.toClass));
    const toSectionIds: number[] = Array.isArray(toClass?.sections) ? toClass.sections : [];
    return toSectionIds.length > 0
      ? promoteSectionOptions.filter((s: any) => toSectionIds.includes(Number(s.id)))
      : promoteSectionOptions;
  }, [promoteCriteria.toClass, promoteClassOptions, promoteSectionOptions]);

  // Ensure selected section remains valid without causing loops
  useEffect(() => {
    if (
      promoteCriteria.fromSection &&
      !filteredFromSectionOptions.some((s: any) => String(s.id) === String(promoteCriteria.fromSection))
    ) {
      setPromoteCriteria((prev) => ({ ...prev, fromSection: "" }));
    }
  }, [filteredFromSectionOptions, promoteCriteria.fromSection]);

  useEffect(() => {
    if (
      promoteCriteria.toSection &&
      !filteredToSectionOptions.some((s: any) => String(s.id) === String(promoteCriteria.toSection))
    ) {
      setPromoteCriteria((prev) => ({ ...prev, toSection: "" }));
    }
  }, [filteredToSectionOptions, promoteCriteria.toSection]);

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPromoteCriteria({ ...promoteCriteria, [e.target.name]: e.target.value });
  };

  const handlePromoteCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPromoteCriteria({ ...promoteCriteria, [e.target.name]: e.target.value });
  };

  const handleSearch = async () => {
    if (
      !promoteCriteria.fromClass ||
      !promoteCriteria.fromSection ||
      !promoteCriteria.promoteInSession ||
      !promoteCriteria.toClass ||
      !promoteCriteria.toSection
    ) {
      toast.custom((tItems) => (
        <Toast type="error" message={t("promoteStudents.toastAllCriteria")} onClose={() => toast.dismiss(tItems.id)} />
      ));
      return;
    }

    setLoading(true);
    setError(null);
    setSearchAttempted(true);

    try {
      const promoteStudentInstance = await createPromoteStudentInstance({
        fromClass: Number(promoteCriteria.fromClass),
        fromSection: Number(promoteCriteria.fromSection),
        promoteInSession: Number(promoteCriteria.promoteInSession),
        toClass: Number(promoteCriteria.toClass),
        toSection: Number(promoteCriteria.toSection)
      });
      setPromotionInstanceId(promoteStudentInstance[0]);
      const result = await fetchStudentsForPromotion(promoteStudentInstance[0]);
      const studentsData = result?.students || [];
      const processedStudents: Student[] = studentsData.map((student: any) => {
        const { parents = {}, guardian_name } = student;
        const fatherName = parents.father_name?.trim?.() || "";
        return {
          ...student,
          parents: {
            ...parents,
            father_name: fatherName || guardian_name || ""
          }
        };
      });
      setStudents(processedStudents);

      const originalData = new Map<number, { current_result: string; next_session_status: string }>();
      processedStudents.forEach((student: Student) => {
        originalData.set(student.student_id, {
          current_result: student.current_result || "pass",
          next_session_status: student.next_session_status || "continue"
        });
      });
      setOriginalStudentData(originalData);

      setSelectedStudents([]);
    } catch (err: any) {
      setError(err.message || "Failed to fetch students");
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStudentSelect = (studentId: number) => {
    setSelectedStudents((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSelectAll = () => {
    if (selectedStudents.length === students.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map((student) => student.id));
    }
  };

  const handlePromote = async () => {
    if (selectedStudents.length === 0) {
      toast.custom((tItems) => (
        <Toast
          type="error"
          message={t("promoteStudents.toastSelectStudent")}
          onClose={() => toast.dismiss(tItems.id)}
        />
      ));
      return;
    }

    if (!promoteCriteria.promoteInSession || !promoteCriteria.toClass || !promoteCriteria.toSection) {
      toast.custom((tItems) => (
        <Toast type="error" message={t("promoteStudents.toastFillCriteria")} onClose={() => toast.dismiss(tItems.id)} />
      ));
      return;
    }

    if (!promotionInstanceId) {
      toast.custom((tItems) => (
        <Toast type="error" message={t("promoteStudents.toastNoInstance")} onClose={() => toast.dismiss(tItems.id)} />
      ));
      return;
    }

    setLoading(true);
    try {
      let hasChanges = false;
      const studentsWithChanges: number[] = [];

      for (const studentId of selectedStudents) {
        const currentResultElement = document.querySelector(
          `input[name="current_result_${studentId}"]:checked`
        ) as HTMLInputElement;
        const nextSessionStatusElement = document.querySelector(
          `input[name="next_session_status_${studentId}"]:checked`
        ) as HTMLInputElement;

        const currentResult = currentResultElement?.value || "pass";
        const nextSessionStatus = nextSessionStatusElement?.value || "continue";

        const originalData = originalStudentData.get(studentId);

        if (
          originalData &&
          (originalData.current_result !== currentResult || originalData.next_session_status !== nextSessionStatus)
        ) {
          hasChanges = true;
          studentsWithChanges.push(studentId);

          const student = students.find((s) => s.student_id === studentId);
          if (student) {
            await updatePromotionLine(student.promotion_line_id, {
              current_result: currentResult,
              next_session_status: nextSessionStatus
            });
          }
        }
      }

      const promotionLineIds: number[] = [];
      for (const studentId of selectedStudents) {
        const student = students.find((s) => s.student_id === studentId);
        if (student) {
          promotionLineIds.push(student.promotion_line_id);
        }
      }

      if (hasChanges) {
        await promoteStudentsWithInstance(promotionLineIds);
        toast.custom((tItems) => (
          <Toast
            type="success"
            message={`${selectedStudents.length} ${t("promoteStudents.toastSuccess")}`}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      } else {
        await promoteStudentsWithInstance(promotionLineIds);
        toast.custom((tItems) => (
          <Toast
            type="success"
            message={`${selectedStudents.length} ${t("promoteStudents.toastSuccess")}`}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
      }

      setSelectedStudents([]);
      await handleSearch();
    } catch (err: any) {
      console.error("Failed to promote students:", err);
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<Student>[] = [
    {
      header: (
        <input
          type="checkbox"
          checked={selectedStudents.length === students.length && students.length > 0}
          onChange={handleSelectAll}
          className="rounded border-gray-300"
        />
      ),
      accessor: "id",
      cell: (_, row) => (
        <input
          type="checkbox"
          checked={selectedStudents.includes(row.student_id)}
          onChange={() => handleStudentSelect(row.student_id)}
          className="rounded border-gray-300"
        />
      ),
      className: "w-12"
    },
    {
      header: "Admission No",
      accessor: "admission_no",
      className: "min-w-[120px]"
    },
    {
      header: "Student Name",
      accessor: "name",
      cell: (value, row) => row.name,
      className: "min-w-[150px]"
    },
    {
      header: "Father/Guardian",
      accessor: "parents",
      cell: (value) => (value as any)?.guardian_name || (value as any)?.father_name || "",
      className: "min-w-[150px]"
    },
    {
      header: "Date Of Birth",
      accessor: "date_of_birth",
      cell: (value) => (value ? new Date(value as string).toLocaleDateString("en-GB") : ""),
      className: "min-w-[120px]"
    },
    {
      header: "Current Result",
      accessor: "current_result",
      cell: (value, row) => (
        <div className="flex gap-2">
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name={`current_result_${row.student_id}`}
              value="pass"
              defaultChecked
              className="rounded border-gray-300"
            />
            <span className="text-sm">{t("promoteStudents.pass")}</span>
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name={`current_result_${row.student_id}`}
              value="fail"
              className="rounded border-gray-300"
            />
            <span className="text-sm">{t("promoteStudents.fail")}</span>
          </label>
        </div>
      ),
      className: "min-w-[150px]"
    },
    {
      header: "Next Session Status",
      accessor: "next_session_status",
      cell: (value, row) => (
        <div className="flex gap-2">
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name={`next_session_status_${row.student_id}`}
              value="continue"
              defaultChecked
              className="rounded border-gray-300"
            />
            <span className="text-sm">{t("promoteStudents.continue")}</span>
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name={`next_session_status_${row.student_id}`}
              value="leave"
              className="rounded border-gray-300"
            />
            <span className="text-sm">{t("promoteStudents.leave")}</span>
          </label>
        </div>
      ),
      className: "min-w-[180px]"
    }
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-xl w-full">
        {/* Header */}
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <FaGraduationCap size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("promoteStudents.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("promoteStudents.subtitle")}
              </div>
            </div>
          </div>
        </Flex>

        {/* Criteria Section */}
        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-4">{t("promoteStudents.selectCriteria")}</div>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">
                  {t("promoteStudents.fromClassLabel")} <span className="text-red-600">*</span>
                </label>
                <select
                  name="fromClass"
                  value={promoteCriteria.fromClass}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t("promoteStudents.selectOption")}</option>
                  {classOptions.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">
                  {t("promoteStudents.fromSectionLabel")} <span className="text-red-600">*</span>
                </label>
                <select
                  name="fromSection"
                  value={promoteCriteria.fromSection}
                  onChange={handleCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t("promoteStudents.selectOption")}</option>
                  {filteredFromSectionOptions.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Promote Students Section */}
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-4">{t("promoteStudents.promoteSectionTitle")}</div>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">
                  {t("promoteStudents.promoteInSessionLabel")} <span className="text-red-600">*</span>
                </label>
                <select
                  name="promoteInSession"
                  value={promoteCriteria.promoteInSession}
                  onChange={handlePromoteCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t("promoteStudents.selectOption")}</option>
                  {sessionOptions?.map((session: any) => (
                    <option key={session.id} value={session.id}>
                      {session.session}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">
                  {t("promoteStudents.toClassLabel")} <span className="text-red-600">*</span>
                </label>
                <select
                  name="toClass"
                  value={promoteCriteria.toClass}
                  onChange={handlePromoteCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t("promoteStudents.selectOption")}</option>
                  {promoteClassOptions.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="block font-medium mb-1">
                  {t("promoteStudents.toSectionLabel")} <span className="text-red-600">*</span>
                </label>
                <select
                  name="toSection"
                  value={promoteCriteria.toSection}
                  onChange={handlePromoteCriteriaChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                >
                  <option value="">{t("promoteStudents.selectOption")}</option>
                  {filteredToSectionOptions.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                className="bg-[#4E99AD] hover:bg-[#4E99AD] hover:opacity-90 text-white px-4 py-2 rounded flex items-center gap-2"
                onClick={handleSearch}
                disabled={!promoteCriteria.fromClass || !promoteCriteria.fromSection || loading}
              >
                {loading ? t("promoteStudents.searching") : t("promoteStudents.searchButton")}
              </button>
            </div>
          </div>

          {/* Results Section */}
          {searchAttempted && (
            <div className="bg-white rounded-lg shadow-none p-0 w-full">
              {students.length > 0 && (
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">{t("promoteStudents.studentsList")}</h3>
                  </div>

                  <CommonTable<Student>
                    columns={columns}
                    data={students}
                    loading={loading}
                    loadingText={t("promoteStudents.loadingStudents")}
                    noDataText={t("promoteStudents.noStudents")}
                  />

                  {students.length > 0 && (
                    <div className="flex justify-end mt-4">
                      {actions?.includes("EDIT") && (
                        <button
                          className="bg-[#4E99AD] hover:bg-[#4E99AD] hover:opacity-90 text-white px-6 py-2 rounded flex items-center gap-2"
                          onClick={() => setConfirmOpen(true)}
                          disabled={loading}
                        >
                          {loading ? t("promoteStudents.promoting") : t("promoteStudents.promoteButton")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {searchAttempted && !loading && students.length === 0 && (
                <div className="text-center py-8 text-gray-400">{t("promoteStudents.noStudentsCenter")}</div>
              )}
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          handlePromote();
        }}
        title={t("promoteStudents.confirmTitle")}
        message={t("promoteStudents.confirmMessage")}
        confirmLabel={t("promoteStudents.confirmYes")}
        cancelLabel={t("promoteStudents.confirmCancel")}
        type="save"
      />
    </Stack>
  );
}
