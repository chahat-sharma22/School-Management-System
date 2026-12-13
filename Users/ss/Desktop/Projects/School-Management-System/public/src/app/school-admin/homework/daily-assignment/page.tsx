"use client";
import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { fetchClasses, fetchSections, fetchSubjectGroups, fetchSubjectsOriginal } from "@/lib/api/homework";
import { fetchDailyAssignments } from "@/lib/api/student-homework";
import { evaluateDailyAssignment } from "@/lib/api/student-homework/evaluateDailyAssignment";
import { FaBook } from "react-icons/fa";
import AssignmentDetailModal from "./AssignmentDetailModal";
import EvaluationModal from "./EvaluationModal";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";
interface DropdownOption {
  id: number;
  name: string;
}

const DailyAssignment = (): JSX.Element => {
  const { t } = useTranslation();
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [selectedAssignmentForEvaluation, setSelectedAssignmentForEvaluation] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAssignmentDetailOpen, setIsAssignmentDetailOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [data, setData] = useState<any[]>([]);
  const actions = getModuleActions("Homework", "Daily Assignment");


  const [searchCriteria, setSearchCriteria] = useState({
    class: "",
    section: "",
    subjectGroup: "",
    subject: "",
    date: ""
  });

  const [classOptions, setClassOptions] = useState<DropdownOption[]>([]);
  const [sectionOptions, setSectionOptions] = useState<DropdownOption[]>([]);
  const [subjectGroupOptions, setSubjectGroupOptions] = useState<DropdownOption[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<DropdownOption[]>([]);
  const [allSubjects, setAllSubjects] = useState<DropdownOption[]>([]);

  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async (): Promise<void> => {
    setLoading(true);
    try {
      const [classesData, sectionsData, subjectGroupsData, subjectsData] = await Promise.all([
        fetchClasses(),
        fetchSections(),
        fetchSubjectGroups(),
        fetchSubjectsOriginal()
      ]);

      let classesArray: any[] = [];
      if (classesData && typeof classesData === "object" && "result" in classesData) {
        classesArray = Array.isArray(classesData.result) ? classesData.result : [];
      } else if (Array.isArray(classesData)) {
        classesArray = classesData;
      }
      setClassOptions(classesArray || []);

      let sectionsArray: any[] = [];
      if (sectionsData && typeof sectionsData === "object" && "sections" in sectionsData) {
        sectionsArray = (sectionsData as { sections: any[] }).sections || [];
      } else if (sectionsData && typeof sectionsData === "object" && "result" in sectionsData) {
        const result = (sectionsData as { result: unknown }).result;
        sectionsArray = Array.isArray(result) ? result : [];
      } else if (Array.isArray(sectionsData)) {
        sectionsArray = sectionsData as any[];
      }
      setSectionOptions(sectionsArray);

      const subjectGroupsArray = Array.isArray(subjectGroupsData?.result)
        ? subjectGroupsData.result
        : subjectGroupsData;
      setSubjectGroupOptions(subjectGroupsArray || []);

      let subjectsArray: any[] = [];
      if (subjectsData && typeof subjectsData === "object" && "result" in subjectsData) {
        subjectsArray = Array.isArray(subjectsData.result) ? subjectsData.result : [];
      } else if (Array.isArray(subjectsData)) {
        subjectsArray = subjectsData;
      }
      setAllSubjects(subjectsArray || []);
    } catch (error) {
      console.error("Failed to load initial data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchCriteria.subjectGroup && allSubjects.length > 0) {
      const selectedSubjectGroupObj = subjectGroupOptions.find((sg) => String(sg.id) === searchCriteria.subjectGroup);
      if (selectedSubjectGroupObj && Array.isArray((selectedSubjectGroupObj as any).subjects)) {
        const subjectOptionsForGroup = (selectedSubjectGroupObj as any).subjects
          .map((subjId: number) => {
            const subj = allSubjects?.find?.((s) => s.id === subjId);
            return subj || null;
          })
          .filter(Boolean);
        setSubjectOptions(subjectOptionsForGroup);
      } else {
        setSubjectOptions(allSubjects);
      }
    } else {
      setSubjectOptions([]);
    }
  }, [searchCriteria.subjectGroup, allSubjects, subjectGroupOptions]);

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>): void => {
    const { name, value } = e.target;
    setSearchCriteria((prev) => ({ ...prev, [name]: value }));

    if (name === "class") {
      setSearchCriteria((prev) => ({ ...prev, section: "", subjectGroup: "", subject: "" }));
    } else if (name === "section") {
      setSearchCriteria((prev) => ({ ...prev, subjectGroup: "", subject: "" }));
    } else if (name === "subjectGroup") {
      setSearchCriteria((prev) => ({ ...prev, subject: "" }));
    }
  };

  const handleSearch = async (): Promise<void> => {
    if (!searchCriteria.class) {
      toast.custom((t) => (
        <Toast type="warning" message="Please select at least a class to search" onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    setSearching(true);
    try {
      const filters: any = {};
      if (searchCriteria.class) filters.classId = parseInt(searchCriteria.class);
      if (searchCriteria.section) filters.sectionId = parseInt(searchCriteria.section);
      if (searchCriteria.subjectGroup) filters.subjectGroupId = parseInt(searchCriteria.subjectGroup);
      if (searchCriteria.subject) filters.subjectId = parseInt(searchCriteria.subject);
      if (searchCriteria.date) {
        let dateStr = searchCriteria.date;
        if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
          const [dd, mm, yyyy] = dateStr.split("-");
          dateStr = `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
        } else if (/^\d{4}\/\d{2}\/\d{2}$/.test(dateStr)) {
          dateStr = dateStr.replace(/\//g, "-");
        }
        filters.createdDate = { op: ">=", value: dateStr };
      }

      const response = await fetchDailyAssignments(filters);
      console.log("fetchDailyAssignments response:", response);
      const rawData = Array.isArray(response) ? response : response?.data || [];
      const mapped = rawData.map((row: any) => {
        const submissions = Array.isArray(row["submissions."]) ? row["submissions."] : [];
        const primarySubmission = submissions.find((submission) => submission?.student) || submissions[0] || null;

        const coerceToNumber = (value: unknown): number | null => {
          if (typeof value === "number" && !Number.isNaN(value)) {
            return value;
          }
          if (typeof value === "string" && value.trim() !== "") {
            const parsed = Number(value);
            return Number.isNaN(parsed) ? null : parsed;
          }
          return null;
        };

        const rawStudent = primarySubmission?.student || row["student."] || row.student || null;
        let studentId: number | null = null;
        let studentName: string | null = null;

        if (typeof rawStudent === "number") {
          studentId = coerceToNumber(rawStudent);
        } else if (Array.isArray(rawStudent)) {
          studentId = coerceToNumber(rawStudent[0]);
          studentName = typeof rawStudent[1] === "string" ? rawStudent[1] : null;
        } else if (rawStudent && typeof rawStudent === "object") {
          const maybeId = (rawStudent as any).id ?? (rawStudent as any)["id"];
          const maybeName = (rawStudent as any).name ?? (rawStudent as any)["name"];
          studentId = coerceToNumber(maybeId);
          studentName = typeof maybeName === "string" ? maybeName : null;
        }

        return {
          ...row,
          studentId,
          class: row["class_."]?.name || row["class_.name"] || row.class_?.name || "",
          section: row["section."]?.name || row["section.name"] || row.section?.name || "",
          subject: row["subject."]?.name || row["subject.name"] || row.subject?.name || "",
          createdBy: studentName || row["created_by."]?.name || row["created_by.name"] || row.created_by?.name || "",
          description: row.title || row.description || "",
          submissionDate:
            typeof row.create_date === "string" && row.create_date.includes("T")
              ? row.create_date.split("T")[0]
              : typeof row.create_date === "string"
                ? row.create_date
                : row.create_date && typeof row.create_date === "object" && row.create_date.year
                  ? `${row.create_date.year}-${String(row.create_date.month).padStart(2, "0")}-${String(row.create_date.day).padStart(2, "0")}`
                  : "",
          evaluationDate:
            typeof row.evaluation_date === "string" && row.evaluation_date.includes("T")
              ? row.evaluation_date.split("T")[0]
              : typeof row.evaluation_date === "string"
                ? row.evaluation_date
                : row.evaluation_date && typeof row.evaluation_date === "object" && row.evaluation_date.year
                  ? `${row.evaluation_date.year}-${String(row.evaluation_date.month).padStart(2, "0")}-${String(row.evaluation_date.day).padStart(2, "0")}`
                  : ""
        };
      });
      setData(mapped);
    } catch (error) {
      console.error("Failed to search daily assignments:", error);
      toast.error("Failed to search daily assignments");
    } finally {
      setSearching(false);
    }
  };

  const columns: Column[] = [
    { header: "Student Name", accessor: "createdBy" },
    { header: "Class", accessor: "class" },
    { header: "Section", accessor: "section" },
    { header: "Subject", accessor: "subject" },
    { header: "Title", accessor: "description" },
    { header: "Submission Date", accessor: "submissionDate" },
    { header: "Evaluation Date", accessor: "evaluationDate"
    },
    { header: "Evaluated By", accessor: "evaluatedBy"},
    {
      header: "Action",
      accessor: "action",
      cell: (_,row: any) => (
        <div className="flex gap-3 items-center">
          {actions?.includes("Daily Assignment Evaluation") && <button
            className="group p-1 rounded transition-colors"
            title="Evaluate"
            style={{ background: "transparent" }}
            onClick={() => {
              setSelectedRow(row);
              setSelectedAssignmentForEvaluation(row);
              setIsEvaluationModalOpen(true);
            }}
          >
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24" className="transition-colors">
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="#22c55e" strokeWidth="2" fill="#fff" />
              <rect x="7" y="9" width="10" height="2" rx="1" fill="#22c55e" />
              <rect x="7" y="13" width="6" height="2" rx="1" fill="#22c55e" />
            </svg>
          </button>}
          {actions?.includes("VIEW") && <button
            className="group p-1 rounded transition-colors hover:bg-gray-100"
            title="View"
            onClick={() => {
              setSelectedAssignment({
                title: row.description,
                description: row.description,
                submissionDate: row.submissionDate,
                evaluationDate: row.evaluationDate,
                studentName: row.createdBy,
                evaluatedBy: row.evaluatedBy,
                className: row.class,
                section: row.section,
                subject: row.subject,
                attachment_url: row.attachment_url,
                attachment_filename: row.attachment_filename
              });
              setIsAssignmentDetailOpen(true);
            }}
          >
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
              <rect x="4" y="7" width="16" height="2" rx="1" fill="#444" />
              <rect x="4" y="11" width="16" height="2" rx="1" fill="#444" />
              <rect x="4" y="15" width="16" height="2" rx="1" fill="#444" />
            </svg>
          </button>}
          <AssignmentDetailModal
            isOpen={isAssignmentDetailOpen}
            onClose={() => setIsAssignmentDetailOpen(false)}
            assignment={selectedAssignment || {}}
          />
        </div>
      )
    }
  ];

  return (
    <div className="max-w-screen-2xl w-full mx-auto p-2 sm:p-4 md:p-6 lg:p-8 !pt-0 gap-5 flex flex-col">
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-4 md:p-6 lg:p-8 w-full">
        <div className="flex items-center gap-2 mb-2">
          <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
            <FaBook size={28} />
          </div>
          <h2 className="text-2xl font-semibold">{t("homework.selectCriteria")}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6 items-end w-full">
          <div>
            <label className="block font-semibold mb-1" htmlFor="class">
              {t("homework.tableHeaderClass")} <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
              name="class"
              id="class"
              value={searchCriteria.class}
              onChange={handleCriteriaChange}
              disabled={loading}
            >
              <option value="">{t("homework.select")}</option>
              {classOptions.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1" htmlFor="section">
              {t("homework.tableHeaderSection")} <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
              name="section"
              id="section"
              value={searchCriteria.section}
              onChange={handleCriteriaChange}
              disabled={loading}
            >
              <option value="">{t("homework.select")}</option>
              {((): JSX.Element[] => {
                const selectedClassObj = classOptions.find((cls) => String(cls.id) === searchCriteria.class);
                const classWithSections = selectedClassObj as any;
                const filteredSections =
                  classWithSections && Array.isArray(classWithSections.sections)
                    ? sectionOptions.filter((sec) => classWithSections.sections.includes(Number(sec.id)))
                    : [];
                return filteredSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ));
              })()}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1" htmlFor="subjectGroup">
              {t("homework.tableHeaderSubjectGroup")}<span className="text-red-500">*</span>
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
              name="subjectGroup"
              id="subjectGroup"
              value={searchCriteria.subjectGroup}
              onChange={handleCriteriaChange}
              disabled={loading}
            >
              <option value="">{t("homework.select")}</option>
              {((): JSX.Element[] => {
                const selectedClassObj = classOptions.find((cls) => String(cls.id) === searchCriteria.class);
                const filteredSubjectGroups =
                  selectedClassObj && searchCriteria.section
                    ? subjectGroupOptions.filter((sg) => {
                        const sgWithRelations = sg as any;
                        return (
                          sgWithRelations.class_ === selectedClassObj.id &&
                          Array.isArray(sgWithRelations.sections) &&
                          sgWithRelations.sections.includes(Number(searchCriteria.section))
                        );
                      })
                    : [];
                return filteredSubjectGroups.map((subjectGroup) => (
                  <option key={subjectGroup.id} value={subjectGroup.id}>
                    {subjectGroup.name}
                  </option>
                ));
              })()}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1" htmlFor="subject">
              {t("homework.tableHeaderSubject")} <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
              name="subject"
              id="subject"
              value={searchCriteria.subject}
              onChange={handleCriteriaChange}
              disabled={loading}
            >
              <option value="">{t("homework.select")}</option>
              {subjectOptions.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1" htmlFor="date">
              {t("homework.tableHeaderDate")} <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white disabled:bg-gray-100"
              name="date"
              id="date"
              value={searchCriteria.date}
              onChange={handleCriteriaChange}
              disabled={loading}
            />
          </div>
          <div className="sm:col-span-2 md:col-span-3 lg:col-span-5 flex justify-end mt-2 w-full">
            <Button
              variant="contained"
              bgColor="bg-[#4E99AD]"
              textColor="text-white"
              className="w-full sm:w-auto disabled:opacity-50"
              onClick={handleSearch}
              disabled={loading || searching}
            >
              <span className="inline-flex items-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 mr-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                {searching ? "Searching..." : "Search"}
              </span>
            </Button>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-4 md:p-6 lg:p-8 w-full">
        <div className="flex items-center gap-2 mb-3">
          <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
            <FaBook size={28} />
          </div>
          <h2 className="font-bold text-xl md:text-2xl leading-none">{t("homework.dailyAssignmentTitle")}</h2>
        </div>
        <div className="overflow-x-auto">
          <CommonTable
            columns={columns}
            data={data}
            loading={loading || searching}
          />
        </div>
      </div>
      <EvaluationModal
        isOpen={isEvaluationModalOpen}
        onClose={() => setIsEvaluationModalOpen(false)}
        onSave={async (marks, remark, evaluationDate) => {
          if (!selectedAssignmentForEvaluation) {
            toast.custom((to) => (
              <Toast type="error" message={t("homework.dailyAssignmentConstants.toastNoAssignment")} onClose={() => toast.dismiss(to.id)} />
            ));
            return;
          }

          if (!selectedAssignmentForEvaluation.studentId) {
            toast.custom((to) => (
              <Toast type="error" message={t("homework.dailyAssignmentConstants.toastNoAssignment")} onClose={() => toast.dismiss(to.id)} />
            ));
            return;
          }

          if (!evaluationDate) {
            toast.custom((to) => (
              <Toast type="error" message={t("homework.dailyAssignmentConstants.toastEvaluationDate")} onClose={() => toast.dismiss(to.id)} />
            ));
            return;
          }

          if (marks < 0 || marks > 100) {
            toast.custom((to) => (
              <Toast type="error" message={t("homework.dailyAssignmentConstants.toastInvalidMarks")} onClose={() => toast.dismiss(to.id)} />
            ));
            return;
          }

          try {
            await evaluateDailyAssignment({
              assignmentId: selectedAssignmentForEvaluation.id,
              studentId: selectedAssignmentForEvaluation.studentId,
              tenantId : Number(localStorage.getItem("tenantIDs")) ?? 0,
              marks: marks,
              remark: remark,
              evaluationDate: evaluationDate
            });
            toast.custom((to) => (
              <Toast type="success" message={t("homework.dailyAssignmentConstants.toastEvaluationSuccessMessage")} onClose={() => toast.dismiss(to.id)} />
            ));
            setIsEvaluationModalOpen(false);
            setSelectedAssignmentForEvaluation(null);
            handleSearch();
          } catch (error) {
            console.error("Failed to evaluate assignment:", error);
            toast.custom((to) => (
              <Toast type="error" message={t("homework.dailyAssignmentConstants.toastEvaluationFailureMessage")} onClose={() => toast.dismiss(to.id)} />
            ));
          }
        }}
      />
      {isModalOpen && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-[900px] max-h-[90vh] overflow-visible flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">{t("homework.addDailyAssignment")}</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <form className="p-6 flex-1 overflow-auto">
              <div className="mb-4">
                <label className="block font-semibold mb-2 text-gray-700" htmlFor="modal-description">
                  {t("homework.dailyAssignmentDescription")} <span className="text-red-500">*</span>
                </label>
              </div>
              <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 mt-6">
                <Button
                  variant="outlined"
                  bgColor="bg-transparent"
                  textColor="text-gray-600"
                  className="px-6 py-2 border border-gray-300 hover:bg-gray-50"
                  onClick={() => setIsModalOpen(false)}
                  type="button"
                >
                  {t("homework.dailyAssignmentCancel")}
                </Button>
                <Button
                  variant="contained"
                  bgColor="bg-gray-600"
                  textColor="text-white"
                  className="px-6 py-2 hover:bg-gray-700"
                  type="submit"
                >
                  {t("homework.dailyAssignmentSave")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DailyAssignment;